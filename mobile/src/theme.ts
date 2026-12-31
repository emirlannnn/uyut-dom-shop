// Цвета — как на сайте, дизайн v11 «Солнечный»: жёлтая шапка, белый лист, яркие баннеры, скругления.
// Жёлтая кнопка — главное действие, красный — скидка, INK — текст и выбранное.
// Сайт всегда светлый, поэтому и приложение всегда светлое.
export const ACC = '#FFC72C';
export const RED = '#D93326';
export const INK = '#22150D';
// цвета логотипа и заставки: логотип от дизайна страниц не зависит
export const SPLASH_BG = '#0D0805'; // фон видео заставки
export const BTN = '#FFD02E';
export const OK = '#17803F';
export const WARN = '#8F5B00';
// подложка под фото товаров, такая же на сайте (PHBG в index.html). Белая с 31.12.2026; старые фото с бежевым фоном
// перекрашивает сайт, когда его открывает владелец (whitenAll)
export const PHBG = '#FFFFFF';

const light = {
  dark: false, bg: '#ffffff', tile: '#F5F4F2', line: '#E8E3DD', edge: '#8F857D', rim: INK, ink: INK, mute: '#665A52',
  btn: BTN, btnInk: INK, chipOn: INK, chipOnInk: '#ffffff', warnBg: '#F5F4F2', warnInk: INK,
  card: '#ffffff',
};
export type Theme = typeof light;
export const useTheme = (): Theme => light;

// Весь текст — Golos Text, в нём есть ң, ө, ү.
export const F = {
  r: 'GolosText_400Regular', m: 'GolosText_500Medium', b: 'GolosText_600SemiBold', head: 'GolosText_700Bold',
  // открытый пароль
  mono: 'JetBrainsMono_700Bold',
};
// переходы цвета: светлая плитка раздела, баннеры, подборки
export const SUN = ['#FFF6DA', '#FFE9A8'], HOT = ['#CF2F18', '#E4491C', '#FF8A2A'], TEAL = ['#14665A', '#1D8371'], GOLD = ['#FFC72C', '#FFA63D'];
export const COLL_BG = [['#FFC72C', '#FF9345'], ['#FFB199', '#FFD98A'], ['#A9DDBE', '#F4E58C']];
