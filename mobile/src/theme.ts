// Цвета — как на сайте, дизайн v5 «яркий»: красный #E53E2F и жёлтый #FFC72C, тёплый светлый фон.
// Сайт всегда светлый (тёмной темы в v5 нет), поэтому и приложение всегда светлое.
// NAVY — исторически «основной цвет бренда» (на сайте переменная --navy), теперь он красный.
export const NAVY = '#E53E2F';
export const ACC = '#FFC72C';
export const RED = '#E53E2F';
export const INK = '#2A1D18';
export const OK = '#1f9d55';
export const WARN = '#d08a00';
// тёплая тень, как box-shadow на сайте (rgba(160,90,0,…))
export const SHADOW = { shadowColor: '#A05A00', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 };

const light = {
  dark: false, bg: '#FFFBF1', tile: '#FFF1CC', line: '#F6E6BE', ink: INK, mute: '#8C7A6B',
  btn: RED, btnInk: '#ffffff', chipOn: RED, chipOnInk: '#ffffff', warnBg: '#FFF1CC', warnInk: '#7a5200',
  card: '#ffffff', ph: '#FFF6DD', sbox: '#f1f3f8',
};
export type Theme = typeof light;
export const useTheme = (): Theme => light;

export const F = {
  r: 'Manrope_400Regular', m: 'Manrope_500Medium', sb: 'Manrope_600SemiBold', b: 'Manrope_700Bold', xb: 'Manrope_800ExtraBold',
  // кнопка «Показать пароль» и открытый пароль
  eye: 'Unbounded_700Bold', mono: 'JetBrainsMono_700Bold',
};
