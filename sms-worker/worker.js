// Сервис SMS-кодов для UiGo (Cloudflare Workers, бесплатный тариф).
// Отправляет код через SMSPRO Nikita или Telegram Gateway, проверяет его и сам, ключом сервисного
// аккаунта Firebase, создаёт аккаунт покупателя или меняет ему пароль. Тариф Blaze не нужен.
//
// POST /send     {phone, purpose:'reg'|'reset'}            → {ok}
// POST /check    {phone, code}                             → {ok}        (код верный, ещё не потрачен)
// POST /register {phone, code, password}                   → {ok}        (аккаунт создан, входите по паролю)
// POST /reset    {phone, code, password}                   → {ok}        (пароль изменён)
// Ошибка: {ok:false, error:'код'} — коды см. ERR ниже.
//
// Переменные (wrangler.toml / Settings → Variables): PROJECT_ID, SMS_PROVIDER ('nikita', 'telegram' или 'telegram,nikita'),
// NIKITA_LOGIN, NIKITA_SENDER, ALLOWED_ORIGINS, DAILY_LIMIT. Секреты (wrangler secret put): FIREBASE_SA (JSON ключа
// сервисного аккаунта), CODE_SECRET (любая длинная строка), NIKITA_PWD, TG_TOKEN. Хранилище кодов: Durable Object с именем CODES.

const SAFE = '@uigo-b6535.firebaseapp.com', OLD = '@phone.uyut.app';
const TTL = 600, RESEND = 60, TRIES = 5, PER_PHONE_DAY = 5, PER_IP_HOUR = 10;

const enc = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const normPh = p => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '996' + d.slice(1); else if (d.length === 9) d = '996' + d; return d; };
const mail = (ph, dom = SAFE) => 'p' + ph + dom;
const fail = (error, status = 400) => ({ status, body: { ok: false, error } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allow = String(env.ALLOWED_ORIGINS || 'https://emirlannnn.github.io').split(',').map(s => s.trim());
    // приложение на телефоне шлёт запросы без Origin, сайт — со своим адресом
    const okOrigin = !origin || allow.includes(origin) || allow.includes('*');
    const cors = { 'Access-Control-Allow-Origin': okOrigin && origin ? origin : allow[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const out = r => new Response(JSON.stringify(r.body), { status: r.status || 200, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method !== 'POST' || !okOrigin) return out(fail('forbidden', 403));
    let b = {};
    try { b = await req.json(); } catch { return out(fail('bad_request')); }
    const ph = normPh(b.phone);
    if (!/^996\d{9}$/.test(ph)) return out(fail('bad_phone'));
    const ip = req.headers.get('CF-Connecting-IP') || 'local';
    const path = new URL(req.url).pathname.replace(/\/+$/, '');
    try {
      if (path === '/send') return out(await send(env, ph, b.purpose, ip));
      if (path === '/check') return out(await check(env, ph, b.code, false));
      if (path === '/register' || path === '/reset') {
        const pw = String(b.password || '').trim();
        if (pw.length < 6) return out(fail('weak_password'));
        const c = await check(env, ph, b.code, true);
        if (!c.body.ok) return out(c);
        return out(path === '/register' ? await register(env, ph, pw) : await reset(env, ph, pw));
      }
      return out(fail('not_found', 404));
    } catch (e) {
      console.error(e && e.stack || e);
      return out(fail(e && e.code || 'server', 500));
    }
  },
};

// ---------- коды ----------
// Коды и счётчики живут в одном Durable Object. Он обрабатывает запросы по очереди, а run() ничего не ждёт,
// поэтому одновременные запросы не могут обойти лимиты.
// shortcut: один объект на весь магазин, при тысячах запросов в секунду делить по номерам
export class Codes {
  constructor(ctx) { this.kv = ctx.storage.kv; }
  async fetch(req) { return Response.json(this.run(await req.json())); }
  run({ op, ph, h, ip, limit, use }) {
    const kv = this.kv, now = Date.now(), iso = new Date(now).toISOString(), day = iso.slice(0, 10);
    const key = 'c:' + ph, kPh = 'd:' + ph + ':' + day, kIp = 'i:' + ip + ':' + iso.slice(0, 13), kAll = 'all:' + day;
    const get = k => { const x = kv.get(k); return x && x.exp > now ? x : null; };
    const add = (k, d, ttl) => kv.put(k, { n: Math.max(0, ((get(k) || {}).n || 0) + d), exp: now + ttl * 1000 });
    const count = d => { add(kPh, d, 90000); add(kIp, d, 3700); add(kAll, d, 90000); };
    const n = k => (get(k) || {}).n || 0, c = get(key);
    if (op === 'new') {
      if (c && now - c.t < RESEND * 1000) return { error: 'wait' };
      if (n(kPh) >= PER_PHONE_DAY || n(kIp) >= PER_IP_HOUR) return { error: 'too_many', status: 429 };
      if (n(kAll) >= limit) return { error: 'daily_limit', status: 429 };
      for (const [k, x] of [...kv.list()]) if (x.exp <= now) kv.delete(k);
      kv.put(key, { h, n: 0, t: now, exp: now + TTL * 1000 });
      count(1);
    } else if (op === 'undo') { // SMS не ушло: код и счётчики не считаются
      if (c && c.h === h) { kv.delete(key); count(-1); }
    } else {
      if (!c) return { error: 'code_expired' };
      if (c.n >= TRIES) return { error: 'too_many_tries', status: 429 };
      if (c.h !== h) { kv.put(key, { ...c, n: c.n + 1 }); return { error: 'bad_code' }; }
      if (use) kv.delete(key);
    }
    return {};
  }
}
async function codes(env, b) {
  const r = await env.CODES.get(env.CODES.idFromName('codes')).fetch('https://codes/', { method: 'POST', body: JSON.stringify(b) });
  if (!r.ok) throw new Error('codes ' + r.status);
  return r.json();
}
async function send(env, ph, purpose, ip) {
  if (purpose !== 'reg' && purpose !== 'reset') return fail('bad_request');
  // не тратим SMS зря: регистрация — только свободный номер, новый пароль — только существующий
  const u = await findUser(env, ph);
  if (purpose === 'reg' && u) return fail('exists');
  if (purpose === 'reset' && !u) return fail('no_account');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'), h = await sha(env.CODE_SECRET + ph + code);
  // место в лимитах занимаем до отправки: иначе одновременные запросы успеют отправить лишние SMS
  const no = await codes(env, { op: 'new', ph, h, ip, limit: +(env.DAILY_LIMIT || 200) });
  if (no.error) return fail(no.error, no.status);
  const sent = await deliver(env, ph, code).catch(e => { console.error(e); return { ok: false }; });
  if (!sent.ok) { await codes(env, { op: 'undo', ph, h, ip }); return fail(sent.error || 'sms_failed', 502); }
  return { body: env.TEST_MODE === '1' && sent.test ? { ok: true, testCode: code } : { ok: true } };
}
async function check(env, ph, codeIn, use) {
  const code = String(codeIn || '').replace(/\D/g, '');
  const no = await codes(env, { op: 'check', ph, h: await sha(env.CODE_SECRET + ph + code), use });
  return no.error ? fail(no.error, no.status) : { body: { ok: true } };
}

// ---------- отправка ----------
async function deliver(env, ph, code) {
  const text = 'UiGo: код ' + code + '. Никому его не сообщайте.';
  let last = { ok: false, error: 'no_provider' };
  for (const p of String(env.SMS_PROVIDER || '').split(',').map(s => s.trim()).filter(Boolean)) {
    if (p === 'test' && env.TEST_MODE === '1') return { ok: true, test: true };
    if (p === 'nikita') last = await nikita(env, ph, text);
    else if (p === 'telegram') last = await telegram(env, ph, code);
    if (last.ok) return last;
    console.warn('provider', p, last.error);
  }
  return last;
}
// SMSPRO Nikita: https://smspro.nikita.kg/kg/documents/smspro.nikita.kg-XML-api_EN.pdf
async function nikita(env, ph, text) {
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const id = (Date.now().toString(36) + Math.random().toString(36).slice(2)).slice(0, 12);
  const xml = `<?xml version="1.0" encoding="UTF-8"?><message><login>${x(env.NIKITA_LOGIN)}</login><pwd>${x(env.NIKITA_PWD)}</pwd><id>${id}</id><sender>${x(env.NIKITA_SENDER)}</sender><text>${x(text)}</text><phones><phone>${ph}</phone></phones></message>`;
  const r = await fetch('https://smspro.nikita.kg/api/message', { method: 'POST', headers: { 'Content-Type': 'application/xml' }, body: xml });
  const t = await r.text(), st = (/<status>(\d+)<\/status>/.exec(t) || [])[1];
  return st === '0' ? { ok: true } : { ok: false, error: 'nikita_' + (st || r.status) };
}
// Telegram Gateway: https://core.telegram.org/gateway/api — код приходит в Telegram, только если у номера есть Telegram
async function telegram(env, ph, code) {
  const r = await fetch('https://gatewayapi.telegram.org/sendVerificationMessage', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.TG_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone_number: '+' + ph, code, ttl: TTL }),
  });
  const j = await r.json().catch(() => ({}));
  return j.ok ? { ok: true } : { ok: false, error: 'telegram_' + (j.error || r.status) };
}

// ---------- Firebase Authentication (Admin REST API ключом сервисного аккаунта) ----------
let tok = null;
async function google(env) {
  if (env.AUTH_EMULATOR) return 'owner';
  if (tok && tok.exp > Date.now() + 60e3) return tok.v;
  const sa = JSON.parse(env.FIREBASE_SA), now = Math.floor(Date.now() / 1000);
  const head = b64u(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = b64u(enc.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claim)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + sig });
  const j = await r.json();
  if (!j.access_token) throw Object.assign(new Error('google token'), { code: 'firebase_key' });
  tok = { v: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return tok.v;
}
async function idt(env, path, body) {
  const base = env.AUTH_EMULATOR ? 'http://' + env.AUTH_EMULATOR + '/identitytoolkit.googleapis.com' : 'https://identitytoolkit.googleapis.com';
  const r = await fetch(base + '/v1/projects/' + env.PROJECT_ID + path, { method: 'POST', headers: { Authorization: 'Bearer ' + await google(env), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(JSON.stringify(j)), { code: /EMAIL_EXISTS/.test(JSON.stringify(j)) ? 'exists' : 'firebase' });
  return j;
}
// аккаунт номера: новый служебный адрес или старый (phone.uyut.app)
async function findUser(env, ph) {
  const j = await idt(env, '/accounts:lookup', { email: [mail(ph), mail(ph, OLD)] });
  const u = j.users || [];
  return u.find(x => x.email === mail(ph)) || u[0] || null;
}
async function register(env, ph, password) {
  if (await findUser(env, ph)) return fail('exists');
  await idt(env, '/accounts', { email: mail(ph), password, phoneNumber: '+' + ph });
  return { body: { ok: true } };
}
async function reset(env, ph, password) {
  const u = await findUser(env, ph);
  if (!u) return fail('no_account');
  await idt(env, '/accounts:update', { localId: u.localId, password });
  return { body: { ok: true } };
}
