// UiGo: push-уведомления, когда приложение закрыто.
// Заказ оформляет placeOrder: цены, скидка и остатки берутся из базы, а не из запроса.
// 1) Новый заказ -> владельцу. 2) Смена статуса -> покупателю. 3) Каждый час -> владельцу, пока есть незавершённые заказы.
const {onDocumentCreated, onDocumentUpdated} = require('firebase-functions/v2/firestore');
const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {onSchedule} = require('firebase-functions/v2/scheduler');
const {initializeApp} = require('firebase-admin/app');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');
const {getAuth} = require('firebase-admin/auth');
const {getMessaging} = require('firebase-admin/messaging');
const crypto = require('crypto');

initializeApp();
const db = getFirestore();
// Тот же хэш, что в firebase-config.js: SHA-256 служебного email владельца (номер в коде не хранится)
const OWNER_HASH = 'c4ed8fb95cb9da4f28b89aac096e515eeec89115d6c30bb12cef1428484045c7';
const APP_URL = 'https://emirlannnn.github.io/uyut-dom-shop/';
const STAT = {new: 'Новый', work: 'Собирается', ship: 'В пути', done: 'Доставлен', cancel: 'Отменён'};
const SMSG = {work: 'Мы собираем ваш заказ', ship: 'Заказ передан в доставку', done: 'Заказ доставлен. Спасибо за покупку!', cancel: 'Заказ отменён', new: 'Заказ принят'};
const money = n => Math.round(n || 0).toLocaleString('ru-RU') + ' сом';
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const ownerHash = () => process.env.OWNER_HASH || OWNER_HASH;

async function ownerUids() {
  const q = await db.collection('users').where('isOwner', '==', true).get();
  const out = [];
  for (const d of q.docs) {
    try { const u = await getAuth().getUser(d.id); if (u.email && sha(u.email) === ownerHash()) out.push(d.id); } catch (e) {}
  }
  return out;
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
  const o = ev.data && ev.data.data(); if (!o) return;
  await sendTo(await ownerUids(), {
    title: 'Новый заказ №' + o.num,
    body: (o.name || 'Покупатель') + ' · ' + money(o.total) + ' · ' + (o.items || []).length + ' поз.',
    tag: 'order-' + o.num,
  });
});

exports.onOrderStatus = onDocumentUpdated('orders/{id}', async ev => {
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

// Доставка, оплата и настройки по умолчанию — те же, что в index.html
const SHIP = {pick: ['Самовывоз', 0], std: ['Обычная доставка', 150], exp: ['Экспресс', 350]};
const PAY = {cash: 'Наличными при получении', card: 'Картой курьеру', transfer: 'Переводом на карту'};
const DEF = {th: 10, cur: 'сом', promos: 'ДОМ10 10 Скидка 10% на первый заказ\nОПТ5 5 Дополнительно 5% для оптовиков'};
const MAX_PER_HOUR = 10;
const bad = (m, code = 'failed-precondition') => new HttpsError(code, m);
const retail = p => Math.round(p.price * (1 - (p.disc || 0) / 100));
const unitFor = (p, q, th) => (q >= th && p.whole > 0 ? Math.min(p.whole, retail(p)) : retail(p));
const findPromo = (text, code) => String(text || '').split('\n')
  .map(l => l.trim().match(/^(\S+)\s+(\d+)\s*(.*)$/)).filter(Boolean)
  .map(m => ({code: m[1].toUpperCase(), pct: Math.min(90, +m[2]), d: m[3] || ''})).find(x => x.code === code);

exports.placeOrder = onCall(async req => {
  if (!req.auth) throw bad('Войдите, чтобы оформить заказ', 'unauthenticated');
  const uid = req.auth.uid, tok = req.auth.token, d = req.data || {};
  const wrong = () => bad('Заказ заполнен неверно. Обновите страницу и попробуйте ещё раз', 'invalid-argument');
  if (typeof d.oid !== 'string' || !/^[A-Za-z0-9]{20}$/.test(d.oid)) throw wrong();
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 50) throw wrong();
  for (const i of d.items) {
    if (!i || typeof i.pid !== 'string' || !/^[\w-]{1,64}$/.test(i.pid)) throw wrong();
    if (!Number.isInteger(i.qty) || i.qty < 1 || i.qty > 100000) throw bad('Количество товара должно быть целым числом от 1', 'invalid-argument');
  }
  if (new Set(d.items.map(i => i.pid)).size !== d.items.length) throw wrong();
  if (!Object.hasOwn(SHIP, d.ship) || !Object.hasOwn(PAY, d.pay)) throw wrong();
  if (typeof d.addr !== 'string' || !d.addr.trim() || d.addr.length > 500) throw bad('Проверьте адрес доставки', 'invalid-argument');
  const code = typeof d.promo === 'string' ? d.promo.trim().toUpperCase().slice(0, 40) : '';

  const ref = db.collection('orders').doc(d.oid), lock = db.collection('orderLocks').doc(uid);
  const prodRefs = d.items.map(i => db.collection('products').doc(i.pid));
  return db.runTransaction(async tr => {
    // Документ orderLocks/{uid} меняется в каждом заказе, поэтому одновременные заказы одного покупателя идут по очереди
    const [was, lk, set, usr, ...prods] = await tr.getAll(ref, lock, db.doc('meta/settings'), db.collection('users').doc(uid), ...prodRefs);
    if (was.exists) {
      if (was.data().uid !== uid) throw wrong();
      return {num: was.data().num, total: was.data().total};
    }
    const now = Date.now(), times = ((lk.exists && lk.data().times) || []).filter(t => now - t < 3600e3);
    if (times.length >= MAX_PER_HOUR) throw bad('Слишком много заказов подряд. Попробуйте через час', 'resource-exhausted');
    const s = {...DEF, ...(set.exists ? set.data() : {})}, u = usr.exists ? usr.data() : {};

    let goods = 0;
    const items = d.items.map((i, j) => {
      const p = prods[j].exists ? prods[j].data() : null;
      if (!p || !(p.price > 0)) throw bad('Одного из товаров больше нет в магазине. Проверьте корзину');
      if (!(p.stock >= i.qty)) throw bad('Не хватает на складе: ' + p.name);
      const unit = unitFor(p, i.qty, s.th);
      goods += unit * i.qty;
      return {pid: i.pid, name: p.name, qty: i.qty, unit, opt: i.qty >= s.th && p.whole > 0 && unit < retail(p)};
    });
    goods = Math.round(goods);

    let disc = 0;
    if (code) {
      const pr = findPromo(s.promos, code);
      if (!pr) throw bad('Такого промокода нет');
      // Один промокод — один раз на покупателя. «первый заказ» в описании — только без прошлых заказов,
      // «многоразовый» — без ограничений. Отменённые заказы не считаются.
      if (!/многораз/i.test(pr.d)) {
        const old = (await tr.get(db.collection('orders').where('uid', '==', uid))).docs.map(x => x.data()).filter(o => o.status !== 'cancel');
        if (old.some(o => o.promo === code)) throw bad('Вы уже использовали промокод ' + code + '. Уберите его и оформите заказ снова');
        if (/перв\S*\s+заказ/i.test(pr.d) && old.length) throw bad('Промокод ' + code + ' действует только на первый заказ. Уберите его и оформите заказ снова');
      }
      disc = Math.round(goods * pr.pct / 100);
    }
    const [shipName, ship] = SHIP[d.ship], total = goods - disc + ship;
    if (d.total !== total) throw bad('Цены изменились, теперь итог ' + Math.round(total).toLocaleString('ru-RU') + ' ' + s.cur + '. Проверьте заказ и подтвердите ещё раз');

    const m = String(tok.email || '').match(/^p(\d{10,15})@phone\.uyut\.app$/);
    const phone = tok.phone_number ? tok.phone_number.replace(/\D/g, '') : m ? m[1] : String(u.phone || '').replace(/\D/g, '').slice(0, 15);
    const num = String(now).slice(-6);
    prods.forEach((p, j) => tr.update(p.ref, {stock: p.data().stock - items[j].qty}));
    tr.set(lock, {times: [...times, now]});
    tr.set(ref, {num, uid, phone, contact: phone, phoneOk: !!tok.phone_number, name: String(u.name || '').slice(0, 60), addr: d.addr.trim(),
      items, goods, ship, shipName, promo: code, disc, payName: PAY[d.pay], total, status: 'new', date: now});
    return {num, total};
  });
});
