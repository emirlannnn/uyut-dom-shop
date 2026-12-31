// Цвета — как на сайте, дизайн v9: белая страница, чёрный текст, серые плитки без скруглений.
// Красный — только главное действие и скидка, чёрный INK — выбранное, жёлтый — акция и открытая вкладка.
// Сайт всегда светлый, поэтому и приложение всегда светлое.
export const ACC = '#FFC72C';
export const RED = '#D93326';
export const INK = '#111111';
// цвета логотипа и заставки: логотип от дизайна страниц не зависит
export const LOGO_INK = '#2A1D18', LOGO_BG = '#FFE7A6';
export const OK = '#17803F';
export const WARN = '#8F5B00';
// подложка под фото товаров, такая же на сайте (PHBG в index.html). Белая с 31.12.2026; старые фото с бежевым фоном
// перекрашивает сайт, когда его открывает владелец (whitenAll)
export const PHBG = '#FFFFFF';

const light = {
  dark: false, bg: '#ffffff', tile: '#F5F5F5', line: '#DFDFDF', edge: '#8A8A8A', rim: '#111111', ink: INK, mute: '#5C5C5C',
  btn: RED, btnInk: '#ffffff', chipOn: INK, chipOnInk: '#ffffff', warnBg: '#F5F5F5', warnInk: INK,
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
