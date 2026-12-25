// Лимиты сервиса SMS: настоящий worker.js, вместо Firebase, Nikita и Cloudflare — подделки в памяти
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Codes } from '../sms-worker/worker.js';

const pause = () => new Promise(r => setTimeout(r, 2));
function setup({ users = [], sms = '0' } = {}) {
  const m = new Map(), kv = { get: k => m.get(k), put: (k, v) => m.set(k, structuredClone(v)), delete: k => m.delete(k), list: () => m.entries() };
  const obj = new Codes({ storage: { kv } }), sent = [], pw = [];
  const env = { PROJECT_ID: 'p', AUTH_EMULATOR: 'auth', CODE_SECRET: 's', SMS_PROVIDER: 'nikita', DAILY_LIMIT: '12', ALLOWED_ORIGINS: '*',
    CODES: { idFromName: x => x, get: () => ({ fetch: async (u, o) => { await pause(); return obj.fetch(new Request(u, o)); } }) } };
  globalThis.fetch = async (u, o) => {
    await pause(); u = String(u);
    if (u.includes('nikita')) { sent.push(/код (\d{6})/.exec(o.body)[1]); return new Response(`<status>${env.sms ?? sms}</status>`); }
    if (u.endsWith(':lookup')) return Response.json({ users: JSON.parse(o.body).email.filter(e => users.includes(e)).map(email => ({ email, localId: email })) });
    pw.push(JSON.parse(o.body)); return Response.json({});
  };
  const call = async (path, b, ip = '1.1.1.1') => (await worker.fetch(new Request('https://w' + path, { method: 'POST', headers: { 'CF-Connecting-IP': ip }, body: JSON.stringify(b) }), env)).json();
  return { call, sent, pw, m, env };
}
const ph = i => '99655500' + String(i).padStart(4, '0'), mail = p => 'p' + p + '@uigo-b6535.firebaseapp.com';
const count = (a, e) => a.filter(x => (x.error || 'ok') === e).length;

test('200 одновременных попыток: проверяются только 5, пароль не меняется', async () => {
  const s = setup({ users: [mail(ph(1))] });
  assert.deepEqual(await s.call('/send', { phone: ph(1), purpose: 'reset' }), { ok: true });
  const wrong = Array.from({ length: 200 }, (_, i) => String(i).padStart(6, '0')).filter(c => c !== s.sent[0]);
  const r = await Promise.all(wrong.map(code => s.call('/reset', { phone: ph(1), code, password: 'secret1' })));
  assert.equal(count(r, 'bad_code'), 5);
  assert.equal(count(r, 'too_many_tries'), wrong.length - 5);
  assert.equal((await s.call('/reset', { phone: ph(1), code: s.sent[0], password: 'secret1' })).error, 'too_many_tries');
  assert.equal(s.pw.length, 0);
});
test('одновременные запросы кода на один номер: уходит одна SMS', async () => {
  const s = setup();
  const r = await Promise.all(Array.from({ length: 30 }, () => s.call('/send', { phone: ph(2), purpose: 'reg' })));
  assert.deepEqual([count(r, 'ok'), count(r, 'wait'), s.sent.length], [1, 29, 1]);
});
test('лимит на адрес и на весь магазин', async () => {
  const s = setup();
  const one = await Promise.all(Array.from({ length: 20 }, (_, i) => s.call('/send', { phone: ph(i), purpose: 'reg' })));
  assert.deepEqual([count(one, 'ok'), count(one, 'too_many')], [10, 10]);
  const all = await Promise.all(Array.from({ length: 20 }, (_, i) => s.call('/send', { phone: ph(100 + i), purpose: 'reg' }, '2.2.2.' + i)));
  assert.deepEqual([count(all, 'ok'), count(all, 'daily_limit'), s.sent.length], [2, 18, 12]);
});
test('SMS не ушло: лимит не тратится, можно сразу повторить', async () => {
  const s = setup({ sms: '4' });
  assert.equal((await s.call('/send', { phone: ph(3), purpose: 'reg' })).error, 'nikita_4');
  s.env.sms = '0';
  assert.deepEqual(await s.call('/send', { phone: ph(3), purpose: 'reg' }), { ok: true });
});
test('верный код: регистрация проходит, второй раз тем же кодом нельзя', async () => {
  const s = setup();
  await s.call('/send', { phone: ph(4), purpose: 'reg' });
  assert.deepEqual(await s.call('/check', { phone: ph(4), code: s.sent[0] }), { ok: true });
  assert.deepEqual(await s.call('/register', { phone: ph(4), code: s.sent[0], password: 'secret1' }), { ok: true });
  assert.equal(s.pw[0].email, mail(ph(4)));
  assert.equal((await s.call('/register', { phone: ph(4), code: s.sent[0], password: 'secret1' })).error, 'code_expired');
});
test('код живёт 10 минут', async t => {
  const s = setup();
  await s.call('/send', { phone: ph(5), purpose: 'reg' });
  const now = Date.now(); t.mock.method(Date, 'now', () => now + 601e3);
  assert.equal((await s.call('/check', { phone: ph(5), code: s.sent[0] })).error, 'code_expired');
});
