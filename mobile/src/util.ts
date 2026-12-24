import * as Crypto from 'expo-crypto';

export const digits = (s: unknown) => String(s ?? '').replace(/\D/g, '');
export const normPh = (ph: string) => {
  let d = digits(ph);
  if (d.length === 10 && d[0] === '0') d = '996' + d.slice(1);
  else if (d.length === 9) d = '996' + d;
  return d;
};
export const fmtPh = (p: string) => {
  const d = String(p || '');
  return /^996\d{9}$/.test(d) ? `+996 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}` : d;
};
export const FAKE = '@phone.uyut.app';
export const mailOf = (ph: string) => 'p' + normPh(ph) + FAKE;
export const sha = (s: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const daysAgo = (d: number) => Date.now() - d * 864e5;
export const mask = (e: string) => {
  const [a, b] = e.split('@');
  return a.slice(0, 2) + '***@' + b;
};
export function authMsg(e: any) {
  const c: string = (e && e.code) || '';
  const SMS: [string, string][] = [
    ['invalid-verification-code', 'Неверный код из SMS'], ['code-expired', 'Код устарел, отправьте новый'],
    ['invalid-phone-number', 'Проверьте номер телефона'], ['quota-exceeded', 'Слишком много SMS, попробуйте позже'],
    ['billing-not-enabled', 'SMS не подключены: в Firebase нужен тариф Blaze'],
    ['captcha-check-failed', 'Проверка «я не робот» не пройдена, попробуйте ещё раз'],
    ['invalid-app-credential', 'Проверка «я не робот» не пройдена, попробуйте ещё раз'],
    ['credential-already-in-use', 'Этот номер уже привязан к другому аккаунту'], ['provider-already-linked', 'Номер уже подтверждён'],
    ['requires-recent-login', 'Выйдите и войдите снова, затем повторите'],
    ['missing-verification-id', 'Сначала получите код по SMS'],
  ];
  for (const [k, m] of SMS) if (c.includes(k)) return m;
  if (c.includes('email-already')) return 'Этот телефон уже зарегистрирован';
  if (c.includes('invalid') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Неверный телефон или пароль';
  if (c.includes('weak-password')) return 'Пароль — минимум 6 символов';
  if (c.includes('too-many')) return 'Слишком много попыток, подождите';
  if (c.includes('operation-not-allowed')) return 'Вход по SMS не включён в Firebase';
  if (c.includes('network')) return 'Нет соединения с интернетом';
  return 'Не получилось: ' + (c || String((e && e.message) || e));
}

export const okQty = (q: any) => Number.isInteger(q) && q > 0;
// Заказ из базы мог прислать кто угодно: числа приводим к числам
export const cleanOrd = (o: any) => {
  const n = (x: any) => (typeof x === 'number' && isFinite(x) ? x : 0);
  return {
    ...o, goods: n(o.goods), disc: n(o.disc), ship: n(o.ship), total: n(o.total), date: n(o.date),
    items: (Array.isArray(o.items) ? o.items : []).filter((i: any) => i && typeof i === 'object').map((i: any) => ({ ...i, qty: n(o.at && o.q ? o.q[i.pid] : i.qty), unit: n(o.at && o.u ? o.u[i.pid] : i.unit) })),
  };
};
// Столько правила базы могут проверить за один заказ
export const MAX_LINES = 15, MAX_QTY = 1000;
export const once = (pr?: { d: string } | null) => !!pr && !/многораз/i.test(pr.d);
export const firstOnly = (pr?: { d: string } | null) => once(pr) && /перв\S*\s+заказ/i.test(pr!.d);
export const sortJ = (o: any) => JSON.stringify(o, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.keys(v).sort().reduce((a: any, x) => { a[x] = v[x]; return a; }, {}) : v));
