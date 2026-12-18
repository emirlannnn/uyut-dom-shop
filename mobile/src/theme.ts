import { useColorScheme } from 'react-native';

export const NAVY = '#1C2B4E';
export const ACC = '#FFC73F';
export const RED = '#e2382f';
export const OK = '#1f9d55';
export const WARN = '#d08a00';

const light = {
  dark: false, bg: '#ffffff', tile: '#f1f3f8', line: '#e6e9f1', ink: '#152039', mute: '#6e7891',
  btn: NAVY, btnInk: '#ffffff', chipOn: NAVY, chipOnInk: '#ffffff', warnBg: '#fff4dc', warnInk: '#7a5200',
};
const dark = {
  dark: true, bg: '#111a30', tile: '#1C2B4E', line: '#2a3a62', ink: '#f2f4fa', mute: '#9aa5c0',
  btn: ACC, btnInk: NAVY, chipOn: ACC, chipOnInk: NAVY, warnBg: '#3a2c08', warnInk: '#ffd27a',
};
export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export const F = {
  r: 'Manrope_400Regular', m: 'Manrope_500Medium', sb: 'Manrope_600SemiBold', b: 'Manrope_700Bold', xb: 'Manrope_800ExtraBold',
};
