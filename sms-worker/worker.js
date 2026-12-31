// Сервис подтверждения номера для UiGo (Cloudflare Workers, бесплатный тариф).
// Номер подтверждается одним из способов: бесплатно через Telegram-бота (покупатель жмёт «Поделиться номером»),
// бесплатно через WhatsApp (покупатель сам отправляет нам код, входящие сообщения Meta не оплачиваются)
// или кодом из SMS (SMSPRO Nikita / Telegram Gateway, платно). Потом сервис сам, ключом сервисного аккаунта
// Firebase, создаёт аккаунт покупателя или меняет ему пароль. Тариф Blaze не нужен.
//
// GET  /config                                             → {ok, sms, tg, wa}  (какие способы включены)
// POST /start    {phone, purpose:'reg'|'reset'}            → {ok, sid, tg, wa}  (ссылки на бота и в WhatsApp)
// POST /status   {phone, sid}                              → {ok, verified, error?}
// POST /register {phone, sid | code, password}             → {ok}
// POST /reset    {phone, sid | code, password}             → {ok}
// POST /notify   {idToken, op:'status'|'link'|'off'}       → {ok, on, link?} (уведомления о заказах в Telegram; idToken — вход Firebase)
// Раз в минуту (cron) сервис сам смотрит новые заказы и смены статуса в Firestore и сообщает владельцу и покупателю.
// POST /tg  — вебхук Telegram-бота, GET|POST /wa — вебхук WhatsApp Cloud API, GET /tg-setup — подключить вебхук бота.
//
// POST /send     {phone, purpose:'reg'|'reset'}            → {ok}
// POST /check    {phone, code}                             → {ok}        (код верный, ещё не потрачен)
// Ошибка: {ok:false, error:'код'} — коды см. ERR ниже.
//
// Переменные (wrangler.toml / Settings → Variables): PROJECT_ID, SMS_PROVIDER ('nikita', 'telegram' или 'telegram,nikita'),
// NIKITA_LOGIN, NIKITA_SENDER, ALLOWED_ORIGINS, DAILY_LIMIT. Секреты (wrangler secret put): FIREBASE_SA (JSON ключа
// сервисного аккаунта), CODE_SECRET (любая длинная строка), NIKITA_PWD, TG_TOKEN. Всё хранится в Durable Object VERIFY.
// Telegram-бот: секрет TG_BOT_TOKEN (имя бота сервис узнаёт сам). WhatsApp: переменная WA_NUMBER (номер,
// подключённый к Cloud API), секреты WA_APP_SECRET и WA_VERIFY. Сеансы подтверждения: Durable Object VERIFY.

const SAFE = '@uigo-b6535.firebaseapp.com', OLD = '@phone.uyut.app';
const TTL = 600, RESEND = 60, TRIES = 5, PER_PHONE_DAY = 5, PER_IP_HOUR = 10, V_TTL = 900, V_PER_IP_HOUR = 15, V_PER_PHONE_DAY = 10;

const enc = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const normPh = p => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '0') d = '996' + d.slice(1); else if (d.length === 9) d = '996' + d; return d; };
const mail = (ph, dom = SAFE) => 'p' + ph + dom;
const fail = (error, status = 400) => ({ status, body: { ok: false, error } });

export default {
  async scheduled(ev, env) { await notifyTick(env); },
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allow = String(env.ALLOWED_ORIGINS || 'https://emirlannnn.github.io').split(',').map(s => s.trim());
    // приложение на телефоне шлёт запросы без Origin, сайт — со своим адресом
    const okOrigin = !origin || allow.includes(origin) || allow.includes('*');
    const cors = { 'Access-Control-Allow-Origin': okOrigin && origin ? origin : allow[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const out = r => new Response(JSON.stringify(r.body), { status: r.status || 200, headers: { ...cors, 'Content-Type': 'application/json' } });
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '');
    // SMS-коды раньше лежали в KV CODES; без него храним их там же, где сеансы (меньше шагов при запуске)
    if (!env.CODES && env.VERIFY) env = { ...env, CODES: doKV(env) };
    try {
      // вебхуки мессенджеров и служебные адреса: без Origin и номера в теле
      if (path === '/tg') return await tgHook(req, env);
      if (path === '/wa') return await waHook(req, env, url);
      if (path === '/tg-setup' && req.method === 'GET') return await tgSetup(env, url);
      if (path === '/config' && req.method === 'GET') return out({ body: { ok: true, ...await config(env) } });
    } catch (e) {
      console.error(e && e.stack || e);
      return new Response('ok');
    }
    if (req.method !== 'POST' || !okOrigin) return out(fail('forbidden', 403));
    let b = {};
    try { b = await req.json(); } catch { return out(fail('bad_request')); }
    if (path === '/notify') {
      try { return out(await notifyApi(env, b)); } catch (e) { console.error(e && e.stack || e); return out(fail('server', 500)); }
    }
    const ph = normPh(b.phone);
    if (!/^996\d{9}$/.test(ph)) return out(fail('bad_phone'));
    const ip = req.headers.get('CF-Connecting-IP') || 'local';
    try {
      if (path === '/start') return out(await start(env, ph, b.purpose, ip));
      if (path === '/status') return out(await vdo(env, 'status', { ph, sid: String(b.sid || '') }));
      if (path === '/send') return out(await send(env, ph, b.purpose, ip));
      if (path === '/check') return out(await check(env, ph, b.code, false));
      if (path === '/register' || path === '/reset') {
        const pw = b.password;
        if (typeof pw !== 'string' || pw !== pw.trim() || !/^\p{Lu}/u.test(pw) || [...pw].length < 8) {
          return out(fail('weak_password'));
        }
        // подтверждение: сеанс Telegram/WhatsApp (sid) или код из SMS (code)
        const c = b.sid ? await vdo(env, 'use', { ph, sid: String(b.sid), p: path === '/register' ? 'reg' : 'reset' }) : await check(env, ph, b.code, true);
        if (!c.body.ok) return out(c);
        return out(path === '/register' ? await register(env, ph, pw, c.body.chat) : await reset(env, ph, pw, c.body.chat));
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
/** @returns {Promise<{ok:boolean, error?:string, test?:boolean}>} */
async function deliver(env, ph, code) {
  const text = 'UiGo: код ' + code + '. Никому его не сообщайте.';
  /** @type {{ok:boolean, error?:string}} */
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
// chat — чат Telegram, где только что подтвердили этот номер: туда же будут приходить статусы заказов
const bindChat = (env, uid, chat) => chat && uid ? vdo(env, 'bind', { uid, chat }).catch(e => console.error('bind', e)) : null;
async function register(env, ph, password, chat) {
  if (await findUser(env, ph)) return fail('exists');
  const u = await idt(env, '/accounts', { email: mail(ph), password, phoneNumber: '+' + ph });
  await bindChat(env, u.localId, chat);
  return { body: { ok: true } };
}
async function reset(env, ph, password, chat) {
  const u = await findUser(env, ph);
  if (!u) return fail('no_account');
  // После подтверждения номера переносим старый служебный адрес без изменения UID.
  const patch = { localId: u.localId, password };
  if (u.email === mail(ph, OLD)) patch.email = mail(ph);
  await idt(env, '/accounts:update', patch);
  await bindChat(env, u.localId, chat);
  return { body: { ok: true } };
}

// ---------- подтверждение через Telegram-бота и WhatsApp ----------
// имя бота берём у самого Telegram по токену (getMe), чтобы не вписывать его вручную
let botName = null;
async function tgLink(env) {
  if (!env.TG_BOT_TOKEN) return '';
  if (env.TG_BOT) return 'https://t.me/' + String(env.TG_BOT).replace(/^@/, '');
  if (!botName) { const j = await tgApi(env, 'getMe', {}); if (j.ok && j.result && j.result.username) botName = j.result.username; }
  return botName ? 'https://t.me/' + botName : '';
}
const waNum = env => env.WA_NUMBER && env.WA_APP_SECRET ? normPh(env.WA_NUMBER) : '';
async function config(env) {
  const sms = String(env.SMS_PROVIDER || '').split(',').map(x => x.trim()).some(p =>
    (p === 'nikita' && env.NIKITA_LOGIN && env.NIKITA_PWD) || (p === 'telegram' && env.TG_TOKEN) || (p === 'test' && env.TEST_MODE === '1'));
  const tg = !!(await tgLink(env));
  return { sms: !!sms, tg, wa: !!waNum(env), notify: tg };
}
// все сеансы живут в одном Durable Object: так ответ бота сразу виден странице, без задержек KV
async function vdo(env, op, body) {
  const stub = env.VERIFY.get(env.VERIFY.idFromName('v1'));
  const r = await stub.fetch('https://verify/' + op, { method: 'POST', body: JSON.stringify(body) });
  const j = await r.json();
  return j.ok ? { body: j } : fail(j.error || 'server', j.status || 400);
}
// то же, что KV (get/put/delete с expirationTtl), но в Durable Object
function doKV(env) {
  const call = async (op, b) => (await vdo(env, op, b)).body;
  return {
    get: async (k, t) => { const v = (await call('kget', { k })).v; return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
    put: (k, v, o) => call('kput', { k, v: String(v), ttl: o && o.expirationTtl }),
    delete: k => call('kdel', { k }),
  };
}
async function start(env, ph, purpose, ip) {
  if (purpose !== 'reg' && purpose !== 'reset') return fail('bad_request');
  const cf = await config(env);
  if (!cf.tg && !cf.wa) return fail('no_messenger');
  const u = await findUser(env, ph);
  if (purpose === 'reg' && u) return fail('exists');
  if (purpose === 'reset' && !u) return fail('no_account');
  const r = await vdo(env, 'start', { ph, p: purpose, ip });
  if (!r.body.ok) return r;
  const { sid, code } = r.body;
  const wa = cf.wa ? 'https://wa.me/' + waNum(env) + '?text=' + encodeURIComponent('UiGo ' + code + ' — подтверждаю свой номер') : '';
  return { body: { ok: true, sid, tg: cf.tg ? (await tgLink(env)) + '?start=' + sid : '', wa, code: cf.wa ? code : '' } };
}

async function tgApi(env, method, body) {
  const r = await fetch('https://api.telegram.org/bot' + env.TG_BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json().catch(() => ({}));
}
const hookSecret = env => sha('tg-hook' + env.CODE_SECRET + env.TG_BOT_TOKEN);
// один раз открыть в браузере https://<адрес сервиса>/tg-setup — бот начнёт присылать сообщения сюда
async function tgSetup(env, url) {
  if (!env.TG_BOT_TOKEN) return new Response('Нет секрета TG_BOT_TOKEN', { status: 400 });
  const j = await tgApi(env, 'setWebhook', { url: url.origin + '/tg', secret_token: await hookSecret(env), allowed_updates: ['message'], drop_pending_updates: true });
  const link = j.ok ? await tgLink(env) : '';
  const miss = ['CODE_SECRET', 'FIREBASE_SA'].filter(k => !env[k] && !env.AUTH_EMULATOR);
  const t = j.ok ? 'Готово: бот ' + link.replace('https://t.me/', '@') + ' подключён к сервису.' + (miss.length ? '\nЕщё не заданы секреты: ' + miss.join(', ') : '\nТеперь вставьте адрес сервиса в Панель → Настройки магазина.')
    : 'Ошибка Telegram: ' + (j.description || 'нет ответа') + '. Проверьте токен бота (секрет TG_BOT_TOKEN).';
  return new Response(t, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
async function tgHook(req, env) {
  if (req.method !== 'POST' || !env.TG_BOT_TOKEN || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await hookSecret(env)) return new Response('forbidden', { status: 403 });
  const m = ((await req.json().catch(() => ({}))) || {}).message;
  if (!m || !m.from || !m.chat || m.chat.type !== 'private') return new Response('ok');
  const say = (text, kb) => tgApi(env, 'sendMessage', { chat_id: m.chat.id, text, reply_markup: kb || { remove_keyboard: true } });
  if (/^\/stop\b/.test(m.text || '')) {
    await vdo(env, 'unbind', { chat: m.chat.id });
    await say('Уведомления о заказах выключены. Включить снова можно в магазине UiGo.'); return new Response('ok');
  }
  const sid = /^\/start\s+([\w-]{16,64})/.exec(m.text || '');
  if (sid) {
    const l = await vdo(env, 'linkuse', { t: sid[1], chat: m.chat.id });
    if (l.body.ok) {
      const own = l.body.uid === await ownerUid(env).catch(() => '');
      await say('✅ Готово. ' + (own ? 'Сюда будут приходить новые заказы магазина UiGo.' : 'Сюда будут приходить статусы ваших заказов в UiGo.') + ' Выключить: /stop');
      return new Response('ok');
    }
    const r = await vdo(env, 'tgstart', { uid: m.from.id, sid: sid[1] });
    if (!r.body.ok) { await say('Ссылка устарела. Вернитесь в магазин UiGo и нажмите ' + (sid[1].startsWith('n_') ? '«Получать в Telegram»' : '«Подтвердить в Telegram»') + ' ещё раз.'); return new Response('ok'); }
    await say('Чтобы подтвердить номер для магазина UiGo, нажмите кнопку «Отправить мой номер» внизу.', { keyboard: [[{ text: '📱 Отправить мой номер', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true });
    return new Response('ok');
  }
  if (m.contact) {
    // принимаем только свой контакт: user_id контакта совпадает с отправителем
    if (m.contact.user_id !== m.from.id) { await say('Нужен ваш собственный номер. Нажмите кнопку «Отправить мой номер».'); return new Response('ok'); }
    const r = await vdo(env, 'confirm', { key: 't:' + m.from.id, chat: m.chat.id, ph: normPh(m.contact.phone_number) });
    const t = r.body.ok ? '✅ Номер подтверждён. Вернитесь в магазин UiGo — всё продолжится само.\n\nСюда же будут приходить статусы ваших заказов. Выключить: /stop'
      : r.body.error === 'other_number' ? 'Номер этого Telegram не совпадает с номером, который вы ввели в магазине. Введите в магазине номер своего Telegram или выберите другой способ.'
      : 'Ссылка устарела. Вернитесь в магазин UiGo и нажмите «Подтвердить в Telegram» ещё раз.';
    await say(t); return new Response('ok');
  }
  await say('Это бот магазина UiGo: он подтверждает номер и присылает статусы заказов. Чтобы включить уведомления, нажмите «Получать в Telegram» в магазине, в разделе «Мои заказы».');
  return new Response('ok');
}
async function waHook(req, env, url) {
  if (req.method === 'GET') { // проверка адреса при настройке вебхука в Meta
    const ok = env.WA_VERIFY && url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === env.WA_VERIFY;
    return new Response(ok ? url.searchParams.get('hub.challenge') : 'forbidden', { status: ok ? 200 : 403 });
  }
  const raw = await req.text();
  if (!env.WA_APP_SECRET) return new Response('forbidden', { status: 403 });
  const key = await crypto.subtle.importKey('raw', enc.encode(env.WA_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hex = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(raw)))].map(x => x.toString(16).padStart(2, '0')).join('');
  if (req.headers.get('X-Hub-Signature-256') !== 'sha256=' + hex) return new Response('forbidden', { status: 403 });
  const j = JSON.parse(raw || '{}');
  for (const e of j.entry || []) for (const ch of e.changes || []) for (const m of (ch.value && ch.value.messages) || []) {
    const code = (/\b(\d{6})\b/.exec(m.type === 'text' && m.text ? m.text.body : '') || [])[1];
    // номер отправителя сообщает сама WhatsApp, подделать его нельзя; отвечать не нужно — так бесплатно
    if (code) await vdo(env, 'confirm', { key: 'w:' + code, ph: normPh(m.from) });
  }
  return new Response('ok');
}

// ---------- уведомления о заказах ----------
const APP_URL = 'https://emirlannnn.github.io/uyut-dom-shop/';
const STAT = { new: 'Принят', work: 'Собирается', ship: 'В пути', done: 'Доставлен', cancel: 'Отменён' };
const SMSG = { new: 'Мы приняли ваш заказ.', work: 'Мы собираем ваш заказ.', ship: 'Заказ передан в доставку.', done: 'Заказ доставлен. Спасибо за покупку!', cancel: 'Заказ отменён.' };
const SICO = { new: '🧾', work: '📦', ship: '🚚', done: '✅', cancel: '❌' };


// Firestore REST ключом сервисного аккаунта (правила базы на него не действуют)
async function fs(env, path, body) {
  const base = env.FS_EMULATOR ? 'http://' + env.FS_EMULATOR : 'https://firestore.googleapis.com';
  const r = await fetch(base + '/v1/projects/' + env.PROJECT_ID + '/databases/(default)/documents' + path, {
    method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + await google(env), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  if (r.status === 404 && !body) return null;
  if (!r.ok) throw new Error('firestore ' + r.status + ' ' + (await r.text()).slice(0, 300));
  return r.json();
}
const val = v => 'mapValue' in v ? obj(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(val)
  : 'integerValue' in v ? +v.integerValue : 'timestampValue' in v ? Date.parse(v.timestampValue) : Object.values(v)[0];
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));
const ownerUid = async env => { const d = await fs(env, '/meta/owner'); return d ? obj(d.fields).uid || '' : ''; };
// Сохраняем точную метку Firestore и имя документа. В одной миллисекунде бывает несколько заказов.
async function ordersSince(env, field, from, after) {
  const query = {
    from: [{ collectionId: 'orders' }], limit: 200,
    orderBy: [field, '__name__'].map(fieldPath => ({ field: { fieldPath }, direction: 'ASCENDING' })),
    where: { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN',
      value: { timestampValue: new Date(from).toISOString() } } },
  };
  if (after) query.startAt = { values: [{ timestampValue: after.time }, { referenceValue: after.name }], before: false };
  const rows = await fs(env, ':runQuery', { structuredQuery: query });
  return rows.filter(r => r.document).map(({document:d}) => ({
    ...obj(d.fields), id:d.name.split('/').pop(), cursor:{time:d.fields[field].timestampValue,name:d.name}
  }));
}
function ownerText(o) {
  return '🛒 Новый заказ №' + o.num + '\nОткройте панель магазина, чтобы посмотреть заказ.';
}
// Отправить человеку в Telegram и в браузер. false — никуда не дошло из-за временного сбоя, надо повторить
async function sendTo(env, uid, m) {
  let done = false, again = false;
  const binding = (await vdo(env, 'chat', { uid })).body;
  if(!binding.ok) throw Error('notification binding');
  const chat=binding.chat;
  if (chat && env.TG_BOT_TOKEN) {
    const j = await tgApi(env, 'sendMessage', { chat_id: chat, text: m.text, reply_markup: { inline_keyboard: [[{ text: 'Открыть магазин', url: APP_URL }]] } }).catch(() => ({}));
    if (j.ok) done = true;
    else if (j.error_code === 403) await vdo(env, 'unbind', { chat }); // бота заблокировали
    else { console.warn('tg', j.error_code, j.description); again = again || !(j.error_code >= 400 && j.error_code < 429); }
  }
  if (env.ORDER_PUSH_SOURCE === 'functions') return done || !again;
  const u = await fs(env, '/users/' + encodeURIComponent(uid)).catch(() => { again = true; return null; });
  const bad = [];
  for (const token of ((u && obj(u.fields).fcm) || []).slice(-10)) {
    const r = await fetch((env.FCM_EMULATOR || 'https://fcm.googleapis.com') + '/v1/projects/' + env.PROJECT_ID + '/messages:send', {
      method: 'POST', headers: { Authorization: 'Bearer ' + await google(env), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token, data: { title: m.title, body: m.body, tag: m.tag, url: APP_URL }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } }),
    }).catch(() => null);
    if (r && r.ok) done = true;
    else if (r && r.status === 404) bad.push(token); // браузер отписался
    else { console.warn('fcm', r && r.status, r && (await r.text()).slice(0, 200)); again = again || !r || r.status === 429 || r.status >= 500; }
  }
  if (bad.length) await fs(env, ':commit', { writes: [{ transform: { document: u.name, fieldTransforms: [{ fieldPath: 'fcm', removeAllFromArray: { values: bad.map(stringValue => ({ stringValue })) } }] } }] }).catch(e => console.error(e));
  return done || !again;
}
// Независимые позиции двух очередей. При остановке Worker продолжаем с последней доставки.
async function notifyTick(env) {
  if (!env.FIREBASE_SA && !env.AUTH_EMULATOR) return;
  const checkpoint=(await vdo(env, 'cur', {})).body;
  if(!checkpoint.ok) throw Error('notification cursor');
  const last=checkpoint.at;
  if (!last) { await vdo(env, 'cur', { at: Date.now()+120000 }); return; }
  async function drain(field) {
    const fresh = field === 'at';
    const page = (await vdo(env,'position',{field})).body;
    if (!page.ok) throw Error('notification position');
    let after=page.position;
    for (;;) {
      const rows = await ordersSince(env,field,last-120000,after);
      if (!rows.length) break;
      const own = fresh ? await ownerUid(env) : null;
      for (const o of rows) {
        const uid = fresh ? own : o.uid;
        if (fresh && !uid) return;
        const k = fresh ? 'o:'+o.id : 'c:'+o.id+':'+o.stAt;
        const claim = (await vdo(env,'claim',{k})).body;
        if (!claim.mine && !claim.done) return;
        if (claim.mine) {
          const status = STAT[o.status] || o.status, body = SMSG[o.status] || '';
          const tag = 'order-'+o.num;
          const msg = fresh ? {text:ownerText(o),title:'Новый заказ №'+o.num,
            body:'Откройте панель магазина, чтобы посмотреть заказ.',tag} :
            {text:(SICO[o.status]||'📦')+' Заказ №'+o.num+': '+status+'\n'+body,
             title:'Заказ №'+o.num+': '+status,body,tag};
          if (uid && !(await sendTo(env,uid,msg))) {
            await vdo(env,'unclaim',{k}); return;
          }
        }
        const result = await vdo(env,'delivered',{field,k,position:o.cursor});
        if (!result.body.ok) throw Error('notification checkpoint');
        after = o.cursor;
      }
      if (rows.length < 200) break;
    }
  }
  const results = await Promise.allSettled(['at','stAt'].map(drain));
  for (const result of results) if (result.status === 'rejected') throw result.reason;
}
// Вход покупателя: проверяем подпись токена Firebase по открытым ключам Google
let jwks = null;
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function tokenUid(env, t) {
  try {
    const [h, p, sig] = String(t || '').split('.'), dec = x => JSON.parse(new TextDecoder().decode(unb64(x))), head = dec(h), c = dec(p), now = Date.now() / 1000;
    if (c.aud !== env.PROJECT_ID || c.iss !== 'https://securetoken.google.com/' + env.PROJECT_ID || !(c.exp > now) || !c.sub) return '';
    if (env.AUTH_EMULATOR) return c.sub; // эмулятор токены не подписывает
    if (head.alg !== 'RS256') return '';
    if (!jwks || jwks.exp < Date.now() || !jwks.keys.some(k => k.kid === head.kid)) {
      const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
      jwks = { keys: (await r.json()).keys || [], exp: Date.now() + 3600e3 };
    }
    const jwk = jwks.keys.find(k => k.kid === head.kid);
    if (!jwk) return '';
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64(sig), enc.encode(h + '.' + p)) ? c.sub : '';
  } catch { return ''; }
}
async function notifyApi(env, b) {
  const uid = await tokenUid(env, b.idToken);
  if (!uid) return fail('auth', 401);
  if (b.op === 'off') { const r=await vdo(env, 'unbind', { uid }); if(!r.body.ok)return r; return { body: { ok: true, on: false } }; }
  const on = !!(await vdo(env, 'chat', { uid })).body.chat;
  if (b.op !== 'link') return { body: { ok: true, on } };
  const bot = await tgLink(env);
  if (!bot) return fail('no_messenger');
  return { body: { ok: true, on, link: bot + '?start=' + (await vdo(env, 'link', { uid })).body.t } };
}

export class Verify {
  constructor(state) { this.s = state.storage; }
  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1), b = await req.json(), now = Date.now(), s = this.s;
    const res = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
    const err = (error, status = 400) => res({ ok: false, error, status });
    const get = async k => { const v = await s.get(k); return v && v.exp > now ? v : null; };
    if (!(await s.getAlarm())) await s.setAlarm(now + 3600e3);
    if (op === 'start') {
      const kIp = 'ip:' + b.ip + ':' + Math.floor(now / 3600e3), kPh = 'pd:' + b.ph + ':' + Math.floor(now / 864e5);
      const nIp = ((await get(kIp)) || { n: 0 }).n, nPh = ((await get(kPh)) || { n: 0 }).n;
      if (nIp >= V_PER_IP_HOUR || nPh >= V_PER_PHONE_DAY) return err('too_many', 429);
      const sid = b64u(crypto.getRandomValues(new Uint8Array(18)));
      let code;
      do code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'); while (await get('w:' + code));
      const exp = now + V_TTL * 1000;
      await s.put({ ['s:' + sid]: { ph: b.ph, p: b.p, ok: false, err: '', code, exp }, ['w:' + code]: { sid, exp },
        [kIp]: { n: nIp + 1, exp: now + 3700e3 }, [kPh]: { n: nPh + 1, exp: now + 864e5 + 600e3 } });
      return res({ ok: true, sid, code });
    }
    if (op === 'kget') { const v = await get('k:' + b.k); return res({ ok: true, v: v ? v.v : null }); }
    if (op === 'kput') { await s.put('k:' + b.k, { v: b.v, exp: now + (b.ttl || 86400) * 1000 }); return res({ ok: true }); }
    if (op === 'kdel') { await s.delete('k:' + b.k); return res({ ok: true }); }
    if (op === 'tgstart') {
      const v = await get('s:' + b.sid);
      if (!v || v.ok) return err('code_expired');
      await s.put('t:' + b.uid, { sid: b.sid, exp: v.exp });
      return res({ ok: true });
    }
    if (op === 'confirm') {
      const l = await get(b.key), v = l && await get('s:' + l.sid);
      if (!v) return err('code_expired');
      if (v.ph !== b.ph) { await s.put('s:' + l.sid, { ...v, err: 'other_number' }); return err('other_number'); }
      await s.put('s:' + l.sid, { ...v, ok: true, err: '', chat: b.chat });
      return res({ ok: true });
    }
    if (op === 'status') {
      const v = await get('s:' + b.sid);
      if (!v || v.ph !== b.ph) return err('code_expired');
      return res({ ok: true, verified: v.ok, error: v.err || undefined });
    }
    if (op === 'use') {
      const v = await get('s:' + b.sid);
      if (!v || v.ph !== b.ph || v.p !== b.p) return err('code_expired');
      if (!v.ok) return err('not_verified');
      await s.delete(['s:' + b.sid, 'w:' + v.code]);
      return res({ ok: true, chat: v.chat });
    }
    // ----- уведомления о заказах: u:<uid> — чат покупателя, b:<chat> — его аккаунты, l:<код> — ссылка для подключения
    const YEARS = now + 3650 * 864e5;
    const drop = async (uid, chat) => {
      const l = await s.get('b:' + chat), left = ((l && l.uids) || []).filter(x => x !== uid);
      if (left.length) await s.put('b:' + chat, { uids: left, exp: YEARS }); else await s.delete('b:' + chat);
    };
    const bind = async (uid, chat) => {
      const old = await s.get('u:' + uid);
      if (old && old.chat !== chat) await drop(uid, old.chat);
      const l = await s.get('b:' + chat), uids = [...new Set([...((l && l.uids) || []), uid])];
      await s.put({ ['u:' + uid]: { chat, exp: YEARS }, ['b:' + chat]: { uids, exp: YEARS } });
    };
    if (op === 'bind') { await bind(b.uid, b.chat); return res({ ok: true }); }
    if (op === 'chat') { const v = await get('u:' + b.uid); return res({ ok: true, chat: v ? v.chat : null }); }
    if (op === 'unbind') { // по аккаунту (выключил в магазине) или по чату (/stop, бот заблокирован)
      if (b.uid) { const v = await s.get('u:' + b.uid); if (v) { await drop(b.uid, v.chat); await s.delete('u:' + b.uid); } }
      else { const l = await s.get('b:' + b.chat); await s.delete([...((l && l.uids) || []).map(x => 'u:' + x), 'b:' + b.chat]); }
      return res({ ok: true });
    }
    if (op === 'link') {
      const old = await get('lu:' + b.uid);
      if (old && !old.used && old.exp > now + 300e3) return res({ ok: true, t: old.t });
      const t = 'n_' + b64u(crypto.getRandomValues(new Uint8Array(18))), exp = now + V_TTL * 1000;
      await s.put({ ['l:' + t]: { uid: b.uid, exp }, ['lu:' + b.uid]: { t, exp } });
      return res({ ok: true, t });
    }
    if (op === 'linkuse') { // ссылка одноразовая, но второе нажатие «Старт» в том же чате не ошибка
      const v = await get('l:' + b.t);
      if (!v || (v.chat && v.chat !== b.chat)) return err('code_expired');
      if (!v.chat) {
        await bind(v.uid, b.chat);
        await s.put('l:' + b.t, { ...v, chat: b.chat }); await s.delete('lu:' + v.uid);
      }
      return res({ ok: true, uid: v.uid });
    }
    if (op === 'cur') { const v = await get('n:cur'); if (b.at) await s.put('n:cur', { at: b.at, exp: YEARS }); return res({ ok: true, at: v ? v.at : 0 }); }
    if (op === 'position') return res({ok:true,position:(await get('pos:'+b.field))?.position});
    if (op === 'claim') {
      const old=await get('n:'+b.k);
      if (old) return res({ok:true,mine:false,done:!old.processing});
      await s.put('n:'+b.k,{processing:true,exp:now+90000});
      return res({ok:true,mine:true});
    }
    if (op === 'delivered') {
      await s.put({['n:'+b.k]:{exp:now+864e5},['pos:'+b.field]:{position:b.position,exp:YEARS}});
      return res({ok:true});
    }
    if (op === 'unclaim') { await s.delete('n:' + b.k); return res({ ok: true }); }
    return err('not_found', 404);
  }
  async alarm() { // раз в час удаляем просроченные записи
    const now = Date.now(), old = [];
    for (const [k, v] of await this.s.list()) if (!v || !(v.exp > now)) old.push(k);
    for (let i = 0; i < old.length; i += 128) await this.s.delete(old.slice(i, i + 128));
    await this.s.setAlarm(now + 3600e3);
  }
}
