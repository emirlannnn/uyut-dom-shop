// Расчёты магазина: цена, опт, промокоды, сумма заказа и список цен для правил базы.
// Файл один и тот же на сайте (shop-core.js) и в приложении (mobile/src/shop-core.js): меняйте обе копии вместе,
// tests/core.test.mjs проверяет расчёты, а в приложении npm test сверяет копию с сайтом.
(function (root) {
  // shortcut: больше 100 шт одного товара через сайт не заказать, поднимите число, если такие заказы бывают
  const MAX_QTY = 100;
  const MAX_LINES = 14; // больше разных товаров правила базы за один раз проверить не могут
  const retail = p => Math.round(p.price * (1 - (p.disc || 0) / 100));
  const unitFor = (p, q, th) => (q >= th && p.whole > 0 ? Math.min(Math.round(p.whole), retail(p)) : retail(p));
  // Промокоды из настроек: по одному в строке, «КОД процент описание»
  const promos = text => String(text || '').split('\n').map(l => l.trim().match(/^(\S+)\s+(\d+)\s*(.*)$/)).filter(Boolean)
    .map(m => ({ code: m[1].toUpperCase(), pct: Math.min(90, +m[2]), d: m[3] || '' }));
  const once = pr => !!pr && !/многораз/i.test(pr.d);
  const firstOnly = pr => once(pr) && /перв\S*\s+заказ/i.test(pr.d);
  // lines — строки корзины {p: товар, col: цвет, q: штук}, sh — доставка, pr — промокод
  function calc(lines, th, sh, pr) {
    const items = [], by = {};
    // одна строка на товар, цвета внутри неё
    lines.forEach(({ p, col, q }) => {
      if (!(q > 0)) return;
      let i = by[p.id]; if (!i) items.push(i = by[p.id] = { pid: p.id, name: p.name, qty: 0, unit: 0, opt: false, p });
      i.qty += q; if (col) (i.colors || (i.colors = [])).push({ n: col, q });
    });
    let goods = 0;
    items.forEach(i => { const p = i.p; delete i.p; i.unit = unitFor(p, i.qty, th); i.opt = i.qty >= th && p.whole > 0 && i.unit < retail(p); goods += i.unit * i.qty; });
    goods = Math.round(goods);
    const disc = pr ? Math.round(goods * pr.pct / 100) : 0, ship = sh.id === 'pick' ? 0 : sh.p;
    return { items, goods, ship, sh, pr, disc, total: goods - disc + ship };
  }
  // Строки заказа картами: по ним правила базы сверяют цены и количество (w — только опт)
  function orderMaps(items, P, th) {
    const q = {}, u = {}, wq = {}, wu = {};
    items.forEach(i => { const p = P(i.pid); q[i.pid] = i.qty; u[i.pid] = i.unit; if (i.qty >= th && p && p.whole > 0) { wq[i.pid] = i.qty; wu[i.pid] = i.unit; } });
    return { pids: items.map(i => i.pid), q, u, wq, wu };
  }
  // Документ meta/prices: по нему правила базы считают сумму заказа
  function priceBook(products, settings) {
    const r = {}, w = {}, promo = {};
    products.forEach(p => { if (p.price > 0) { r[p.id] = retail(p); if (p.whole > 0) w[p.id] = Math.min(Math.round(p.whole), retail(p)); } });
    promos(settings.promos).forEach(x => { if (!x.code.includes('/') && !promo[x.code]) promo[x.code] = { pct: x.pct, once: once(x), first: firstOnly(x) }; });
    const th = Math.min(MAX_QTY, +settings.th || 10), qn = Array.from({ length: MAX_QTY }, (_, i) => i + 1);
    return { r, w, th, qn, big: qn.slice(th - 1), promo };
  }
  // Сколько штук каждого товара в заказе: столько вернуть на склад при отмене
  function orderQty(items) {
    const m = {};
    (items || []).forEach(i => { if (Number.isInteger(i.qty) && i.qty > 0) m[i.pid] = (m[i.pid] || 0) + i.qty; });
    return m;
  }
  // Номер заказа для людей: начало случайного id документа, поэтому почти не повторяется
  const orderNum = id => id.slice(0, 6).toUpperCase();
  const sortJ = o => JSON.stringify(o, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v));
  const api = { MAX_QTY, MAX_LINES, retail, unitFor, promos, once, firstOnly, calc, orderMaps, priceBook, orderQty, orderNum, sortJ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SHOP_CORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
