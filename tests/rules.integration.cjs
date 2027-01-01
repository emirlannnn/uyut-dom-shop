// Only runs against the local emulators of demo-uigo.
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const {
  doc,
  setDoc,
  getDoc,
  writeBatch,
  serverTimestamp,
  updateDoc,
  deleteDoc,
  runTransaction,
} = require('firebase/firestore');
const { ref, uploadBytes } = require('firebase/storage');
const assert = require('node:assert/strict');
async function run() {
  for (const name of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_STORAGE_EMULATOR_HOST'])
    assert.match(process.env[name] || '', /^(127\.0\.0\.1|localhost):\d+$/);
  const env = await initializeTestEnvironment({ projectId: 'demo-uigo' });
  try {
    const owner = env.authenticatedContext('owner'),
      user = env.authenticatedContext('client');
    const db = user.firestore(),
      shop = owner.firestore(),
      guest = env.unauthenticatedContext().firestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const admin = ctx.firestore();
      await setDoc(doc(admin, 'meta/owner'), { uid: 'owner' });
      await setDoc(doc(admin, 'meta/prices'), {
        r: { A: 100 },
        w: {},
        th: 10,
        qn: [1, 2],
        big: [],
        promo: {},
        ship: { Самовывоз: 0 },
      });
    });
    await assertSucceeds(setDoc(doc(shop, 'products/A'), { stock: 4, price: 100 }));
    await assertSucceeds(getDoc(doc(guest, 'products/A')));
    await assertSucceeds(setDoc(doc(db, 'users/client'), { favs: ['A'] }));
    await assertFails(getDoc(doc(guest, 'users/client')));
    await assertFails(getDoc(doc(env.authenticatedContext('other').firestore(), 'users/client')));
    await assertSucceeds(setDoc(doc(shop, 'suppliers/test'), { name: 'test' }));
    await assertFails(getDoc(doc(db, 'suppliers/test')));
    const oid = 'A'.repeat(20),
      order = 'orders/' + oid,
      b = writeBatch(db);
    b.set(doc(db, order), {
      num: '111111',
      uid: 'client',
      name: 'Тест',
      phone: '996000000000',
      contact: '996000000000',
      phoneOk: false,
      items: [{ pid: 'A', qty: 1, unit: 100 }],
      pids: ['A'],
      q: { A: 1 },
      u: { A: 100 },
      wq: {},
      wu: {},
      goods: 100,
      total: 100,
      shipName: 'Самовывоз',
      ship: 0,
      payName: 'Тест',
      promo: '',
      disc: 0,
      addr: 'Тест',
      date: Date.now(),
      status: 'new',
      at: serverTimestamp(),
    });
    b.update(doc(db, 'products/A'), { stock: 3, lastOrder: oid });
    b.set(doc(db, 'orderLocks/client'), { start: serverTimestamp(), n: 1, oid });
    await assertSucceeds(b.commit());
    await assertSucceeds(getDoc(doc(db, order)));
    await assertFails(getDoc(doc(guest, order)));
    await assertSucceeds(
      runTransaction(shop, async (tr) => {
        const prod = doc(shop, 'products/A'),
          o = doc(shop, order);
        const snap = await tr.get(prod);
        await tr.get(o);
        tr.update(prod, { stock: snap.data().stock + 1 });
        tr.update(o, { status: 'cancel', stAt: serverTimestamp() });
      }),
    );
    assert.equal((await getDoc(doc(shop, 'products/A'))).data().stock, 4);
    const file = 'reels/test.mp4',
      data = new Uint8Array([1, 2, 3]),
      meta = { contentType: 'video/mp4' };
    await assertFails(uploadBytes(ref(user.storage(), 'reels/guest.mp4'), data, meta));
    await assertSucceeds(uploadBytes(ref(owner.storage(), file), data, meta));
    // Run the actual scheduled function against local Firestore and in-memory Durable Object storage.
    const code = require('node:fs').readFileSync('sms-worker/worker.js');
    const worker = await import('data:text/javascript;base64,' + code.toString('base64'));
    const memory = new Map([['n:cur', { at: Date.now() - 10000, exp: Date.now() + 60000 }]]);
    const verify = new worker.Verify({
      storage: {
        getAlarm: async () => 1,
        get: async (k) => memory.get(k),
        delete: async (k) => memory.delete(k),
        put: async (k, v) => {
          if (typeof k === 'string') memory.set(k, v);
          else for (const [key, value] of Object.entries(k)) memory.set(key, value);
        },
      },
    });
    const local = {
      PROJECT_ID: 'demo-uigo',
      AUTH_EMULATOR: 'localhost',
      FS_EMULATOR: process.env.FIRESTORE_EMULATOR_HOST,
      VERIFY: {
        idFromName: () => 1,
        get: () => ({ fetch: (url, o) => verify.fetch(new Request(url, o)) }),
      },
    };
    await worker.default.scheduled({}, local);
    for (const k of ['pos:at', 'pos:stAt']) assert.ok(memory.get(k)?.position.name.endsWith(oid), k);
    await worker.default.scheduled({}, local);
    await assertFails(deleteDoc(doc(db, order)));
    await assertSucceeds(deleteDoc(doc(shop, order)));
    console.log('OK: Worker events, actual REST pagination cursors');
    console.log('OK: Firestore, stock, orders, user profiles, supplier and Storage roles');
  } finally {
    await env.cleanup();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
