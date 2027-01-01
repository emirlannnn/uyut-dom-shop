import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ACC, F, HEAD, INK, OK, PHBG, RED, GUT, SUN, useTheme } from '../theme';
import { type Product } from '../data';
import { usePics, useShop } from '../store';
import { PW_HINT, validPassword } from '../util';

// ---- иконки (те же контуры, что в веб-версии)
const I: Record<string, string> = {
  back: '<path d="M15 5l-7 7 7 7"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  filter: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  cart: '<path d="M3 4h2l2.4 11h10.8L21 8H7"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  pin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  sort: '<path d="M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h5M3 9h18"/>', chev: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>', redo: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  // полка с вещами: кнопка «Каталог»
  shelf: '<rect x="5" y="4" width="6" height="7"/><path d="M3 11h18M3 20h18M15 11V6h4v5M6 20v-4h5v4M14.500 20a2.500 3 0 0 1 5 0"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  play: '<path d="M8 5v14l11-7z"/>', vol: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>', film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  phone: '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  chat: '<path d="M4 20l1.5-4A8 8 0 1 1 9 19.5z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
};
export const WA_GREEN = '#25D366';
const WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
// hl — заливка первой фигуры: так отмечена открытая вкладка внизу
export function Icon({ n, size = 22, color, fill = 'none', sw = 1.6, hl }: { n: string; size?: number; color?: string; fill?: string; sw?: number; hl?: string }) {
  const t = useTheme();
  const c = color || t.ink;
  // настоящий логотип WhatsApp (форма из Simple Icons), зелёный, если цвет не задан явно
  const xml = n === 'wa'
    ? `<svg viewBox="0 0 24 24"><path fill="${color || WA_GREEN}" d="${WA_PATH}"/></svg>`
    : n === 'tg' ? `<svg viewBox="0 0 24 24"><path fill="${color || '#2AABEE'}" d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm5.56 8.16-1.97 9.28c-.15.66-.54.82-1.09.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.61.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.14-.95l11.57-4.46c.54-.2 1.01.13.84.95z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="${fill}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${hl ? I[n].replace(n === 'grid' ? /<(rect)/g : /^<(\w+)/, `<$1 fill="${hl}"`) : I[n]}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

// ---- рисунки категорий: на главной и вместо фото, если его нет
const G: Record<string, string> = {
  kitchen: '<path fill="#FFD55E" d="M12 20.500a12 7.500 0 0 1 24 0z"/><path d="M9.500 20.500h29M12 20.500V33a5 5 0 0 0 5 5h14a5 5 0 0 0 5-5V20.500M12 26.500H7.500M36 26.500h4.500"/><circle cx="24" cy="10.500" r="2"/>',
  textile: '<rect x="10" y="29" width="28" height="9" rx="4.500"/><rect fill="#FFD55E" x="10" y="20" width="28" height="9" rx="4.500"/><rect x="12" y="11" width="24" height="9" rx="4.500"/><path d="M30 20v9M34 20v9M10.500 33.500H33M12.500 15.500H31"/>',
  storage: '<path d="M15 20a9 10.500 0 0 1 18 0"/><path d="M12 25l2.400 11.500A3 3 0 0 0 17.300 39h13.400a3 3 0 0 0 2.900-2.500L36 25M20 25l1 14M28 25l-1 14M13.300 32h21.400"/><rect fill="#FFD55E" x="9" y="20" width="30" height="5" rx="2.500"/>',
  clean: '<path d="M18 21h8l4 6v10a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V27z"/><path fill="#FFD55E" d="M14 29h16v7H14z"/><path d="M19 21v-5h6v5M16 9h11l4 3.500V16H16zM28.500 16l2 4.500M36 9.500l2.500-1M36.500 13h2.700M36 16.500l2.500 1"/>',
  decor: '<path fill="#FFD55E" d="M19.500 25h9c-.4 3 5 5 5 9 0 3.500-2.700 6-5.500 6h-8c-2.800 0-5.500-2.500-5.500-6 0-4 5.400-6 5-9z"/><path d="M24 25V9M24 19c-4 0-7-2-7.500-6 4 0 7 2 7.500 6zM24 15.500c.3-4 3-6 7-6.500 0 4-3 6.500-7 6.500z"/>',
  light: '<path d="M24 6v9M20 28a4 4 0 0 0 8 0M24 36v3.500M15.500 34.500l-2 3M32.500 34.500l2 3"/><path fill="#FFD55E" d="M11 28a13 13 0 0 1 26 0z"/>',
  beauty: '<path fill="#FFD55E" d="M12.500 24v-8.500l6-4.500v13z"/><path d="M10.500 24h10v15h-10zM10.500 28.500h10M27 29.500h10.500V36a3 3 0 0 1-3 3H30a3 3 0 0 1-3-3z"/><rect x="25.500" y="24" width="13.500" height="5.500" rx="2"/>',
  bath: '<path d="M12.500 25V13a4.500 4.500 0 0 1 9 0M18.500 13h6M16 37l-1.500 3M32 37l1.500 3"/><path fill="#FFD55E" d="M8.500 25h31v3a9.500 9.500 0 0 1-9.500 9.500H18A9.500 9.500 0 0 1 8.500 28z"/><circle cx="31" cy="18.500" r="2.500"/><circle cx="36" cy="13.500" r="1.500"/>'};
export function Glyph({ cat, size }: { cat: string; size: number }) {
  return <SvgXml xml={`<svg viewBox="0 0 48 48" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${G[cat] || G.decor}</svg>`} width={size} height={size} />;
}

// Плавный переход цвета на весь родительский блок. angle: 'v' сверху вниз, 'd' наискосок
export function Grad({ c, angle = 'd' }: { c: string[]; angle?: 'v' | 'd' }) {
  const id = 'g' + useId().replace(/\W/g, '');
  const xml = `<svg viewBox="0 0 10 10" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="${angle === 'v' ? 0 : 1}" y2="${angle === 'v' ? 1 : 0.6}">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient></defs><path d="M0 0h10v10H0z" fill="url(#${id})"/></svg>`;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}><SvgXml xml={xml} width="100%" height="100%" /></View>;
}
// Жёлтые уголки под шапкой: из-за них белый лист под ней выглядит скруглённым
export function Corners() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '100%', marginTop: -1, flexDirection: 'row', justifyContent: 'space-between' }}>
      <SvgXml xml={`<svg viewBox="0 0 24 24"><path d="M0 0h24A24 24 0 0 0 0 24z" fill="${ACC}"/></svg>`} width={24} height={24} />
      <SvgXml xml={`<svg viewBox="0 0 24 24"><path d="M24 0H0a24 24 0 0 1 24 24z" fill="${ACC}"/></svg>`} width={24} height={24} />
    </View>
  );
}
// Фото разделов, по несколько предметов на каждом, такие же на сайте (папка cat/)
const CAT_PIC: Record<string, any> = {
  kitchen: require('../../assets/cat/kitchen.webp'), textile: require('../../assets/cat/textile.webp'), storage: require('../../assets/cat/storage.webp'), clean: require('../../assets/cat/clean.webp'),
  decor: require('../../assets/cat/decor.webp'), light: require('../../assets/cat/light.webp'), bath: require('../../assets/cat/bath.webp'), beauty: require('../../assets/cat/beauty.webp'), sale: require('../../assets/cat/sale.webp'),
};
// size — ширина, картинки шириной 330 и высотой 240
const RATIO = 240 / 330;
export function CatPic({ id, size }: { id: string; size: number }) {
  return CAT_PIC[id] ? <Image source={CAT_PIC[id]} style={{ width: size, height: size * RATIO }} resizeMode="contain" accessible={false} /> : <Glyph cat={id} size={size * RATIO} />;
}

export const imgSource = (p: Product) => (p.img ? { uri: p.img } : null);
// Фото целиком, без обрезки, на подложке PHBG. Белый фон обычных фото сливается с ней (multiply);
// у фото с пометкой cut=1 фон уже убран, подложка в них такая же.
// cover — заполнить всё место, для крупных скидок
export function Photo({ uri, style, cover }: { uri: string; style?: StyleProp<ViewStyle>; cover?: boolean }) {
  return (
    <View style={[{ width: '100%', height: '100%', backgroundColor: PHBG, isolation: 'isolate' }, style]}>
      <Image source={{ uri }} style={[{ width: '100%', height: '100%' }, !uri.slice(0, 40).includes('cut=1') && { mixBlendMode: 'multiply' }]} resizeMode={cover ? 'cover' : 'contain'} />
    </View>
  );
}
// серый оттенок поверх фото: белый фон снимка сливается с плиткой
export const Shade = () => <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(40,60,100,.05)' }]} />;
// color — показать фото этого цвета, если оно есть
// plain — на белом, без серой плитки (карточка товара)
export function ProductImage({ p, color, style, radius = 0, plain }: { plain?: boolean; p: Product; color?: string; style?: StyleProp<ViewStyle>; radius?: number }) {
  const t = useTheme(), s = useShop();
  usePics(p, !!color && p.imgColor !== color);
  const src = imgSource({ ...p, img: s.photoFor(p, color) });
  const [w, setW] = useState(0);
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={[{ backgroundColor: t.tile, borderRadius: radius, aspectRatio: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {src ? <><Photo uri={src.uri} style={plain && { padding: 10 }} />{!plain && <Shade />}</> : w > 0 && <Glyph cat={p.cat} size={w * 0.56} />}
    </View>
  );
}

// ---- текст: h — заголовок, b — полужирный, xb — жирный для цен и чисел
// max — самый жирный: заголовки блоков и цена, как на сайте
export function T({ style, h, b, xb, max, m, mute, size, color, ...r }: React.ComponentProps<typeof Text> & { max?: boolean; h?: boolean; b?: boolean; xb?: boolean; m?: boolean; mute?: boolean; size?: number; color?: string }) {
  const t = useTheme();
  const fs = size || 15;
  // includeFontPadding: без него Android добавляет отступ над буквами, и текст стоит не так, как на iPhone
  const s: TextStyle = { includeFontPadding: false, color: color || (mute ? t.mute : t.ink), fontFamily: max ? F.max : h || xb ? F.head : b ? F.b : m ? F.m : F.r, fontSize: fs, ...(h ? { lineHeight: Math.round(fs * 1.25), letterSpacing: -fs * 0.015 } : null) };
  return <Text {...r} style={[s, style]} />;
}

// крупная цена: число большое, валюта маленькая
export function Price({ v, size, color }: { v: number; size: number; color?: string }) {
  const s = useShop();
  return (
    <T max size={size} color={color} accessibilityLabel={s.money(v)} style={{ lineHeight: Math.round(size * 1.25), letterSpacing: -size * 0.02 }}>
      {Math.round(v).toLocaleString('ru-RU')}<T b size={Math.round(size * 0.62)} color={color}>{' ' + s.settings.cur}</T>
    </T>
  );
}

// ---- кнопки
export function Btn({ title, onPress, icon, kind = 'main', disabled, style, loading, left }: {
  title: string; onPress?: () => void; icon?: string; kind?: 'main' | 'buy' | 'done' | 'ghost' | 'red' | 'outline'; disabled?: boolean; style?: StyleProp<ViewStyle>; loading?: boolean; left?: React.ReactNode;
}) {
  const t = useTheme();
  // red — удаление: только контур, чтобы не спорить с главной кнопкой
  // buy — путь к покупке, done — уже в корзине
  const fill = kind === 'main' || kind === 'buy' || kind === 'done';
  const bg = disabled ? t.tile : kind === 'main' ? t.btn : kind === 'buy' ? RED : kind === 'done' ? INK : kind === 'red' ? 'transparent' : t.card;
  const fg = disabled ? t.mute : kind === 'main' ? t.btnInk : fill ? '#fff' : kind === 'red' ? RED : t.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: 16, minHeight: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        transform: [{ scale: pressed ? 0.98 : 1 }],
        ...(!fill && !disabled ? { borderWidth: 1, borderColor: kind === 'red' ? RED : t.rim } : {}),
      }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{left}{icon && <Icon n={icon} color={icon === 'wa' && !fill ? WA_GREEN : fg} />}<Text style={{ fontFamily: F.head, fontSize: 16, color: fg, textAlign: 'center', flexShrink: 1 }}>{title}</Text></>}
    </Pressable>
  );
}
export function IconBtn({ n, onPress, label, bg, color, size = 44, badge }: { n: string; onPress?: () => void; label: string; bg?: string; color?: string; size?: number; badge?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
      <Icon n={n} color={color} />
      {!!badge && <Badge n={badge} />}
    </Pressable>
  );
}
export function Badge({ n }: { n: number }) {
  return <View style={{ position: 'absolute', top: 2, right: 0, backgroundColor: RED, borderRadius: 999, paddingHorizontal: 5, minWidth: 16, alignItems: 'center' }}><T b size={10} color="#fff">{n}</T></View>;
}
export function Count({ n }: { n: number }) {
  return <View style={{ backgroundColor: ACC, borderRadius: 10, minWidth: 20, height: 20, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' }}><T b size={13} color={INK} style={{ lineHeight: 18 }}>{n}</T></View>;
}
export function Chip({ title, on, onPress }: { title: string; on?: boolean; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={{ backgroundColor: on ? t.chipOn : t.tile, borderRadius: 22, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: on ? t.chipOn : t.tile }}>
      <T m size={15} color={on ? t.chipOnInk : t.ink}>{title}</T>
    </Pressable>
  );
}
export type ScrollRef = React.ComponentRef<typeof ScrollView>;
export function Chips({ children, wrap, style, innerRef }: { children: React.ReactNode; wrap?: boolean; style?: StyleProp<ViewStyle>; innerRef?: React.Ref<ScrollRef> }) {
  if (wrap) return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>;
  return <ScrollView ref={innerRef} horizontal showsHorizontalScrollIndicator={false} style={[{ marginHorizontal: -GUT, flexGrow: 0 }, style]} contentContainerStyle={{ gap: 8, paddingHorizontal: GUT, paddingVertical: 2 }}>{children}</ScrollView>;
}

// ---- экран, шапка, нижняя панель
export function Screen({ children, scroll = true, foot, pad = true, refresh }: { children: React.ReactNode; scroll?: boolean; foot?: React.ReactNode; pad?: boolean; refresh?: React.ReactElement<any> }) {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  // шапка стоит на месте, прокручивается только то, что под ней
  const kids = React.Children.toArray(children), top = React.isValidElement(kids[0]) && (kids[0].type === Bar || kids[0].type === Head) ? kids.shift() : null;
  const body = scroll
    ? <ScrollView keyboardShouldPersistTaps="handled" refreshControl={refresh} contentContainerStyle={{ paddingHorizontal: pad ? GUT : 0, paddingTop: top ? 20 : 0, paddingBottom: foot ? 120 : 32 }}>{kids}</ScrollView>
    : <View style={{ flex: 1, paddingHorizontal: pad ? GUT : 0, paddingTop: top ? 20 : 0 }}>{kids}</View>;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ height: ins.top, backgroundColor: HEAD[0], zIndex: 1 }} />
      {top}
      {body}
      {foot && <Foot>{foot}</Foot>}
    </KeyboardAvoidingView>
  );
}
export function Foot({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: t.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0 -4px 18px rgba(34,21,13,.1)', paddingHorizontal: GUT, paddingTop: 12, paddingBottom: 12 + ins.bottom, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      {children}
    </View>
  );
}
// Жёлтая полоса шапки. Что внутри, решает экран
export function Head({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ zIndex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUT }, style]}><Grad c={HEAD} angle="v" /><Corners />{children}</View>;
}
export function Bar({ title, right, noBack }: { title?: string; right?: React.ReactNode; noBack?: boolean }) {
  const nav = useNavigation<any>(), side = { width: 44, marginHorizontal: -8 };
  return (
    <Head>
      <View style={side}>{!noBack && <IconBtn n="back" label="Назад" onPress={() => nav.goBack()} />}</View>
      <T h size={20} numberOfLines={1} style={{ flex: 1, textAlign: 'center', marginHorizontal: 12 }}>{title}</T>
      <View style={side}>{right}</View>
    </Head>
  );
}
// icon — значок перед надписью справа, тогда стрелки нет
export function Sec({ title, more, onMore, icon }: { icon?: string; title: string; more?: string; onMore?: () => void }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: more ? 14 : 28, marginBottom: more ? 8 : 12 }}>
      <T h max size={width < 350 ? 20 : 23} style={{ flexShrink: 1 }}>{title}</T>
      {more && <Pressable onPress={onMore} accessibilityRole="button" hitSlop={8} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: icon ? 6 : 2 }}>{!!icon && <Icon n={icon} size={19} sw={1.9} />}<T m>{more}</T>{more !== 'Очистить' && !icon && <Icon n="chev" size={18} />}</Pressable>}
    </View>
  );
}
export function Lbl({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <T h size={20} style={[{ marginTop: 28, marginBottom: 12 }, style]}>{children}</T>;
}
export function Hr() { const t = useTheme(); return <View style={{ height: 1, backgroundColor: t.line, marginVertical: 16 }} />; }
export function Pill({ children, bg, color }: { children: React.ReactNode; bg?: string; color?: string }) {
  const t = useTheme();
  return <View style={{ backgroundColor: bg || t.tile, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 4 }}><T m size={13} color={color}>{children}</T></View>;
}

export function Empty({ icon, title, text, children }: { icon?: string; title: string; text?: string; children?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16, gap: 10 }}>
      {icon && <View style={{ width: 104, height: 104, borderRadius: 52, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}><Grad c={SUN} angle="v" /><View><Icon n={icon} size={48} sw={1.3} /></View></View>}
      <T h size={24} style={{ textAlign: 'center' }}>{title}</T>
      {text && <T mute size={16} style={{ textAlign: 'center', lineHeight: 23, maxWidth: 320 }}>{text}</T>}
      {children && <View style={{ alignSelf: 'stretch', marginTop: 8 }}>{children}</View>}
    </View>
  );
}

// ---- поля ввода
export function Field({ label, style, ...p }: TextInputProps & { label?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && <T m size={14}>{label}</T>}
      <TextInput placeholderTextColor={t.mute} {...p}
        style={{ minHeight: p.multiline ? 110 : 54, borderRadius: 14, backgroundColor: t.card, borderWidth: 1, borderColor: t.edge, paddingHorizontal: 16, paddingVertical: p.multiline ? 14 : 0, fontSize: 16, color: t.ink, fontFamily: F.r, textAlignVertical: p.multiline ? 'top' : 'center' }} />
    </View>
  );
}
// Поле пароля с кнопкой «Показать». Открытый пароль — моноширинным шрифтом, чтобы не путать 0/O и l/1.
export function PwField({ label = 'Пароль', ...p }: TextInputProps & { label?: string }) {
  const t = useTheme();
  const [show, setShow] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T m size={14}>{label}</T>
      <View style={{ justifyContent: 'center' }}>
        <TextInput placeholderTextColor={t.mute} autoCapitalize="none" autoCorrect={false} {...p} secureTextEntry={!show}
          style={{ minHeight: 54, borderRadius: 14, backgroundColor: t.card, borderWidth: 1, borderColor: t.edge, paddingLeft: 16, paddingRight: 128, fontSize: 16, color: t.ink, fontFamily: show ? F.mono : F.r, letterSpacing: show ? 1 : 0 }} />
        <Pressable onPress={() => setShow(v => !v)} accessibilityRole="button" accessibilityLabel={show ? 'Скрыть пароль' : 'Показать пароль'}
          style={{ position: 'absolute', right: 5, height: 44, paddingHorizontal: 13, borderRadius: 11, backgroundColor: t.tile, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon n="eye" size={18} /><T m size={14}>{show ? 'Скрыть' : 'Показать'}</T>
        </Pressable>
      </View>
    </View>
  );
}
// Подсказка под новым паролем: каким он должен быть и совпадают ли оба
export function PwMatch({ a, b }: { a: string; b: string }) {
  const bad = !!a && !validPassword(a);
  return <View style={{ gap: 4, marginTop: -6 }}>
    <T size={13} mute={!bad} color={bad ? RED : undefined} style={{ lineHeight: 18 }}>{PW_HINT}</T>
    {!!b && <T b size={13} color={a === b ? OK : RED}>{a === b ? 'Пароли совпадают' : 'Пароли не совпадают'}</T>}
  </View>;
}
export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }} accessibilityRole="checkbox" accessibilityState={{ checked: value }}>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: value ? t.ink : t.edge, backgroundColor: value ? t.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value && <Icon n="ok" size={16} sw={3} color="#fff" />}
      </View>
      <T m style={{ flex: 1 }}>{label}</T>
    </Pressable>
  );
}
// третье значение вкладки — счётчик на жёлтом кружке
// pill — вкладки плашкой, для входа и регистрации
export function Seg({ items, value, onChange, scroll, pill }: { pill?: boolean; items: [string, string, number?][]; value: string; onChange: (k: string) => void; scroll?: boolean }) {
  const t = useTheme();
  const btns = items.map(([k, l, n]) => (
    <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: value === k }} style={{ flexGrow: 1, flexShrink: scroll ? 0 : 1, flexBasis: scroll ? 'auto' : 0, paddingHorizontal: scroll ? 10 : 0, minHeight: 48, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: value === k ? t.ink : 'transparent' }}>
      <T b={value === k} m size={15} color={value === k ? t.ink : t.mute} numberOfLines={1}>{l}</T>
      {!!n && <Count n={n} />}
    </Pressable>
  ));
  if (pill) return (
    <View style={{ flexDirection: 'row', gap: 4, padding: 4, backgroundColor: t.tile, borderRadius: 14, marginBottom: 24 }}>
      {items.map(([k, l]) => <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: value === k }} style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: value === k ? '#fff' : 'transparent', elevation: value === k ? 1 : 0 }}><T b={value === k} m color={value === k ? t.ink : t.mute}>{l}</T></Pressable>)}
    </View>
  );
  if (scroll) return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -GUT, marginBottom: 16, borderBottomWidth: 1, borderColor: t.line }} contentContainerStyle={{ paddingHorizontal: 12, flexGrow: 1 }}>{btns}</ScrollView>
  );
  return <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: t.line, marginBottom: 16 }}>{btns}</View>;
}

// ---- строка выбора (адрес, доставка, оплата)
export function OptRow({ icon, title, sub, right, radio, onPress }: { icon: string; title: string; sub?: string; right?: React.ReactNode; radio?: boolean; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [card(t), { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: radio ? t.ink : t.line, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <Icon n={icon} />
      <View style={{ flex: 1 }}><T m size={16}>{title}</T>{!!sub && <T mute size={13}>{sub}</T>}</View>
      {right}
      {radio !== undefined && <Radio on={radio} />}
    </Pressable>
  );
}
export function Radio({ on }: { on: boolean }) {
  const t = useTheme();
  return <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 7.5 : 2, borderColor: on ? t.ink : t.edge }} />;
}
export const card = (t: ReturnType<typeof useTheme>): ViewStyle => ({ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, overflow: 'hidden' });

// Строки в одной карточке: способ доставки, оплата, адрес
export function OptCard({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={[card(t), { paddingHorizontal: 16 }]}>{children}</View>;
}
export function OptLine({ icon, radio, title, sub, right, onPress, last }: { icon?: string; radio?: boolean; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole={radio === undefined ? 'button' : 'radio'} accessibilityState={radio === undefined ? undefined : { checked: radio }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62, paddingVertical: 10, marginHorizontal: -16, paddingHorizontal: 16, backgroundColor: radio ? '#FFF6DA' : undefined, borderBottomWidth: last ? 0 : 1, borderColor: t.line }}>
      {radio !== undefined && <Radio on={radio} />}
      {icon && <Icon n={icon} />}
      <View style={{ flex: 1 }}><T m size={16}>{title}</T>{!!sub && <T mute size={13}>{sub}</T>}</View>
      {right}
    </Pressable>
  );
}

// ---- количество
export function Qty({ value, onChange, small }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  const t = useTheme();
  const [txt, setTxt] = useState(String(value)), [tick, setTick] = useState(0), start = useRef(value);
  useEffect(() => setTxt(String(value)), [value, tick]);
  const commit = (n: number) => { onChange(n); setTick(x => x + 1); };
  // Число применяем сразу: нажатие на «В корзину» не убирает клавиатуру, и ждать конца ввода нельзя
  const type = (x: string) => { x = x.replace(/\D/g, ''); setTxt(x); if (+x > 0) commit(+x); };
  const s = small ? 42 : 44;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: t.edge, borderRadius: 23 }}>
      <Pressable accessibilityLabel="Меньше" onPress={() => onChange(value - 1)} style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }}><T m size={23}>−</T></Pressable>
      <TextInput value={txt} onChangeText={type} onFocus={() => { start.current = value; }} onBlur={() => { if (txt === '') commit(start.current); else if (!+txt) commit(0); }} keyboardType="number-pad" accessibilityLabel="Количество"
        style={{ width: small ? 36 : 44, textAlign: 'center', fontFamily: F.b, fontSize: 17, color: t.ink, padding: 0 }} />
      <Pressable accessibilityLabel="Больше" onPress={() => onChange(value + 1)} style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }}><T m size={23}>+</T></Pressable>
    </View>
  );
}

// ---- нижняя шторка
export function Sheet({ visible, onClose, title, children, lock, close }: { close?: boolean; visible: boolean; onClose: () => void; title?: string; children: React.ReactNode; lock?: boolean }) {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (!lock) onClose(); }} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,.5)' }]} onPress={() => !lock && onClose()} />
        <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%' }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: t.line, alignSelf: 'center', marginTop: 12 }} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: GUT, paddingTop: 14, paddingBottom: 24 + ins.bottom, gap: 14 }}>
            {title && (close ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T h size={24}>{title}</T><View style={{ marginRight: -8 }}><IconBtn n="x" label="Закрыть" onPress={onClose} /></View></View> : <T h size={24}>{title}</T>)}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      {/* сообщение поверх шторки: общее остаётся под ней и едва видно */}
      <Toast />
    </Modal>
  );
}

// ---- всплывающее сообщение
export function Toast() {
  const { toastMsg } = useShop();
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const op = useRef(new Animated.Value(0)).current;
  const [msg, setMsg] = useState<typeof toastMsg>(null);
  const hide = () => { op.stopAnimation(); op.setValue(0); setMsg(null); };
  useEffect(() => {
    // шторка, открытая позже, не повторяет старое сообщение
    if (!toastMsg || Date.now() - toastMsg.k > 1000) return;
    setMsg(toastMsg);
    op.setValue(0);
    Animated.sequence([Animated.timing(op, { toValue: 1, duration: 150, useNativeDriver: true }), Animated.delay(toastMsg.undo ? 4800 : 2000), Animated.timing(op, { toValue: 0, duration: 250, useNativeDriver: true })]).start(({ finished }) => { if (finished) setMsg(null); });
  }, [toastMsg]);
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, top: 12 + ins.top, alignItems: 'center', opacity: op }}>
      {!!msg && <View pointerEvents={msg.undo ? 'auto' : 'none'} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: t.ink, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 13 }}>
        <T m size={15} color="#fff" style={{ flexShrink: 1 }}>{msg.t}</T>
        {msg.undo && <Pressable hitSlop={12} accessibilityRole="button" onPress={() => { msg.undo!(); hide(); }}><T b color={ACC}>{msg.label || 'Вернуть'}</T></Pressable>}
      </View>}
    </Animated.View>
  );
}

// Поставщик товара — показывается только владельцу
export function SupLine({ pid }: { pid: string }) {
  const s = useShop();
  const t = useTheme();
  if (!s.owner) return null;
  const x = s.supOf(pid);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon n="truck" size={14} color={t.mute} />
      {x ? <T b size={13} numberOfLines={1} style={{ flexShrink: 1 }}>{x.name}</T> : <T mute size={13}>свой товар</T>}
    </View>
  );
}
