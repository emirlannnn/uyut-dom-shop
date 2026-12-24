// Цвета — как на сайте, дизайн v8: кремовая страница, белые поверхности, много воздуха.
// Красный — только главное действие и скидка, чёрно-коричневый INK — выбранное, жёлтый — небольшие пятна.
// Сайт всегда светлый, поэтому и приложение всегда светлое.
export const ACC = '#FFC72C';
// светлый жёлтый для спокойных плашек
export const SOFT = '#FFE7A6';
export const RED = '#D93326';
export const INK = '#2A1D18';
export const OK = '#17803F';
export const WARN = '#8F5B00';
// подложка под фото товаров, такая же на сайте (PHBG в index.html)
export const PHBG = '#EADCCB';

const light = {
  dark: false, bg: '#FFFBF1', tile: '#FFF4D9', line: '#F0E6D0', edge: '#9A8672', rim: '#CDBBA4', ink: INK, mute: '#75645A',
  btn: RED, btnInk: '#ffffff', chipOn: INK, chipOnInk: '#ffffff', warnBg: '#FFF4D9', warnInk: INK,
  card: '#ffffff',
};
export type Theme = typeof light;
export const useTheme = (): Theme => light;

// Текст — Golos Text, заголовки — Prata. В обоих есть ң, ө, ү.
export const F = {
  r: 'GolosText_400Regular', m: 'GolosText_500Medium', b: 'GolosText_600SemiBold', head: 'Prata_400Regular',
  // буквы логотипа на заставке и открытый пароль
  logo: 'Manrope_800ExtraBold', mono: 'JetBrainsMono_700Bold',
};
