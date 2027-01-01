// Цвета — как на сайте (витрина 01.01.2027): белая шапка, жёлтая карусель новинок, цветные плитки разделов.
// Жёлтая кнопка — главное действие, красный — скидка, INK — текст и выбранное.
// Сайт всегда светлый, поэтому и приложение всегда светлое.
export const ACC = '#FFC72C';
export const RED = '#BA321F';
export const INK = '#221F18';
// цвета логотипа и заставки: логотип от дизайна страниц не зависит
export const SPLASH_BG = '#0D0805'; // фон видео заставки
export const BTN = '#FFCE3C';
export const OK = '#126C43';
export const WARN = '#8F5B00';
// подложка под фото товаров, такая же на сайте (PHBG в index.html). Белая с 31.12.2026; старые фото с бежевым фоном
// перекрашивает сайт, когда его открывает владелец (whitenAll)
export const PHBG = '#FFFFFF';

const light = {
  dark: false, bg: '#ffffff', tile: '#F5F4F0', line: '#E8E6E0', edge: '#8A877E', rim: INK, ink: INK, mute: '#68645A',
  btn: BTN, btnInk: INK, chipOn: INK, chipOnInk: '#ffffff', warnBg: '#F5F4F0', warnInk: INK,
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
// переход цвета у баннера скидки
export const HOT = ['#CF2F18', '#E4491C', '#FF8A2A'];
// фон плиток разделов, как на сайте
const TINT: Record<string, string> = { clean: '#E2F2F4', bath: '#E2F2F4', beauty: '#FAE7E3', decor: '#FAE7E3', textile: '#ECEDF9', storage: '#E9F1DD', kitchen: '#FFF0CB', light: '#FFF0CB' };
export const tint = (cat: string) => TINT[cat] || '#F5F3EF';
// поле страницы слева и справа
export const GUT = 16;
