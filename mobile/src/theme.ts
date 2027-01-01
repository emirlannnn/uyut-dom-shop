// Цвета — как на сайте (v13, 01.01.2027, макет «Солнечный»): жёлтая шапка, под ней белый лист, цветные слайды новинок, солнечные плитки разделов.
// Жёлтая кнопка — главное действие, красный — скидка, INK — текст и выбранное.
// Сайт всегда светлый, поэтому и приложение всегда светлое.
export const ACC = '#FFC72C';
export const RED = '#CF2F1E';
export const INK = '#22150D';
// цвета логотипа и заставки: логотип от дизайна страниц не зависит
export const SPLASH_BG = '#0D0805'; // фон видео заставки
export const BTN = '#FFD02E';
export const OK = '#126C43';
export const WARN = '#8F5B00';
// подложка под фото товаров, такая же на сайте (PHBG в index.html). Белая с 31.12.2026; старые фото с бежевым фоном
// перекрашивает сайт, когда его открывает владелец (whitenAll)
export const PHBG = '#FFFFFF';

const light = {
  dark: false, bg: '#ffffff', tile: '#F4F5F7', line: '#E6E2DE', edge: '#8F857D', rim: INK, ink: INK, mute: '#665A52',
  btn: BTN, btnInk: INK, chipOn: INK, chipOnInk: '#ffffff', warnBg: '#F4F5F7', warnInk: INK,
  card: '#ffffff',
};
export type Theme = typeof light;
export const useTheme = (): Theme => light;

// Весь текст — Golos Text, в нём есть ң, ө, ү.
export const F = {
  r: 'GolosText_400Regular', m: 'GolosText_500Medium', b: 'GolosText_600SemiBold', head: 'GolosText_700Bold', max: 'GolosText_800ExtraBold',
  // открытый пароль
  mono: 'JetBrainsMono_700Bold',
};
// переходы цвета: шапка, скидка и первый слайд, второй и третий слайды, плитки разделов
export const HEAD = ['#FFCC3C', ACC]; // шапка, как на сайте. Сверху и под строкой состояния один цвет, чтобы не было стыка
export const HOT = ['#CF2F18', '#E4491C', '#FF8A2A'];
export const TEAL = ['#14665A', '#22836F'];
export const GOLD = ['#FFC72C', '#FFA63D'];
export const SUN = ['#FFF6DA', '#FFE9A8'];
// поле страницы слева и справа
export const GUT = 16;
