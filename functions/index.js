// UiGo: push-уведомления, когда приложение закрыто.
// 1) Новый заказ -> владельцу. 2) Смена статуса -> покупателю. 3) Каждый час -> владельцу, пока есть незавершённые заказы.
const {onDocumentCreated, onDocumentUpdated} = require('firebase-functions/v2/firestore');
const {onSchedule} = require('firebase-functions/v2/scheduler');
const {initializeApp} = require('firebase-admin/app');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');
const {getMessaging} = require('firebase-admin/messaging');

initializeApp();
const db = getFirestore();
const APP_URL = 'https://emirlannnn.github.io/uyut-dom-shop/';
const STAT = {new: 'Новый', work: 'Собирается', ship: 'В пути', done: 'Доставлен', cancel: 'Отменён'};
const SMSG = {work: 'Мы собираем ваш заказ', ship: 'Заказ передан в доставку', done: 'Заказ доставлен. Спасибо за покупку!', cancel: 'Заказ отменён', new: 'Заказ принят'};
// По умолчанию эти же уведомления доставляет Cloudflare Worker.
const orderPushEnabled = () => process.env.ORDER_PUSH_SOURCE === 'functions';

// Владелец — аккаунт, uid которого записан в meta/owner
async function ownerUids() {
  const d = await db.collection('meta').doc('owner').get();
  return d.exists ? [d.data().uid] : [];
}

async function sendTo(uids, msg) {
  for (const uid of uids) {
    const ref = db.collection('users').doc(uid);
    const snap = await ref.get();
    const tokens = (snap.exists && snap.data().fcm) || [];
    if (!tokens.length) continue;
    if (process.env.FUNCTIONS_EMULATOR === 'true') { console.log('PUSH(emu)', msg.tag, uid, msg.title, '|', msg.body, tokens.length); continue; }
    const res = await getMessaging().sendEachForMulticast({
      tokens,
      data: {title: msg.title, body: msg.body, tag: msg.tag, url: APP_URL},
      webpush: {headers: {Urgency: 'high', TTL: '86400'}, fcmOptions: {link: APP_URL}},
    });
    const bad = [];
    res.responses.forEach((r, i) => {
      const c = r.error && r.error.code || '';
      if (c.includes('registration-token-not-registered') || c.includes('invalid-registration-token') || c.includes('invalid-argument')) bad.push(tokens[i]);
    });
    if (bad.length) await ref.update({fcm: FieldValue.arrayRemove(...bad)});
    console.log('push', msg.tag, uid, 'ok', res.successCount, 'fail', res.failureCount);
  }
}

exports.onNewOrder = onDocumentCreated('orders/{id}', async ev => {
  if (!orderPushEnabled()) return;
  const o = ev.data && ev.data.data(); if (!o) return;
  await sendTo(await ownerUids(), {
    title: 'Новый заказ №' + o.num,
    body: 'Откройте панель магазина, чтобы посмотреть заказ.',
    tag: 'order-' + o.num,
  });
});

exports.onOrderStatus = onDocumentUpdated('orders/{id}', async ev => {
  if (!orderPushEnabled()) return;
  const a = ev.data.before.data(), b = ev.data.after.data();
  if (!a || !b || a.status === b.status || !b.uid) return;
  await sendTo([b.uid], {
    title: 'Заказ №' + b.num + ': ' + (STAT[b.status] || b.status),
    body: SMSG[b.status] || '',
    tag: 'order-' + b.num,
  });
});

exports.hourlyReminder = onSchedule({schedule: 'every 60 minutes', timeZone: 'Asia/Bishkek'}, async () => {
  const q = await db.collection('orders').where('status', 'in', ['new', 'work', 'ship']).get();
  if (q.empty) return;
  const n = q.docs.filter(d => d.data().status === 'new').length;
  await sendTo(await ownerUids(), {
    title: 'Напоминание: незавершённых заказов ' + q.size,
    body: (n ? 'Новых: ' + n + '. ' : '') + 'Откройте панель, чтобы обработать их.',
    tag: 'remind',
  });
});
