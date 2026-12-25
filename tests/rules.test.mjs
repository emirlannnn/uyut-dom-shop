// Правила базы на эмуляторе Firestore: npm run test:rules
import test, { before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
const C = createRequire(import.meta.url)('../shop-core.js');

const products = Array.from({ length: 16 }, (_, i) => ({ id: 'p' + i, name: 'Товар ' + i, price: 100 + i, disc: 0, whole: 50, stock: 500 }));
const settings = { th: 10, promos: 'ДОМ10 10 на первый заказ\nОПТ5 5 для оптовиков' };
let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-uigo', firestore: { rules: readFileSync(new URL('../firestore.rules.example', import.meta.url), 'utf8') } }); });
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const b = writeBatch(c.firestore());
    products.forEach(({ id, ...p }) => b.set(doc(c.firestore(), 'products', id), p));
    b.set(doc(c.firestore(), 'meta/prices'), C.priceBook(products, settings));
    b.set(doc(c.firestore(), 'meta/owner'), { uid: 'boss' });
    await b.commit();
  });
});
const id = n => String(n).padStart(20, 'a');
const as = uid => env.authenticatedContext(uid).firestore();
// Та же запись, что делает сайт. order и skip — чем покупатель пытается обмануть
function order(db, { n = 1, qty = 1, oid = id(1), nth = 1, start, promo = '', order: patch = {}, skip = [] } = {}) {
  const P = x => products.find(p => p.id === x), pr = promo ? C.promos(settings.promos).find(x => x.code === promo) : undefined;
  const k = C.calc(products.slice(0, n).map(p => ({ p, col: '', q: qty })), settings.th, { id: 'std', p: 150 }, pr), b = writeBatch(db);
  k.items.forEach(i => { if (!skip.includes(i.pid)) b.update(doc(db, 'products', i.pid), { stock: 500 - nth * i.qty, lastOrder: oid }); });
  b.set(doc(db, 'orderLocks/u1'), { start: start || serverTimestamp(), n: nth, oid });
  if (promo) b.set(doc(db, 'promoUses', 'u1_' + promo), { uid: 'u1', oid });
  b.set(doc(db, 'orders', oid), { num: C.orderNum(oid), uid: 'u1', phone: '996555000001', contact: '996555000001', phoneOk: false, name: 'Тест', addr: 'Дом', items: k.items,
    ...C.orderMaps(k.items, P, settings.th), goods: k.goods, ship: 150, shipName: 'Обычная доставка', promo, disc: k.disc, payName: 'Наличные', total: k.total, status: 'new', date: Date.now(), at: serverTimestamp(), ...patch });
  return b.commit();
}

test('обычный заказ', () => assertSucceeds(order(as('u1'))));
test('опт и максимум: 14 товаров по 100 штук', () => assertSucceeds(order(as('u1'), { n: C.MAX_LINES, qty: C.MAX_QTY })));
test('14 товаров с промокодом на первый заказ', () => assertSucceeds(order(as('u1'), { n: C.MAX_LINES, qty: 10, promo: 'ДОМ10' })));
test('второй заказ за час: 14 товаров с промокодом', async () => {
  const db = as('u1'), n = C.MAX_LINES;
  await assertSucceeds(order(db, { n }));
  const { start } = (await getDoc(doc(db, 'orderLocks/u1'))).data();
  await assertSucceeds(order(db, { n, nth: 2, start, oid: id(2), promo: 'ОПТ5' }));
});
test('номер из цифр от старой версии приложения проходит', () => assertSucceeds(order(as('u1'), { order: { num: '123456' } })));
test('больше 100 штук и больше 14 товаров нельзя', async () => {
  await assertFails(order(as('u1'), { qty: 101 }));
  await assertFails(order(as('u1'), { n: 15 }));
});
test('своя цена и своя сумма не проходят', async () => {
  await assertFails(order(as('u1'), { order: { u: { p0: 1 }, goods: 1, total: 151 } }));
  await assertFails(order(as('u1'), { order: { total: 1 } }));
});
test('заказ, который не уменьшил остаток хотя бы одного товара, не проходит', async () => {
  for (const p of ['p0', 'p4', 'p5', 'p13']) await assertFails(order(as('u1'), { n: 14, skip: [p] }));
});
test('остаток без заказа покупатель не меняет', () => assertFails(updateDoc(doc(as('u1'), 'products/p0'), { stock: 1 })));
test('отзыв только на купленный товар', async () => {
  const rev = (pid, oid) => setDoc(doc(as('u1'), 'reviews', pid + '_u1'), { pid, uid: 'u1', name: 'Т', stars: 5, text: '', date: 1, oid });
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), 'orders/new'), { uid: 'u1', status: 'done', pids: ['p0'] });
    await setDoc(doc(c.firestore(), 'orders/old'), { uid: 'u1', status: 'done' });
    await setDoc(doc(c.firestore(), 'orders/other'), { uid: 'u2', status: 'done', pids: ['p0'] });
  });
  await assertSucceeds(rev('p0', 'new'));
  await assertFails(rev('p1', 'new'));
  await assertSucceeds(rev('p1', 'old'));
  await assertFails(rev('p0', 'other'));
});
test('цены и чужие заказы: пишет и читает только владелец', async () => {
  await assertFails(setDoc(doc(as('u1'), 'meta/prices'), {}));
  await assertSucceeds(setDoc(doc(as('boss'), 'meta/prices'), C.priceBook(products, settings)));
  await order(as('u1'));
  await assertFails(getDoc(doc(as('u2'), 'orders', id(1))));
  await assertSucceeds(updateDoc(doc(as('boss'), 'orders', id(1)), { status: 'cancel' }));
});
