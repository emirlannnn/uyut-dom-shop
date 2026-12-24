// Цвета — как на сайте, дизайн v7 «Ценник». Красный — только главное действие и скидка,
// чёрно-коричневый INK — выбранное, жёлтый ACC — ценник: на нём стоят цены со скидкой.
// Сайт всегда светлый, поэтому и приложение всегда светлое.
export const ACC = '#FFC72C';
export const RED = '#D93326';
export const INK = '#2A1D18';
export const OK = '#17803F';
export const WARN = '#8F5B00';
// подложка под фото товаров, такая же на сайте (PHBG в index.html)
export const PHBG = '#EADCCB';

const light = {
  dark: false, bg: '#FFFBF1', tile: '#FFF1CC', line: '#EFE1BF', edge: '#9A8672', ink: INK, mute: '#75645A',
  btn: RED, btnInk: '#ffffff', chipOn: INK, chipOnInk: '#ffffff', warnBg: '#FFF1CC', warnInk: INK,
  card: '#ffffff',
};
export type Theme = typeof light;
export const useTheme = (): Theme => light;

// Текст — Golos Text, заголовки и цены — Montserrat Alternates. В обоих есть ң, ө, ү.
export const F = {
  r: 'GolosText_400Regular', m: 'GolosText_500Medium', b: 'GolosText_600SemiBold', disp: 'MontserratAlternates_700Bold',
  // буквы логотипа на заставке и открытый пароль
  logo: 'Manrope_800ExtraBold', mono: 'JetBrainsMono_700Bold',
};
