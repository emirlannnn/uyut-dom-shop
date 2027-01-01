// Локальные проверки. Запуск из корня магазина командой node --test tests/*.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext, Script } from 'node:vm';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = resolve(process.argv[2] || '.');
const read = (name) => readFileSync(resolve(root, name), 'utf8');
const html = read('index.html');
const scripts = (s) =>
  Array.from(s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi), (m) => m[1]).filter(Boolean);
const main = read('shop.js');
assert.match(html, /src="shop\.js(?:\?v=\d+)?"/);
assert.ok(main?.includes('function cloudInit('), 'В shop.js отсутствует функция инициализации');
const noop = () => {};
const shopper = { role: 'user', phone: '996000000000', uid: 'test' };
const item = (id = 'A', stock = 5) => ({
  id,
  stock,
  name: 'Кружка',
  price: 100,
  cat: 'kitchen',
  colors: [],
});
const basket = () => ({
  products: [item()],
  session: { ...shopper },
  carts: { ['uid:' + shopper.uid]: { A: 1 } },
});

// Подключаем настоящие обработчики страницы. Минимальный DOM хранит текст и события.
function app({ cloud = true, denied = false, cached = null } = {}) {
  const listeners = {},
    nodes = {},
    timers = new Map(),
    dbWrites = [],
    removed = [],
    notes = [];
  const el = () => ({
    dataset: {},
    style: {},
    innerHTML: '',
    setAttribute: noop,
    appendChild: noop,
    remove: noop,
    querySelectorAll: () => [],
    addEventListener: noop,
    contains: () => false,
  });
  const document = {
    getElementById: (id) => (nodes[id] ??= el()),
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: el,
    body: el(),
    head: { appendChild: (s) => s.onload() },
    addEventListener: (k, f) => (listeners[k] ??= []).push(f),
  };
  let next = 0,
    record = cached,
    userChanged;
  const db = {
    collection: (name) => ({
      doc: (id = 'example') => ({
        id,
        name,
        get: async () => ({ exists: false }),
        onSnapshot: noop,
        set: async (data) => dbWrites.push({ name, id, data }),
      }),
      onSnapshot: noop,
      where: () => ({ onSnapshot: noop }),
    }),
    batch: () => ({
      delete: (ref) => removed.push(ref.id),
      update: (ref, data) => dbWrites.push({ ...ref, data }),
      set: (ref, data) => dbWrites.push({ ...ref, data }),
      commit: async () => {},
    }),
  };
  const auth = {
    onAuthStateChanged: (f) => {
      userChanged = f;
    },
    currentUser: { uid: shopper.uid },
  };
  const ctx = {
    window: { addEventListener: noop, SHOP_FIREBASE: cloud ? { config: { apiKey: 'local' } } : null },
    firebase: {
      initializeApp: noop,
      auth: () => auth,
      firestore: Object.assign(() => db, { FieldValue: { serverTimestamp: () => 1 } }),
    },
    localStorage: {
      getItem: (k) => (k === 'uigo_carts_v2' ? record : null),
      setItem: (k, v) => {
        if (denied) throw Error('storage unavailable');
        if (k === 'uigo_carts_v2') record = v;
      },
    },
    setTimeout: (f, n) => {
      timers.set(++next, { f, n });
      return next;
    },
    clearTimeout: (k) => timers.delete(k),
    setInterval: noop,
    clearInterval: noop,
    addEventListener: noop,
    scrollTo: noop,
    scrollY: 0,
    performance,
    document,
    navigator: {},
    history: {},
    console: { error: noop, warn: noop, log: noop },
    note: (t) => notes.push(t),
    db,
    auth,
  };
  const end = main.indexOf("try{if('serviceWorker' in navigator");
  assert.ok(end > 0);
  const expose = `
  globalThis.api={ S, st, calc, save, setCart, cart, placeOrder, validPassword, costAt, saveCost,
    cloudInit, deals, safePlace, pushCard, pushReg, shopSections, storeHighlights, filtered, card, seen,
    useDB(){FB={db,auth}},
    waitFor(p){safePlace=()=>p}
  };
  toast=note;
  `;
  runInNewContext(main.slice(0, end) + expose + '\n}', ctx, {
    filename: 'shop.js',
    timeout: 2000,
  });
  const fire = (k, target) => Promise.all(listeners[k].map((f) => f({ target, preventDefault: noop })));
  const tick = (ms) => {
    for (const [id, t] of timers) {
      if (t.n === ms) {
        timers.delete(id);
        t.f();
      }
    }
  };
  ctx.api.useDB();
  db.runTransaction = (fn) =>
    fn({
      ...db.batch(),
      get: async (ref) => {
        const record = ref.name === 'orders' ? ctx.api.S.orders[0] : ctx.api.S.products[0];
        return {
          exists: !!record,
          data: () =>
            ref.name === 'products' && db.remoteStock != null
              ? { ...record, stock: db.remoteStock }
              : record,
        };
      },
    });
  return {
    ...ctx.api,
    ctx,
    db,
    auth,
    removed,
    dbWrites,
    nodes,
    notes,
    tick,
    fire,
    login: async (user) => userChanged(user),
    stored: () => record,
    click: (dataset) => fire('click', { closest: (s) => (s === 'button' ? { dataset } : null) }),
  };
}

test('Синтаксис JavaScript и разбор файлов JSON', () => {
  const worker = spawnSync(process.execPath, ['--check', '--input-type=module'], {
    input: read('sms-worker/worker.js'),
    encoding: 'utf8',
  });
  assert.equal(worker.status, 0, worker.stderr);
  for (const name of ['index.html', 'fon.html']) for (const js of scripts(read(name))) new Script(js);
  for (const name of ['firebase-config.js', 'shop.js', 'sw.js', 'fon.js', 'functions/index.js'])
    new Script(read(name));
  for (const name of [
    'firebase.json',
    'manifest.webmanifest',
    'functions/package.json',
    'functions/package-lock.json',
  ])
    JSON.parse(read(name));
});
test('Цены за разные цвета объединяются, опт и промокод считаются один раз', () => {
  const a = app();
  Object.assign(a.S, basket());
  Object.assign(a.S.products[0], { stock: 12, whole: 70, colors: ['Синий', 'Красный'] });
  a.S.carts['uid:' + shopper.uid] = { 'A|Синий': 6, 'A|Красный': 4 };
  a.st.ck.promo = 'ДОМ10';
  const r = a.calc();
  assert.deepEqual([r.items.length, r.goods, r.disc, r.ship, r.total], [1, 700, 70, 150, 780]);
});
test('Карточка без фото с обычным названием сохраняется при входе владельца', async () => {
  const a = app();
  a.S.products = [{ ...item('real'), name: 'Губки для посуды, 10 шт', img: '' }];
  a.S.session = { role: 'owner', uid: 'owner' };
  await a.cloudInit();
  const orig = a.db.collection;
  a.db.collection = (name) => {
    const c = orig(name);
    if (name === 'meta') {
      const doc = c.doc;
      c.doc = (id) => ({ ...doc(id), get: async () => ({ exists: true, data: () => ({ uid: 'owner' }) }) });
    }
    return c;
  };
  await a.login({ uid: 'owner', email: 'owner@example.invalid' });
  assert.equal(a.S.session.role, 'owner');
  a.tick(1500);
  assert.equal(a.S.products[0].id, 'real');
  assert.deepEqual(a.removed, []);
});
test('Восстановление отменённого заказа требует достаточного запаса', async () => {
  const a = app();
  a.S.session = { role: 'owner', uid: 'owner' };
  a.S.products = [item('A', 1)];
  a.S.orders = [
    { id: 'o', status: 'cancel', items: [{ pid: 'A', qty: 5, unit: 100 }], goods: 500, total: 500 },
  ];
  await a.fire('change', { dataset: { ost: 'o' }, value: 'new' });
  assert.equal(a.dbWrites.length, 0);
  assert.match(a.notes.at(-1), /Не хватает/);
  assert.deepEqual([a.S.orders[0].status, a.S.products[0].stock], ['cancel', 1]);
});
test('Отмена возвращает 2 штуки к текущему остатку 4, в панели ещё видно 5', async () => {
  const a = app();
  a.S.session = { role: 'owner', uid: 'owner' };
  a.S.products = [item('A', 5)];
  a.S.orders = [
    { id: 'o', status: 'new', items: [{ pid: 'A', qty: 2, unit: 100 }], goods: 200, total: 200 },
  ];
  a.db.remoteStock = 4;
  await a.fire('change', { dataset: { ost: 'o' }, value: 'cancel' });
  const stockBeforeCancellation = 4; // Покупатель уже купил одну штуку на другом устройстве.
  const stock = a.dbWrites.find((w) => w.name === 'products')?.data.stock;
  assert.equal(stock, stockBeforeCancellation + 2);
});
test('Удаляется только отменённый заказ, со второго нажатия и без изменения остатка', async () => {
  const a = app();
  Object.assign(a.S, { ...basket(), session: { role: 'owner', uid: 'own' } });
  const o = { id: 'o', num: '1', status: 'work', items: [{ pid: 'A', qty: 2, unit: 100 }], goods: 200, total: 200 };
  a.S.orders = [o];
  const b = { dataset: { odel: 'o' } };
  const press = () => a.fire('click', { closest: () => b });
  await press();
  await press();
  await new Promise(setImmediate);
  assert.equal(a.S.orders.length, 1);
  o.status = 'cancel';
  delete b.dataset.sure;
  await press();
  await new Promise(setImmediate);
  assert.equal(a.S.orders.length, 1);
  await press();
  await new Promise(setImmediate);
  assert.deepEqual([a.S.orders.length, a.S.products[0].stock], [0, 5]);
  assert.deepEqual([...a.removed], ['o']);
});
test('Временная ошибка чтения профиля не приводит к записи пустых списков', async () => {
  const a = app(),
    collection = a.db.collection;
  a.db.collection = (name) => {
    const c = collection(name);
    if (name === 'meta' || name === 'users') {
      const doc = c.doc;
      c.doc = (id) => ({
        ...doc(id),
        get: async () => {
          if (name === 'users') throw Error('offline');
          return { exists: true, data: () => ({ uid: 'owner' }) };
        },
      });
    }
    return c;
  };
  await a.cloudInit();
  await a.login({ uid: shopper.uid, email: 'p' + shopper.phone + '@uigo-b6535.firebaseapp.com' });
  a.tick(600);
  assert.deepEqual(
    a.dbWrites.filter((w) => w.name === 'users'),
    [],
  );
});
test('Быстрый выход не ломает отложенное сохранение профиля', async () => {
  const a = app();
  await a.cloudInit();
  Object.assign(a.S, basket());
  a.save();
  await a.login(null);
  assert.doesNotThrow(() => a.tick(600));
});
test('Страница запускается даже при ошибке записи в хранилище', () => {
  assert.doesNotThrow(() => app({ denied: true }).save());
});
test('При потере конфигурации реального магазина нет ложного подтверждения', async () => {
  const online = app();
  Object.assign(online.S, basket());
  online.save();
  const a = app({ cloud: false, cached: online.stored() });
  a.st.ck.ship = 'pick';
  await a.placeOrder();
  assert.match(a.notes.at(-1), /недоступен/);
  const confirmed = a.nodes.layer.innerHTML.match(/Заказ №[^<]+? оформлен/)?.[0];
  assert.equal(confirmed, undefined);
});
test('После повтора заказа уменьшение синего товара не добавляет красный', () => {
  const a = app();
  Object.assign(a.S, basket());
  Object.assign(a.S.products[0], { stock: 3, colors: ['Синий', 'Красный'] });
  a.S.carts['uid:' + shopper.uid] = { 'A|Синий': 2 };
  a.S.orders = [
    {
      id: 'old',
      uid: shopper.uid,
      status: 'done',
      items: [{ pid: 'A', qty: 3, colors: [{ n: 'Красный', q: 3 }] }],
    },
  ];
  a.click({ rep: 'old' });
  assert.equal(a.calc().goods, 300);
  a.click({ cq: 'A|Синий', d: '-1' });
  assert.equal(a.calc().goods, 200);
});
test('Позиция, добавленная во время ожидания подтверждения, остаётся в корзине', async () => {
  const a = app();
  Object.assign(a.S, basket());
  a.S.products.push(item('B'));
  a.st.ck.ship = 'pick';
  let finish;
  a.waitFor(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const sending = a.placeOrder();
  a.setCart('B', 1);
  finish('123456');
  await sending;
  assert.equal(a.cart().B, 1);
  assert.equal(a.cart().A, undefined);
});
test('История закупочных цен сохраняется при очистке текущей цены', () => {
  const a = app({ cloud: false });
  a.S.costs = { A: { 100: 50, 200: 80 } };
  a.saveCost('A', 0);
  assert.equal(a.costAt('A', 150), 50);
});

test('Промокод в баннере согласован с оформлением после отмены', async () => {
  const a = app();
  Object.assign(a.S, basket());
  a.seen.s = true;
  a.st.ck.promo = 'ДОМ10';
  a.S.orders = [{ id: 'old', status: 'cancel', uid: shopper.uid }];
  const advertised = a.deals().some((b) => b.includes('data-akpromo="ДОМ10"'));
  a.db.runTransaction = (fn) =>
    fn({
      get: async (ref) => ({
        exists: ref.name !== 'promoUses',
        data: () =>
          ref.name === 'orderLocks'
            ? { start: { toMillis: () => Date.now() - 7200000 }, n: 1 }
            : { stock: 5 },
      }),
      set: noop,
      update: noop,
    });
  assert.equal(advertised, false);
  assert.equal(a.calc().pr, undefined);
  if (advertised) await assert.doesNotReject(a.safePlace(a.calc(), { name: 'Тест', text: 'Тест' }, 'new'));
});
test('При сбое сети приложение не подтверждает отключение Telegram', async () => {
  const a = app();
  Object.assign(a.S, basket());
  a.auth.currentUser.getIdToken = async () => {
    throw Error('offline');
  };
  a.S.settings.smsApi = 'https://example.invalid';
  a.click({ tgoff: '' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(!a.notes.includes('Уведомления в Telegram выключены'), a.notes.join(', '));
});
test('Обычное оформление уменьшает остаток, передаёт сумму и количество', async () => {
  const a = app();
  Object.assign(a.S, basket());
  const writes = {};
  a.db.runTransaction = (fn) =>
    fn({
      get: async (ref) => ({ exists: ref.name === 'products', data: () => ({ stock: 5 }) }),
      set: (ref, values) => {
        writes[ref.name] = values;
      },
      update: (ref, values) => {
        writes[ref.name] = values;
      },
    });
  await a.safePlace(a.calc(), { name: 'Тест', text: 'Тест' }, 'new');
  assert.deepEqual([writes.products.stock, writes.orders.total, writes.orders.q.A], [4, 250, 1]);
});
test('При недостатке товара во время оформления нет записи заказа', async () => {
  const a = app();
  Object.assign(a.S, basket());
  const writes = [];
  a.db.runTransaction = (fn) =>
    fn({
      get: async (ref) => ({ exists: ref.name === 'products', data: () => ({ stock: 0 }) }),
      set: (ref) => writes.push(ref),
      update: (ref) => writes.push(ref),
    });
  await assert.rejects(a.safePlace(a.calc(), { name: 'Тест', text: 'Тест' }, 'new'), /stock:/);
  assert.equal(writes.length, 0);
});

// Настоящий sw.js в локальной имитации CacheStorage.
function sw(fail = false) {
  const events = {},
    deleted = [],
    urls = [];
  const caches = {
    open: async () => ({
      match: async (req) => (req === './' ? 'HTML' : undefined),
      addAll: async (list) => {
        urls.push(...list);
        if (fail) throw Error('offline');
      },
    }),
    keys: async () => ['uigo-v16', 'other-app-v2'],
    delete: async (name) => deleted.push(name),
    match: async (req) => (req === './' ? 'HTML' : undefined),
  };
  const self = {
    addEventListener: (k, f) => (events[k] = f),
    clients: { claim: noop },
    skipWaiting: noop,
  };
  runInNewContext(
    read('sw.js'),
    {
      caches,
      self,
      URL,
      Response,
      location: { origin: 'https://example.invalid' },
      fetch: () => Promise.reject(Error('offline')),
    },
    { filename: 'sw.js', timeout: 2000 },
  );
  async function event(k, request) {
    let p;
    const save = (x) => {
      p = x;
    };
    events[k]({ waitUntil: save, respondWith: save, request });
    return p;
  }
  return { event, deleted, urls };
}
test('Все локальные ресурсы, заявленные в установке PWA, существуют', async () => {
  const worker = sw();
  await worker.event('install');
  assert.ok(worker.urls.length);
  for (const url of worker.urls)
    assert.ok(read(url === './' ? 'index.html' : url.split('?')[0]).length > 0, url);
});
test('Сбой заполнения основного кэша прерывает установку новой версии', async () => {
  await assert.rejects(sw(true).event('install'), /offline/);
});
test('Обновление магазина сохраняет кэш других приложений', async () => {
  const worker = sw();
  await worker.event('activate');
  assert.deepEqual(worker.deleted, ['uigo-v16']);
});
test('Отсутствующий скрипт не подменяется HTML при потере сети', async () => {
  const worker = sw();
  const response = await worker
    .event('fetch', {
      url: 'https://example.invalid/firebase-config.js',
      method: 'GET',
      mode: 'no-cors',
      headers: { has: () => false },
    })
    .catch(() => null);
  assert.notEqual(response, 'HTML');
});

// Два прохода планировщика после простоя. Фиктивная база выполняет ограничение
// на размер страницы и отсечку по времени. Доставку заменяет запись в Set.
async function notifications(n) {
  const worker = read('sms-worker/worker.js');
  function section(start, end) {
    const i = worker.indexOf(start),
      j = worker.indexOf(end, i + 1);
    assert.ok(i >= 0 && j > i);
    return worker.slice(i, j);
  }
  const code = [
    section('const STAT =', 'async function fs('),
    section('const val =', 'async function sendTo('),
    section('async function notifyTick(', 'let jwks ='),
    'globalThis.tick=notifyTick',
  ].join('\n');
  const now = Date.now(),
    ids = new Set();
  let cursor = now - 600000;
  const docs = Array.from({ length: n }, (_, i) => ({
    document: {
      name: 'orders/' + i,
      fields: {
        at: { timestampValue: new Date(now - 400000 + i).toISOString() },
        num: { stringValue: String(i) },
      },
    },
  }));
  const positions = {};
  const ctx = {
    vdo: async (_, op, b) => {
      if (op === 'position') return { body: { ok: true, position: positions[b.field] } };
      if (op === 'delivered') positions[b.field] = b.position;
      if (op === 'claim') return { body: { mine: true } };
      return { body: { ok: true, at: cursor, mine: true } };
    },
    fs: async (_, path, body) => {
      if (path === '/meta/owner') return { fields: { uid: { stringValue: 'owner' } } };
      const q = body.structuredQuery,
        f = q.where.fieldFilter;
      if (f.field.fieldPath !== 'at') return [];
      const start = q.startAt?.values[1]?.referenceValue;
      return docs
        .slice(start ? docs.findIndex((d) => d.document.name === start) + 1 : 0)
        .filter((d) => d.document.fields.at.timestampValue > f.value.timestampValue)
        .slice(0, q.limit);
    },
    sendTo: async (_, uid, m) => {
      assert.equal(ids.has(m.tag), false);
      ids.add(m.tag);
      return true;
    },
  };
  runInNewContext(code, ctx, { filename: 'worker.js (уведомления)', timeout: 2000 });
  await ctx.tick({ AUTH_EMULATOR: true });
  await ctx.tick({ AUTH_EMULATOR: true });
  assert.equal(positions.at.name, 'orders/' + (n - 1));
  return ids.size;
}
for (const n of [200, 201])
  test('Планировщик после паузы обрабатывает все заказы, в очереди ' + n, async () => {
    assert.equal(await notifications(n), n);
  });

test('Редактирование описания сохраняет остаток после параллельной продажи', async () => {
  const a = app();
  a.S.session = { role: 'owner', uid: 'owner' };
  a.S.products = [item('A', 4)]; // Пока открыта форма с 5 шт, в витрине осталось 4.
  a.st.edit = { base: item('A', 5), pid: 'A', busy: false, colors: [], photos: [], more: 'ok', c0: '' };
  const values = {
    pN: 'Кружка',
    pC: 'kitchen',
    pPr: '100',
    pW: '',
    pS: '5',
    pD: '0',
    pDs: 'Описание',
    pCol: '',
    pCo: '',
    pSup: '',
    pNew: '',
  };
  for (const [id, value] of Object.entries(values)) a.nodes[id] = { value };
  await a.fire('submit', { id: 'fP', dataset: { id: 'A' } });
  const write = a.dbWrites.find((w) => w.name === 'products');
  assert.equal(write.data.desc, 'Описание');
  assert.equal(write.data.stock ?? 4, 4);
});
test('Успешное чтение профиля сохраняет прежний адрес и избранное', async () => {
  const a = app(),
    collection = a.db.collection;
  a.db.collection = (name) => {
    const c = collection(name);
    if (name === 'meta' || name === 'users') {
      const doc = c.doc;
      c.doc = (id) => ({
        ...doc(id),
        get: async () => ({
          exists: true,
          data: () =>
            name === 'meta'
              ? { uid: 'owner' }
              : { phone: shopper.phone, addrs: [{ id: 'home' }], favs: ['A'] },
        }),
      });
    }
    return c;
  };
  await a.cloudInit();
  await a.login({ uid: shopper.uid, email: 'p' + shopper.phone + '@uigo-b6535.firebaseapp.com' });
  a.tick(600);
  assert.equal(a.S.addrs[shopper.phone][0].id, 'home');
  assert.equal(a.S.favs[shopper.phone][0], 'A');
});

test('Проверка паролей в браузере и Worker совпадает при регистрации и сбросе', async () => {
  const a = app();
  const worker = await import(
    'data:text/javascript;base64,' + Buffer.from(read('sms-worker/worker.js')).toString('base64')
  );
  for (const [pw, valid] of Object.entries({
    Пароль01: true,
    Ёж123456: true,
    Abcdef12: true,
    abcdE123: false,
    Я123456: false,
    'A12345😀': false,
    '1Abcdefg': false,
    ' Пароль01': false,
  })) {
    assert.equal(a.validPassword(pw), valid, pw);
    for (const path of ['register', 'reset']) {
      let reachedVerification = false;
      const env = {
        VERIFY: {
          idFromName: () => 1,
          get: () => ({
            fetch: async () => {
              reachedVerification = true;
              return Response.json({ ok: false, error: 'not_verified' });
            },
          }),
        },
      };
      const result = await worker.default.fetch(
        new Request('https://example.invalid/' + path, {
          method: 'POST',
          body: JSON.stringify({ password: pw, phone: shopper.phone, sid: 'local' }),
        }),
        env,
      );
      assert.equal(reachedVerification, valid);
      assert.equal((await result.json()).error, valid ? 'not_verified' : 'weak_password');
    }
  }
});
test('В браузере сохраняется только корзина', () => {
  const a = app();
  Object.assign(a.S, basket());
  a.S.addrs[shopper.phone] = [{ id: 'private' }];
  a.save();
  assert.deepEqual(JSON.parse(a.stored()), { carts: basket().carts });
});

function pushApp(role = 'owner') {
  const a = app();
  a.S.session = { ...shopper, role };
  const N = { permission: 'default', requestPermission: async () => (N.permission = 'granted') };
  const msg = { getToken: async () => 'device-test' };
  Object.assign(a.ctx.window, { Notification: N, PushManager: class {} });
  a.ctx.navigator.serviceWorker = { ready: Promise.resolve({}) };
  a.ctx.firebase.messaging = Object.assign(() => msg, { isSupported: async () => true });
  a.ctx.firebase.firestore.FieldValue.arrayUnion = (value) => [value];
  return { a, N, msg };
}

for (const role of ['owner', 'user']) {
  test('Нажатие кнопки push запрашивает разрешение и сохраняет устройство ' + role, async () => {
    const { a, N } = pushApp(role);
    assert.match(a.pushCard(role === 'user'), /data-notif/);
    const click = a.click({ notif: '' });
    assert.equal(N.permission, 'granted');
    assert.match(a.pushCard(), /Разрешить/);
    await click;
    assert.equal(a.dbWrites.length, 1);
    const write = a.dbWrites[0];
    assert.equal(write.name, 'users');
    assert.equal(write.id, shopper.uid);
    assert.equal(write.data.fcm[0], 'device-test');
    assert.equal(write.data.isOwner, role === 'owner');
    assert.match(a.pushCard(), /включены на этом устройстве/);
  });
}
test('При отказе, закрытии и зависании запроса push есть понятное объяснение', async () => {
  for (const option of ['denied', 'default', 'hang', 'error']) {
    const { a, N } = pushApp();
    N.requestPermission = () => {
      if (option === 'hang') return new Promise(() => {});
      if (option === 'error') throw Error('permission');
      return Promise.resolve(option);
    };
    const click = a.click({ notif: '' });
    if (option === 'hang') a.tick(30000);
    await click;
    assert.match(a.pushCard(), option === 'denied' ? /заблокировал/ : /Попробовать снова/);
    assert.equal(a.dbWrites.length, 0);
  }
});
test('Если Firebase не записал устройство, можно повторить подключение', async () => {
  const { a } = pushApp();
  a.db.collection = () => ({
    doc: () => ({
      set: async () => {
        throw Error('offline');
      },
    }),
  });
  await a.click({ notif: '' });
  assert.match(a.pushCard(), /Повторить подключение/);
  assert.ok(!a.notes.includes('Уведомления включены'));
});
test('Двойной клик и смена аккаунта не переносят push на другой аккаунт', async () => {
  const { a, N } = pushApp();
  let calls = 0;
  N.requestPermission = async () => {
    calls++;
    return 'granted';
  };
  const both = Promise.all([a.click({ notif: '' }), a.click({ notif: '' })]);
  a.auth.currentUser = { uid: 'other' };
  await both;
  assert.equal(calls, 1);
  assert.equal(a.dbWrites.length, 0);
});
test('Нет поддержки push — видна инструкция вместо неработающей кнопки', async () => {
  const { a } = pushApp();
  delete a.ctx.window.PushManager;
  assert.match(a.pushCard(), /Safari/);
  assert.doesNotMatch(a.pushCard(), /data-notif/);
});

test('Витрина скрывает пустые категории, каталог обновляется при поступлении', () => {
  const a = app();
  a.S.products = [item()];
  assert.equal(a.shopSections().length, 1);
  assert.equal(a.shopSections()[0].id, 'kitchen');
  a.S.products.push({ ...item('B'), cat: 'clean' });
  assert.equal(a.shopSections().length, 2);
});
test('Опт учитывает порог, сортирует и фильтрует по цене за штуку', () => {
  const a = app();
  a.S.products = [
    { ...item('A', 11), price: 100, whole: 95 },
    { ...item('B', 10), price: 150, whole: 70 },
    { ...item('C', 9), whole: 20 },
    item('D', 20),
  ];
  Object.assign(a.st.f, { whole: true, sort: 'cheap' });
  a.st.stack = [{ v: 'list' }];
  assert.equal(
    a
      .filtered('')
      .map((p) => p.id)
      .join(','),
    'B,A',
  );
  a.st.f.max = '80';
  const result = a.filtered('');
  assert.equal(result.length, 1);
  assert.match(a.card(result[0]), /70<sup>/);
  assert.match(a.card(result[0]), /от 10 шт/);
  assert.match(a.card(result[0]), /В розницу 150/);
});
test('Закрытие фильтров без применения сохраняет выбор покупателя', async () => {
  const a = app();
  a.S.products = [item()];
  const before = JSON.stringify(a.st.f);
  await a.click({ filter: '' });
  await a.fire('click', {
    closest: (s) => (s === 'button' ? { dataset: { sflag: 'whole' }, classList: { toggle: noop } } : null),
  });
  await a.click({ close: '' });
  assert.equal(JSON.stringify(a.st.f), before);
});
test('Офлайн-кэш содержит те же версии скрипта и стилей, что и главная', async () => {
  const sw = read('sw.js');
  const assets = [...html.matchAll(/(?:href|src)="(shop\.(?:css|js)\?v=\d+)"/g)].map((m) => m[1]);
  assert.equal(assets.length, 2);
  assert.equal(assets[0].split('?')[1], assets[1].split('?')[1]);
  for (const path of assets) assert.ok(sw.includes("'" + path + "'"));
});

test('На баннере только новинки в наличии, начиная с последней, без рекламы и промокодов', () => {
  const a = app();
  a.st.ready = true;
  a.S.settings.newDays = 3;
  const now = Date.now();
  a.S.products = [
    { ...item('A'), created: now - 864e5 },
    { ...item('old', 45), disc: 30, whole: 20, created: now - 4 * 864e5 },
    { ...item('sold', 0), created: now },
    { ...item('B'), name: 'Крем <лето>', disc: 15, created: now - 5000 },
  ];
  const block = a.storeHighlights();
  assert.deepEqual([...block.matchAll(/data-open="([^"]+)"/g)].map(m => m[1]), ['B', 'A']);
  assert.match(block, /Крем &lt;лето&gt;/);
  assert.match(block, /85\sсом/);
  assert.match(block, /data-rotate/);
  assert.doesNotMatch(block, /data-akpromo|Оптовые цены|data-list="sale"/);
});
test('Одна новинка без кнопок перелистывания, после окончания срока остаются категории', () => {
  const a = app();
  a.st.ready = true;
  a.S.products = [{ ...item(), created: Date.now() - 2 * 864e5 }];
  a.S.settings.newDays = 3;
  const single = a.storeHighlights();
  assert.match(single, /data-open="A"/);
  assert.doesNotMatch(single, /data-slide|data-rotate/);
  a.S.settings.newDays = 1;
  assert.doesNotMatch(a.storeHighlights(), /class="arrivals"/);
  assert.match(a.storeHighlights(), /data-list="cat:kitchen"/);
});

test('Ответ на заказ потерян, но заказ записан: покупатель видит успех, корзина очищена', async () => {
  for (const written of [true, false]) {
    const a = app(),
      collection = a.db.collection;
    Object.assign(a.S, basket());
    a.st.ck.ship = 'pick';
    a.db.collection = (name) => {
      const c = collection(name);
      if (name !== 'orders') return c;
      return {
        ...c,
        doc: (id) => ({
          ...c.doc(id),
          get: async () => ({ exists: written, data: () => ({ uid: shopper.uid, num: '777' }) }),
        }),
      };
    };
    a.waitFor(Promise.reject(Object.assign(Error('offline'), { code: 'unavailable' })));
    await a.placeOrder();
    assert.equal(a.cart().A, written ? undefined : 1);
    assert.equal(a.notes.some((x) => /Не удалось оформить/.test(x)), !written);
  }
});
test('Пустое количество в корзине не удаляет товар, ноль удаляет', async () => {
  const a = app();
  Object.assign(a.S, basket());
  await a.fire('change', { value: '', dataset: { ci: 'A' } });
  assert.equal(a.cart().A, 1);
  await a.fire('change', { value: '0', dataset: { ci: 'A' } });
  assert.equal(a.cart().A, undefined);
});
test('Избранное гостя переживает перезагрузку, чужие списки на устройстве не остаются', () => {
  const a = app({ cached: JSON.stringify({ carts: {}, favs: { guest: ['A'], other: ['B'] } }) });
  assert.deepEqual(JSON.parse(JSON.stringify(a.S.favs)), { guest: ['A'] });
  a.save();
  assert.deepEqual(JSON.parse(a.stored()).favs, { guest: ['A'] });
});
test('Покупателю не показывают «Хит» по его собственным заказам', () => {
  const a = app();
  Object.assign(a.S, basket());
  a.S.orders = [{ id: 'o', uid: shopper.uid, status: 'done', items: [{ pid: 'A', qty: 7 }] }];
  assert.doesNotMatch(a.card(a.S.products[0]), /Хит/);
  a.S.session.role = 'owner';
  assert.match(a.card(a.S.products[0]), /Хит/);
});
test('Промокод, выбранный гостем, остаётся после входа', async () => {
  const a = app();
  a.S.session = null;
  await a.cloudInit();
  a.st.ck.promo = 'ДОМ10';
  const collection = a.db.collection;
  a.db.collection = (name) => ({
    ...collection(name),
    doc: (id) => ({
      ...collection(name).doc(id),
      get: async () => ({ exists: name === 'users', data: () => ({ phone: shopper.phone }) }),
    }),
  });
  await a.login({ uid: shopper.uid, email: 'p' + shopper.phone + '@uigo-b6535.firebaseapp.com' });
  assert.equal(a.S.session.role, 'user');
  assert.equal(a.st.ck.promo, 'ДОМ10');
  await a.login(null);
  assert.equal(a.st.ck.promo, '');
});

// Владелец меняет цену и сразу закрывает вкладку: цена для проверки заказов должна уйти вместе с товаром
for (const [what, price, expected] of [
  ['новая цена', '120', 120],
  ['только описание', '100', null],
])
  test('Сохранение товара и цены для проверки заказов одной записью: ' + what, async () => {
    const a = app();
    a.S.session = { role: 'owner', uid: 'owner' };
    const cup = { ...item('A', 5), whole: 0, disc: 0 };
    a.S.products = [cup, item('B', 5)];
    Object.assign(a.seen, { p: true, s: true });
    a.st.edit = { base: { ...cup }, pid: 'A', busy: false, colors: [], photos: [], more: 'ok', c0: '' };
    const values = { pN: 'Кружка', pC: 'kitchen', pPr: price, pS: '5', pD: '0', pDs: 'Новое' };
    for (const id of ['pW', 'pCol', 'pCo', 'pSup', 'pNew']) values[id] = '';
    for (const [id, value] of Object.entries(values)) a.nodes[id] = { value };
    await a.fire('submit', { id: 'fP', dataset: { id: 'A' } });
    assert.ok(a.dbWrites.some((w) => w.name === 'products'));
    const prices = a.dbWrites.find((w) => w.name === 'meta' && w.id === 'prices');
    assert.deepEqual(prices ? { ...prices.data.r } : null, expected && { A: expected, B: 100 });
  });

// Сервис кодов целиком: настоящий Verify поверх памяти. Как в Cloudflare, объект обрабатывает запросы по очереди.
async function smsService({ sms = '<status>0</status>' } = {}) {
  const mod = await import(
    'data:text/javascript;base64,' + Buffer.from(read('sms-worker/worker.js') + '\n//sms').toString('base64')
  );
  const mem = new Map();
  const verify = new mod.Verify({
    storage: {
      get: async (k) => mem.get(k),
      put: async (k, v) => void (typeof k === 'string' ? mem.set(k, v) : Object.entries(k).forEach((e) => mem.set(...e))),
      delete: async (k) => void [k].flat().forEach((x) => mem.delete(x)),
      getAlarm: async () => 1,
    },
  });
  let queue = Promise.resolve(),
    account = false;
  const sent = [],
    real = globalThis.fetch;
  globalThis.fetch = async (url, o) => {
    if (String(url).includes('nikita')) {
      sent.push(/код (\d{6})/.exec(o.body)[1]);
      return new Response(typeof sms === 'function' ? sms() : sms);
    }
    return Response.json(account ? { users: [{ localId: 'u', email: 'p996555000111@uigo-b6535.firebaseapp.com' }] } : {});
  };
  const env = {
    PROJECT_ID: 'demo-uigo', AUTH_EMULATOR: '127.0.0.1:9099', CODE_SECRET: 'x', SMS_PROVIDER: 'nikita', NIKITA_LOGIN: 'a',
    NIKITA_PWD: 'b', NIKITA_SENDER: 'c', ALLOWED_ORIGINS: 'https://shop.invalid', DAILY_LIMIT: '200',
    VERIFY: {
      idFromName: () => 1,
      get: () => ({
        fetch: (url, o) => (queue = queue.then(() => verify.fetch(new Request(url, o)))),
      }),
    },
  };
  const post = async (path, body, ip = '1.1.1.1') => {
    const r = await mod.default.fetch(
      new Request('https://sms.invalid/' + path, {
        method: 'POST',
        headers: { Origin: 'https://shop.invalid', 'CF-Connecting-IP': ip },
        body: JSON.stringify(body),
      }),
      env,
    );
    return r.json();
  };
  return { post, sent, env, done: () => (globalThis.fetch = real) };
}
test('Одновременные запросы кода не обходят лимиты SMS', async () => {
  const a = await smsService();
  try {
    const one = { phone: '996555000111', purpose: 'reg' };
    const same = await Promise.all(Array.from({ length: 8 }, () => a.post('send', one)));
    assert.equal(same.filter((x) => x.ok).length, 1, JSON.stringify(same[0]));
    assert.equal(a.sent.length, 1);
    const many = await Promise.all(
      Array.from({ length: 20 }, (_, i) => a.post('send', { phone: '9965550002' + (10 + i), purpose: 'reg' })),
    );
    assert.equal(many.filter((x) => x.ok).length, 9); // с одного адреса не больше 10 в час, один уже был
  } finally {
    a.done();
  }
});
test('Код нельзя подобрать одновременными попытками, верный код срабатывает один раз', async () => {
  const a = await smsService();
  try {
    const phone = '996555000111';
    await a.post('send', { phone, purpose: 'reg' });
    const bad = a.sent[0] === '000000' ? '000001' : '000000';
    const tries = await Promise.all(Array.from({ length: 12 }, () => a.post('check', { phone, code: bad })));
    assert.equal(tries.filter((x) => x.error === 'bad_code').length, 5);
    assert.equal((await a.post('check', { phone, code: a.sent[0] })).error, 'too_many_tries');
    await a.post('send', { phone: '996555000222', purpose: 'reg' });
    const good = { phone: '996555000222', code: a.sent[1] };
    assert.equal((await a.post('check', good)).ok, true);
  } finally {
    a.done();
  }
});
test('SMS не ушло: попытка не считается, можно сразу повторить', async () => {
  let n = 0;
  const a = await smsService({ sms: () => (n++ ? '<status>0</status>' : '<status>4</status>') });
  try {
    const one = { phone: '996555000111', purpose: 'reg' };
    assert.equal((await a.post('send', one)).ok, false);
    assert.equal((await a.post('send', one)).ok, true);
    assert.equal((await a.post('check', { phone: one.phone, code: a.sent[1] })).ok, true);
  } finally {
    a.done();
  }
});
