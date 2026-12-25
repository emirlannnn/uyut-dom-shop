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
// сервисного аккаунта), CODE_SECRET (любая длинная строка), NIKITA_PWD, TG_TOKEN. Хранилище кодов: KV с именем CODES.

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
async function send(env, ph, purpose, ip) {
  if (purpose !== 'reg' && purpose !== 'reset') return fail('bad_request');
  const kv = env.CODES, now = Date.now(), day = new Date().toISOString().slice(0, 10), hour = day + new Date().getUTCHours();
  const prev = await kv.get('c:' + ph, 'json');
  if (prev && now - prev.t < RESEND * 1000) return fail('wait');
  const nPh = +(await kv.get('d:' + ph + ':' + day) || 0), nIp = +(await kv.get('i:' + ip + ':' + hour) || 0), nAll = +(await kv.get('all:' + day) || 0);
  if (nPh >= PER_PHONE_DAY || nIp >= PER_IP_HOUR) return fail('too_many', 429);
  if (nAll >= +(env.DAILY_LIMIT || 200)) return fail('daily_limit', 429);
  // не тратим SMS зря: регистрация — только свободный номер, новый пароль — только существующий
  const u = await findUser(env, ph);
  if (purpose === 'reg' && u) return fail('exists');
  if (purpose === 'reset' && !u) return fail('no_account');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
  const sent = await deliver(env, ph, code);
  if (!sent.ok) return fail(sent.error || 'sms_failed', 502);
  await kv.put('c:' + ph, JSON.stringify({ h: await sha(env.CODE_SECRET + ph + code), n: 0, t: now, p: purpose }), { expirationTtl: TTL });
  await kv.put('d:' + ph + ':' + day, String(nPh + 1), { expirationTtl: 90000 });
  await kv.put('i:' + ip + ':' + hour, String(nIp + 1), { expirationTtl: 3700 });
  await kv.put('all:' + day, String(nAll + 1), { expirationTtl: 90000 });
  return { body: env.TEST_MODE === '1' && sent.test ? { ok: true, testCode: code } : { ok: true } };
}
async function check(env, ph, codeIn, use) {
  const kv = env.CODES, key = 'c:' + ph, c = await kv.get(key, 'json');
  const code = String(codeIn || '').replace(/\D/g, '');
  if (!c) return fail('code_expired');
  if (c.n >= TRIES) { await kv.delete(key); return fail('too_many_tries', 429); }
  if ((await sha(env.CODE_SECRET + ph + code)) !== c.h) {
    await kv.put(key, JSON.stringify({ ...c, n: c.n + 1 }), { expirationTtl: Math.max(60, TTL - Math.floor((Date.now() - c.t) / 1000)) });
    return fail('bad_code');
  }
  if (use) await kv.delete(key);
  return { body: { ok: true } };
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
