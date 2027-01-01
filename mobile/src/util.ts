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
// Firebase хранит вход по номеру как служебный адрес. SAFE — домен самого проекта Firebase, OLD — чужой домен, от него уходим
export const SAFE = '@uigo-b6535.firebaseapp.com', OLD = '@phone.uyut.app';
export const mailOf = (ph: string, dom = SAFE) => 'p' + normPh(ph) + dom;
export const mailPh = (e: string) => { const m = /^p(\d+)(@.+)$/.exec(e || ''); return m && (m[2] === SAFE || m[2] === OLD) ? m[1] : ''; };
// Новый пароль: то же правило на сайте и в sms-worker. Старые пароли для входа подходят любые
export const PW_HINT = 'Минимум 8 символов. Первый символ — заглавная буква. Без пробелов по краям.';
export const validPassword = (p: string) => {
  const c = [...String(p ?? '')];
  return c.length >= 8 && p === p.trim() && c[0] !== c[0].toLowerCase() && c[0] === c[0].toUpperCase();
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const daysAgo = (d: number) => Date.now() - d * 864e5;
export function authMsg(e: any) {
  const c: string = (e && e.code) || '';
  const SMS: [string, string][] = [
    ['sms/bad_code', 'Неверный код из SMS'], ['sms/code_expired', 'Время на подтверждение вышло, начните заново'],
    ['sms/no_messenger', 'Подтверждение через мессенджеры не настроено'], ['sms/not_verified', 'Номер ещё не подтверждён'],
    ['sms/too_many_tries', 'Слишком много неверных попыток. Запросите новый код'], ['sms/wait', 'Новый код можно запросить через минуту'],
    ['sms/too_many', 'Слишком много кодов на этот номер. Попробуйте завтра'], ['sms/daily_limit', 'Сегодня коды закончились. Напишите нам в WhatsApp'],
    ['sms/exists', 'Этот номер уже зарегистрирован. Войдите или восстановите пароль'], ['sms/bad_phone', 'Введите номер полностью'],
    ['sms/weak_password', PW_HINT], ['sms/no_account', 'С этим номером никто не регистрировался'],
    ['sms/nikita_4', 'SMS не отправлено: пополните счёт SMSPRO'], ['sms/nikita_5', 'SMS не отправлено: имя отправителя ещё не согласовано'],
    ['sms/nikita', 'SMS не отправлено, попробуйте позже'], ['sms/network', 'Нет связи с сервисом подтверждения. Проверьте интернет'],
    ['sms/', 'Сервис подтверждения не ответил, попробуйте позже'],
  ];
  for (const [k, m] of SMS) if (c.includes(k)) return m;
  if (c.includes('requires-recent-login')) return 'Выйдите и войдите снова, затем повторите';
  if (c.includes('token-expired')) return 'Войдите снова';
  if (c.includes('invalid-email')) return 'Проверьте номер телефона';
  if (c.includes('email-already')) return 'Этот номер уже зарегистрирован. Войдите или восстановите пароль';
  if (c.includes('invalid') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Неверный телефон или пароль';
  if (c.includes('weak-password') || c.includes('password-does-not-meet-requirements')) return PW_HINT;
  if (c.includes('too-many')) return 'Слишком много попыток, подождите';
  if (c.includes('operation-not-allowed')) return 'Вход по паролю не включён в Firebase (Email/Password)';
  if (c.includes('network')) return 'Нет соединения с интернетом';
  return 'Не получилось: ' + (c || String((e && e.message) || e));
}

export const okQty = (q: any) => Number.isInteger(q) && q > 0;
// Заказ из базы мог прислать кто угодно: числа приводим к числам
export const cleanOrd = (o: any) => {
  const n = (x: any) => (typeof x === 'number' && isFinite(x) ? x : 0);
  return {
    ...o, goods: n(o.goods), disc: n(o.disc), ship: n(o.ship), total: n(o.total), date: n(o.date),
    items: (Array.isArray(o.items) ? o.items : []).filter((i: any) => i && typeof i === 'object').map((i: any) => ({ ...i, qty: n(o.at && o.q ? o.q[i.pid] : i.qty), unit: n(o.at && o.u ? o.u[i.pid] : i.unit),
      colors: (Array.isArray(i.colors) ? i.colors : []).filter((c: any) => c && typeof c.n === 'string' && okQty(c.q)).slice(0, 20).map((c: any) => ({ n: c.n.slice(0, 40), q: c.q })) })),
  };
};
// Столько правила базы могут проверить за один заказ
export const MAX_LINES = 14, MAX_QTY = 1000;
export const once = (pr?: { d: string } | null) => !!pr && !/многораз/i.test(pr.d);
export const firstOnly = (pr?: { d: string } | null) => once(pr) && /перв\S*\s+заказ/i.test(pr!.d);
export const sortJ = (o: any) => JSON.stringify(o, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.keys(v).sort().reduce((a: any, x) => { a[x] = v[x]; return a; }, {}) : v));

// Себестоимость по времени: берём последнюю запись не позже until. Ноль начинает период без известной цены
export function costVersion(history?: Record<string, number> | null, until = Infinity) {
  let last = -1;
  for (const t of Object.keys(history || {}).map(Number)) if (t > last && t <= until) last = t;
  return { at: last, value: last < 0 ? 0 : history![last] };
}

// ---- склад при смене статуса заказа. Ошибки с inventory показываем владельцу как есть
export function inventoryError(message: string): never { throw Object.assign(new Error(message), { inventory: true }); }
export function orderQuantities(o: any) {
  const qty = new Map<string, number>();
  const add = (pid: any, n: any) => {
    if (typeof pid !== 'string' || !pid || pid.includes('/') || !okQty(n)) inventoryError('Проверьте состав заказа');
    qty.set(pid, (qty.get(pid) || 0) + n);
  };
  // В новых заказах склад списан по карте q, в старых — по строкам items
  if (o.at && o.q) Object.entries(o.q).forEach(([id, n]) => add(id, n));
  else for (const i of o.items || []) add(i?.pid, i?.qty);
  if (!qty.size) inventoryError('В заказе нет товаров');
  return qty;
}
export function nextStock(p: any, delta: number): number {
  if (!p) inventoryError('Товар удалён. Проверьте состав заказа');
  const stock = p.stock + delta;
  if (!Number.isSafeInteger(p.stock) || !Number.isSafeInteger(stock)) inventoryError('Проверьте остаток товара');
  if (stock < 0) inventoryError('Не хватает на складе: ' + p.name);
  return stock;
}
