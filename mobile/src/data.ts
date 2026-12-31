
export type Product = {
  id: string; name: string; cat: string; price: number; whole: number; stock: number;
  disc: number; created: number; desc: string; img: string;
  colors?: string[]; // названия цветов; нет списка — товар без выбора цвета
  imgColor?: string; // цвет на главном фото
  pics?: number; picsAt?: number; // сколько ещё фото лежит в meta/photos_<товар> и их версия
};
// Главное фото лежит в самом товаре, остальные — отдельно, как на сайте: каталог грузит все товары сразу.
// c — цвет на фото, '' если не указан. Один документ Firestore — до 1 МБ.
export type Pic = { img: string; c: string };
export const MAX_PICS = 10, MAX_PICB = 950e3;
export const okPics = (a: any): Pic[] => (Array.isArray(a) ? a : []).filter(x => x && typeof x.img === 'string' && x.img).map(x => ({ img: x.img, c: typeof x.c === 'string' ? x.c : '' }));
// smsApi — адрес сервиса SMS-кодов (sms-worker); пусто — регистрация без SMS
export type Settings = { name: string; cur: string; th: number; newDays: number; promos: string; wa?: string; smsApi?: string;
  // Блок «Доставка и оплата»: terms — тексты (нет ключа — стандартный), shipP — цены доставки по названию способа
  terms?: Partial<Record<TermKey, string>>; shipP?: Record<string, number> };
export type OrderItem = { pid: string; name: string; qty: number; unit: number; opt: boolean; colors?: { n: string; q: number }[] };
// Цвета, как на сайте. Остаток, оптовая цена и строка заказа общие на товар: правила базы проверяют заказ по товарам.
export const COLORS: [string, string][] = [['Белый', '#ffffff'], ['Чёрный', '#1b1b1b'], ['Серый', '#9a9a9a'], ['Бежевый', '#e3cfae'], ['Коричневый', '#7a4a2b'], ['Красный', '#d92d20'], ['Бордовый', '#7d1328'], ['Розовый', '#f59bb8'], ['Оранжевый', '#f5821f'], ['Жёлтый', '#fdd017'], ['Зелёный', '#2f9e44'], ['Голубой', '#7cc4f0'], ['Синий', '#2257c4'], ['Фиолетовый', '#7b3fb5'], ['Золотой', '#c9a227'], ['Серебристый', '#c6cbd1']];
export const MAX_COL = 20;
export const colorsOf = (p?: { colors?: string[] } | null): string[] => (p && Array.isArray(p.colors) ? p.colors.filter(c => c && typeof c === 'string') : []);
// Ключ в корзине: «товар» или «товар|цвет»
export const pidOf = (k: string) => k.split('|')[0];
export const colOf = (k: string) => k.slice(pidOf(k).length + 1);
export const keyOf = (pid: string, c?: string) => (c ? pid + '|' + c : pid);
export const cardKey = (p: Product) => { const c = colorsOf(p); return keyOf(p.id, c.length === 1 ? c[0] : ''); };
export const colTx = (i: OrderItem) => (i.colors?.length ? 'Цвет: ' + (i.colors.length === 1 ? i.colors[0].n : i.colors.map(c => `${c.n} ${c.q} шт`).join(', ')) : '');
export type Order = {
  id: string; num: string; uid: string; phone: string; name: string; contact: string; addr: string;
  items: OrderItem[]; goods: number; ship: number; shipName: string; promo: string; disc: number;
  payName: string; total: number; status: Status; date: number; comment?: string;
};
export type Status = 'new' | 'work' | 'ship' | 'done' | 'cancel';
export type Addr = { id: string; name: string; text: string; city?: string; district?: string; street?: string; house?: string; apt?: string; note?: string };
// Отзыв: id документа = товар_uid, оставить можно после доставленного заказа (oid)
export type Review = { id: string; pid: string; uid: string; name: string; stars: number; text: string; date: number; oid: string };

// Районы и улицы Бишкека — те же, что на сайте
export const DISTR = ['Ленинский', 'Октябрьский', 'Первомайский', 'Свердловский'];
export const STREETS: string[] = ['пр. Чуй','пр. Манаса','пр. Жибек Жолу','пр. Чынгыза Айтматова','пр. Дэн Сяопина','пр. Юнусалиева','бул. Эркиндик','бул. Молодой Гвардии','Южная магистраль','ул. Абая','ул. Абдрахманова','ул. Абдымомунова','ул. Айни','ул. Ахунбаева','ул. Алма-Атинская','ул. Анкара','ул. Ауэзова','ул. Байтик Баатыра','ул. Бакаева','ул. Баялинова','ул. Бейшеналиевой','ул. Белинская','ул. Боконбаева','ул. Валиханова','ул. Ватутина','ул. Гагарина','ул. Гоголя','ул. Горького','ул. Гражданская','ул. Жукеева-Пудовкина','ул. Жумабека','ул. Ибраимова','ул. Интергельпо','ул. Исанова','ул. Калыка Акиева','ул. Карасаева','ул. Киевская','ул. Кулатова','ул. Кулиева','ул. Курманжан Датка','ул. Ленинградская','ул. Лермонтова','ул. Логвиненко','ул. Льва Толстого','ул. Малдыбаева','ул. Масалиева','ул. Матыева','ул. Медерова','ул. Мичурина','ул. Московская','ул. Огонбаева','ул. Орозбекова','ул. Осмонкула','ул. Панфилова','ул. Профсоюзная','ул. Пушкина','ул. Раззакова','ул. Садырбаева','ул. Скрябина','ул. Суеркулова','ул. Суюмбаева','ул. Табышалиева','ул. Тимирязева','ул. Тоголок Молдо','ул. Токомбаева','ул. Токтогула','ул. Токтоналиева','ул. Турусбекова','ул. Тыныстанова','ул. Уметалиева','ул. Усенбаева','ул. Фрунзе','ул. Чокморова','ул. Шабдан Баатыра','ул. Шевченко','ул. Шопокова','ул. Элебаева','мкр. Асанбай','мкр. Аламедин-1','мкр. Восток-5','мкр. Джал','мкр. Джал-23','мкр. Джал-29','мкр. Джал-30','мкр. Верхний Джал','мкр. Средний Джал','мкр. Нижний Джал','мкр. Кок-Жар','мкр. Магистраль','мкр. Тунгуч','мкр. Улан','мкр. Улан-2','мкр. Учкун','мкр. Юг-2','мкр. Пишпек','мкр. 3','мкр. 4','мкр. 5','мкр. 6','мкр. 7','мкр. 8','мкр. 9','мкр. 10','мкр. 11','мкр. 12','ж/м Ак-Орго','ж/м Ак-Ордо','ж/м Ала-Тоо','ж/м Арча-Бешик','ж/м Бакай-Ата','ж/м Дордой','ж/м Калыс-Ордо','ж/м Кара-Жыгач','ж/м Келечек','ж/м Колмо','ж/м Кызыл-Аскер','ж/м Рухий Мурас'];
const stBase = (x: string) => x.toLowerCase().replace(/^(ул|пр|мкр|бул|ж\/м)\.?\s*/, '');
export function stFind(q: string) {
  q = stBase(q.trim()); if (!q) return [];
  const sc = (x: string) => { const b = stBase(x); return b.startsWith(q) ? 0 : b.split(/[\s-]+/).some(w => w.startsWith(q)) ? 1 : b.includes(q) ? 2 : 9; };
  return STREETS.map(x => [sc(x), x] as const).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 8).map(a => a[1]);
}
export type Reel = {
  id: string; title: string; pid: string; created: number; poster?: string; dur?: number;
  url?: string; path?: string; parts?: number; type?: string; size?: number;
};
export type Supplier = { id: string; name: string; person: string; phone: string; addr: string; note: string; pids: string[]; created: number };

// Сайт, откуда берутся демо-видео и обложки рилсов с относительными путями (reels/demo-*.mp4)
export const SITE = 'https://emirlannnn.github.io/uyut-dom-shop/';
export const abs = (u?: string) => (!u ? '' : /^(https?:|data:|file:)/.test(u) ? u : SITE + u.replace(/^\.?\//, ''));
export const initials = (n: string) => String(n || '?').replace(/[«»"]/g, '').replace(/^(ОсОО|ООО|ОАО|ЗАО|ИП)\s+/i, '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
export const plural = (n: number, a: string, b: string, c: string) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };

export const CATS = [
  { id: 'kitchen', n: 'Кухня' }, { id: 'textile', n: 'Текстиль' }, { id: 'storage', n: 'Хранение' },
  { id: 'clean', n: 'Уборка' }, { id: 'decor', n: 'Декор' }, { id: 'light', n: 'Освещение' },
  { id: 'bath', n: 'Ванная' }, { id: 'beauty', n: 'Косметика' },
];
export const catOf = (id: string) => CATS.find(c => c.id === id) || CATS[0];

export const SHIP = [
  { id: 'pick', n: 'Самовывоз', d: 'Сегодня, из магазина', p: 0 },
  { id: 'std', n: 'Обычная доставка', d: '1–2 дня', p: 150 },
  { id: 'exp', n: 'Экспресс', d: 'за 3 часа', p: 350 },
];
export const TERMS = {
  dT: 'Доставка по Бишкеку', dD: '1–2 дня', eD: 'за 3 часа', pT: 'Самовывоз бесплатно', pX: 'Можно забрать сегодня',
  oT: 'Оплата при получении', oX: 'Наличными, картой или переводом', wX: 'Цена снижается сама, цвета можно смешивать',
};
export type TermKey = keyof typeof TERMS;
export const termOf = (s: Settings, k: TermKey) => String(s.terms?.[k] || '').trim() || TERMS[k];
// Способ получения с ценой и сроком из настроек. Цену правила базы сверяют с meta/prices.ship, названия менять нельзя.
export const shipOf = (s: Settings, id: string) => {
  const x = SHIP.find(y => y.id === id) || SHIP[1], n = s.shipP?.[x.n];
  const d = x.id === 'pick' ? termOf(s, 'pX') : x.id === 'std' ? termOf(s, 'dD') : termOf(s, 'eD').replace(/^./, c => c.toUpperCase());
  return { ...x, p: x.id !== 'pick' && Number.isInteger(n) && n! >= 0 ? n! : x.p, d };
};
export const shipBook = (s: Settings) => Object.fromEntries(SHIP.map(x => [x.n, shipOf(s, x.id).p]));
export const PAY = [
  { id: 'cash', n: 'Наличными при получении' },
  { id: 'card', n: 'Картой курьеру' },
  { id: 'transfer', n: 'Переводом на карту' },
];
export const STAT: Record<Status, string> = { new: 'Новый', work: 'Собирается', ship: 'В пути', done: 'Доставлен', cancel: 'Отменён' };
export const SMSG: Record<Status, string> = {
  work: 'Мы собираем ваш заказ', ship: 'Заказ передан в доставку', done: 'Заказ доставлен. Спасибо за покупку!',
  cancel: 'Заказ отменён', new: 'Заказ принят',
};

export const DEFAULT_SETTINGS: Settings = {
  name: 'UiGo', cur: 'сом', th: 10, newDays: 14,
  promos: 'ДОМ10 10 Скидка 10% на первый заказ\nОПТ5 5 Дополнительно 5% для оптовиков',
};

// Названия демо-товаров первой версии: если они остались в базе (без своего фото), их удаляет вход владельца
export const DEMO_NAMES = new Set<string>(['Сковорода с антипригарным покрытием 26 см', 'Набор кухонных ножей, 5 шт', 'Кастрюля эмалированная 3 л', 'Плед флисовый 150×200', 'Комплект постельного белья, евро', 'Полотенце махровое 70×140', 'Контейнеры для продуктов, 6 шт', 'Корзина плетёная с ручками', 'Вакуумные пакеты для одежды, 5 шт', 'Швабра с отжимом и ведром', 'Губки для посуды, 10 шт', 'Средство для стёкол 500 мл', 'Ваза керамическая 25 см', 'Настенные часы бесшумные', 'Настольная LED-лампа', 'Гирлянда тёплый свет 10 м', 'Коврик для ванной противоскользящий', 'Набор для ванной: дозатор и стакан', 'Крем для рук увлажняющий 75 мл', 'Шампунь для всех типов волос 400 мл', 'Гель для душа 500 мл', 'Жидкое мыло 300 мл', 'Губная помада матовая', 'Набор кистей для макияжа, 7 шт']);
export const isDemo = (p: { name: string; img?: string }) => DEMO_NAMES.has(p.name) && !p.img;

// WhatsApp поддержки (номер меняется в Панели → Настройки)
export const WA_DEF = '+996509522100';
