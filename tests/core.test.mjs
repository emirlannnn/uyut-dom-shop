import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../shop-core.js');

const P = { a: { id: 'a', name: 'Плед', price: 999, disc: 15, whole: 700 }, b: { id: 'b', name: 'Ваза', price: 100, disc: 0, whole: 0 }, c: { id: 'c', name: 'Лампа', price: 500, disc: 50, whole: 400 } };
const std = { id: 'std', p: 150 }, pick = { id: 'pick', p: 0 };

test('скидка, опт и порог опта', () => {
  assert.equal(C.retail(P.a), 849);
  assert.equal(C.unitFor(P.a, 9, 10), 849);
  assert.equal(C.unitFor(P.a, 10, 10), 700);
  assert.equal(C.unitFor(P.b, 50, 10), 100);
  assert.equal(C.unitFor(P.c, 10, 10), 250); // опт не дороже розницы со скидкой
});
test('цвета одного товара складываются до опта, промокод и доставка в итоге', () => {
  const pr = C.promos('дом10 10 Скидка на первый заказ')[0];
  const k = C.calc([{ p: P.a, col: 'Белый', q: 6 }, { p: P.a, col: 'Синий', q: 4 }, { p: P.b, col: '', q: 1 }, { p: P.c, col: '', q: 0 }], 10, std, pr);
  assert.deepEqual(k.items.map(i => [i.pid, i.qty, i.unit, i.opt]), [['a', 10, 700, true], ['b', 1, 100, false]]);
  assert.deepEqual(k.items[0].colors, [{ n: 'Белый', q: 6 }, { n: 'Синий', q: 4 }]);
  assert.deepEqual([k.goods, k.disc, k.ship, k.total], [7100, 710, 150, 6540]);
  assert.equal(C.calc([{ p: P.b, col: '', q: 1 }], 10, pick, null).total, 100);
  assert.equal('p' in k.items[0], false); // сам товар в заказ не попадает
});
test('промокоды: одноразовый, первый заказ, многоразовый', () => {
  const [a, b, c] = C.promos('A 10 на первый заказ\nB 95 просто\n\nC 5 многоразовый');
  assert.deepEqual([C.once(a), C.firstOnly(a), C.once(b), C.firstOnly(b), b.pct, C.once(c)], [true, true, true, false, 90, false]);
  assert.equal(C.firstOnly(undefined), false);
});
test('список цен для правил совпадает с витриной', () => {
  const b = C.priceBook(Object.values(P), { th: 10, promos: 'A 10 x' });
  assert.deepEqual(b.r, { a: 849, b: 100, c: 250 });
  assert.deepEqual(b.w, { a: 700, c: 250 });
  assert.deepEqual([b.qn.length, b.big[0], b.big.at(-1)], [C.MAX_QTY, 10, C.MAX_QTY]);
});
test('возврат на склад и номер заказа', () => {
  assert.deepEqual(C.orderQty([{ pid: 'a', qty: 2 }, { pid: 'a', qty: 3 }, { pid: 'b', qty: -1 }, { pid: 'c', qty: 1.5 }]), { a: 5 });
  assert.equal(C.orderNum('aZ09bcDEF'), 'AZ09BC');
});
