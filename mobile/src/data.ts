import { daysAgo } from './util';

export type Product = {
  id: string; name: string; cat: string; price: number; whole: number; stock: number;
  disc: number; created: number; desc: string; img: string;
};
export type Settings = { name: string; cur: string; th: number; newDays: number; promos: string };
export type OrderItem = { pid: string; name: string; qty: number; unit: number; opt: boolean };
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
const DEMO_REELS: [string, string, string][] = [
  ['lamp', 'Настольная LED-лампа: три режима яркости', 'Настольная LED-лампа'],
  ['pan', 'Сковорода, на которой ничего не пригорает', 'Сковорода с антипригарным покрытием 26 см'],
  ['towel', 'Махровое полотенце 70×140 вблизи', 'Полотенце махровое 70×140'],
  ['vase', 'Керамическая ваза ручной работы', 'Ваза керамическая 25 см'],
];
export const demoReels = (prods: { id: string; name: string }[]): Reel[] => DEMO_REELS.map(([f, title, pn], i) => ({
  id: 'demo-' + f, title, pid: (prods.find(p => p.name === pn) || { id: '' }).id,
  url: 'reels/demo-' + f + '.mp4', poster: 'reels/demo-' + f + '.jpg', created: Date.now() - (i + 1) * 36e5,
}));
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
  { id: 'exp', n: 'Экспресс', d: 'В течение 3 часов', p: 350 },
];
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

// Фото товаров из веб-версии, привязаны по названию (как объект PH в index.html)
export const PH: Record<string, number> = {
  'Сковорода с антипригарным покрытием 26 см': require('../assets/img/pan.jpg'),
  'Набор кухонных ножей, 5 шт': require('../assets/img/knives.jpg'),
  'Кастрюля эмалированная 3 л': require('../assets/img/pot.jpg'),
  'Плед флисовый 150×200': require('../assets/img/blanket.jpg'),
  'Комплект постельного белья, евро': require('../assets/img/linen.jpg'),
  'Полотенце махровое 70×140': require('../assets/img/towel.jpg'),
  'Контейнеры для продуктов, 6 шт': require('../assets/img/containers.jpg'),
  'Корзина плетёная с ручками': require('../assets/img/basket.jpg'),
  'Вакуумные пакеты для одежды, 5 шт': require('../assets/img/vacuum.jpg'),
  'Швабра с отжимом и ведром': require('../assets/img/mop.jpg'),
  'Губки для посуды, 10 шт': require('../assets/img/sponge.jpg'),
  'Средство для стёкол 500 мл': require('../assets/img/glass.jpg'),
  'Ваза керамическая 25 см': require('../assets/img/vase.jpg'),
  'Настенные часы бесшумные': require('../assets/img/clock.jpg'),
  'Настольная LED-лампа': require('../assets/img/lamp.jpg'),
  'Гирлянда тёплый свет 10 м': require('../assets/img/garland.jpg'),
  'Коврик для ванной противоскользящий': require('../assets/img/bathmat.jpg'),
  'Набор для ванной: дозатор и стакан': require('../assets/img/bathset.jpg'),
  'Крем для рук увлажняющий 75 мл': require('../assets/img/cream.jpg'),
  'Шампунь для всех типов волос 400 мл': require('../assets/img/shampoo.jpg'),
  'Гель для душа 500 мл': require('../assets/img/gel.jpg'),
  'Жидкое мыло 300 мл': require('../assets/img/soap.jpg'),
  'Губная помада матовая': require('../assets/img/lipstick.jpg'),
  'Набор кистей для макияжа, 7 шт': require('../assets/img/brushes.jpg'),
};

type Seed = Omit<Product, 'id'>;
const P = (name: string, cat: string, price: number, whole: number, stock: number, disc: number, age: number, desc: string): Seed =>
  ({ name, cat, price, whole, stock, disc, created: daysAgo(age), desc, img: '' });

// Те же демо-товары, что в веб-версии (кнопка «Загрузить демо-товары» в панели владельца)
export const seedProducts = (): Seed[] => [
  P('Сковорода с антипригарным покрытием 26 см', 'kitchen', 1890, 1490, 42, 15, 40, 'Подходит для всех плит, включая индукционные. Съёмная ручка.'),
  P('Набор кухонных ножей, 5 шт', 'kitchen', 2450, 1990, 18, 0, 5, 'Нержавеющая сталь, подставка из бамбука.'),
  P('Кастрюля эмалированная 3 л', 'kitchen', 1350, 1050, 25, 0, 60, 'Эмаль без сколов, крышка из стекла.'),
  P('Плед флисовый 150×200', 'textile', 1590, 1190, 60, 20, 30, 'Мягкий и тёплый, не скатывается после стирки.'),
  P('Комплект постельного белья, евро', 'textile', 3290, 2690, 14, 0, 3, 'Сатин, 100% хлопок. Наволочки 50×70.'),
  P('Полотенце махровое 70×140', 'textile', 590, 420, 120, 0, 80, 'Плотность 450 г/м², хорошо впитывает.'),
  P('Контейнеры для продуктов, 6 шт', 'storage', 990, 720, 75, 10, 8, 'Пищевой пластик, герметичные крышки.'),
  P('Корзина плетёная с ручками', 'storage', 1190, 890, 22, 0, 2, 'Для белья, игрушек и пледов.'),
  P('Вакуумные пакеты для одежды, 5 шт', 'storage', 690, 490, 90, 25, 50, 'Экономят до 75% места в шкафу.'),
  P('Швабра с отжимом и ведром', 'clean', 2190, 1790, 16, 0, 6, 'Микрофибра, отжим ногой, ведро 10 л.'),
  P('Губки для посуды, 10 шт', 'clean', 190, 120, 300, 0, 90, 'Двухсторонние, абразивный слой.'),
  P('Средство для стёкол 500 мл', 'clean', 240, 170, 140, 15, 70, 'Без разводов, приятный запах.'),
  P('Ваза керамическая 25 см', 'decor', 1490, 1150, 12, 0, 1, 'Матовая глазурь, ручная работа.'),
  P('Настенные часы бесшумные', 'decor', 1290, 990, 8, 30, 45, 'Диаметр 30 см, плавный ход.'),
  P('Настольная LED-лампа', 'light', 1790, 1390, 20, 0, 4, 'Три режима яркости, USB-зарядка.'),
  P('Гирлянда тёплый свет 10 м', 'light', 690, 450, 5, 20, 20, '100 светодиодов, 8 режимов.'),
  P('Коврик для ванной противоскользящий', 'bath', 790, 560, 34, 0, 12, 'Быстро сохнет, можно стирать.'),
  P('Набор для ванной: дозатор и стакан', 'bath', 990, 740, 0, 0, 35, 'Керамика, 3 предмета.'),
  P('Крем для рук увлажняющий 75 мл', 'beauty', 350, 250, 80, 0, 3, 'С маслом ши и витамином E, быстро впитывается.'),
  P('Шампунь для всех типов волос 400 мл', 'beauty', 490, 360, 60, 15, 10, 'Мягкое очищение без сульфатов.'),
  P('Гель для душа 500 мл', 'beauty', 420, 300, 70, 0, 25, 'Свежий аромат, подходит для ежедневного использования.'),
  P('Жидкое мыло 300 мл', 'beauty', 220, 150, 120, 10, 40, 'С дозатором, нейтральный pH.'),
  P('Губная помада матовая', 'beauty', 690, 490, 30, 0, 2, 'Стойкая, не сушит губы.'),
  P('Набор кистей для макияжа, 7 шт', 'beauty', 1290, 950, 15, 20, 18, 'Мягкий ворс, чехол в комплекте.'),
];
