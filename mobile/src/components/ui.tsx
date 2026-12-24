import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, useWindowDimensions, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ACC, F, INK, OK, PHBG, RED, useTheme } from '../theme';
import { type Product } from '../data';
import { usePics, useShop } from '../store';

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
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h5M3 9h18"/>', chev: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>', redo: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  play: '<path d="M8 5v14l11-7z"/>', vol: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>', film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  phone: '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  chat: '<path d="M4 20l1.5-4A8 8 0 1 1 9 19.5z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
};
export const WA_GREEN = '#25D366';
const WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
// hl — заливка первой фигуры: так отмечена открытая вкладка внизу
export function Icon({ n, size = 22, color, fill = 'none', sw = 1.9, hl }: { n: string; size?: number; color?: string; fill?: string; sw?: number; hl?: string }) {
  const t = useTheme();
  const c = color || t.ink;
  // настоящий логотип WhatsApp (форма из Simple Icons), зелёный, если цвет не задан явно
  const xml = n === 'wa'
    ? `<svg viewBox="0 0 24 24"><path fill="${color || WA_GREEN}" d="${WA_PATH}"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="${fill}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${hl ? I[n].replace(/^<(\w+)/, `<$1 fill="${hl}"`) : I[n]}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

// ---- рисунки категорий: на главной и вместо фото, если его нет
const G: Record<string, string> = {
  kitchen:'<path d="M12 27h40v15a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" fill="#E53E2F"/><path d="M12 31H6M52 31h6" stroke="#2A1D18" stroke-width="5" stroke-linecap="round"/><path d="M14 23a18 9 0 0 1 36 0z" fill="#FFC72C"/><rect x="9" y="22" width="46" height="5" rx="2.5" fill="#2A1D18"/><circle cx="32" cy="11.5" r="3.5" fill="#2A1D18"/>',
  textile:'<rect x="9" y="40" width="46" height="13" rx="6.5" fill="#2A1D18"/><rect x="9" y="26" width="46" height="13" rx="6.5" fill="#E53E2F"/><rect x="9" y="12" width="46" height="13" rx="6.5" fill="#FFC72C"/><path d="M40 12v13M46 12v13M40 40v13M46 40v13" stroke="#fff" stroke-width="2.5"/>',
  storage:'<path d="M20 24V17a12 9 0 0 1 24 0v7" fill="none" stroke="#2A1D18" stroke-width="4.5"/><path d="M10 28h44l-4 21a5 5 0 0 1-5 4H19a5 5 0 0 1-5-4z" fill="#FFC72C"/><path d="M12.5 37h39M14.200 45.5h35.600M24 30l2 22M40 30l-2 22" stroke="#2A1D18" stroke-width="2.5"/><rect x="7" y="22" width="50" height="8" rx="4" fill="#E53E2F"/>',
  clean:'<path d="M22 27h16l5 8v15a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V35z" fill="#E53E2F"/><path d="M24 20h12v7H24z" fill="#FFC72C"/><path d="M20 9h17l6 5v6H20z" fill="#2A1D18"/><path d="M40 20l3 7" stroke="#2A1D18" stroke-width="3.5" stroke-linecap="round"/><rect x="22" y="37" width="16" height="10" rx="3" fill="#fff"/><circle cx="51" cy="11" r="2.5" fill="#2A1D18"/><circle cx="57" cy="17" r="2.5" fill="#2A1D18"/><circle cx="51" cy="21" r="2" fill="#2A1D18"/>',
  decor:'<path d="M31 34V17M31 34l-9-12M31 34l10-13" stroke="#2A1D18" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="12" r="6.5" fill="#FFC72C"/><circle cx="19" cy="20" r="5.5" fill="#FFC72C"/><circle cx="44" cy="19" r="5.5" fill="#FFC72C"/><path d="M23 31h17c-1 5 8 7 8 14 0 6-5 10-9 10H24c-4 0-9-4-9-10 0-7 9-9 8-14z" fill="#E53E2F"/><path d="M16 43h31" stroke="#fff" stroke-width="3"/>',
  light:'<path d="M32 4v16" stroke="#2A1D18" stroke-width="3.5" stroke-linecap="round"/><path d="M17 42l-9 15h48l-9-15z" fill="#fff"/><circle cx="32" cy="41" r="7" fill="#E53E2F"/><path d="M11 41a21 23 0 0 1 42 0z" fill="#FFC72C"/><rect x="26" y="14" width="12" height="7" rx="2.5" fill="#2A1D18"/>',
  beauty:'<path d="M15 27V16l12-6v17z" fill="#E53E2F"/><rect x="13" y="25" width="16" height="10" fill="#FFC72C"/><rect x="10" y="34" width="22" height="20" rx="3" fill="#2A1D18"/><rect x="36" y="38" width="20" height="16" rx="4" fill="#fff"/><rect x="34" y="30" width="24" height="10" rx="3.5" fill="#E53E2F"/>',
  bath:'<path d="M16 32V15a6 6 0 0 1 12 0" stroke="#2A1D18" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="41" cy="25" r="6" fill="#FFC72C"/><path d="M34 27h16l5 6H33z" fill="#FFC72C"/><path d="M47 24l5 1.5-5 1.5z" fill="#2A1D18"/><path d="M17 50l-3 6M47 50l3 6" stroke="#2A1D18" stroke-width="4.5" stroke-linecap="round"/><path d="M8 34h48v4a14 14 0 0 1-14 14H22A14 14 0 0 1 8 38z" fill="#E53E2F"/><rect x="5" y="31" width="54" height="6" rx="3" fill="#2A1D18"/>',
};
export function Glyph({ cat, size }: { cat: string; size: number }) {
  return <SvgXml xml={`<svg viewBox="0 0 64 64">${G[cat] || G.decor}</svg>`} width={size} height={size} />;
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
// color — показать фото этого цвета, если оно есть
export function ProductImage({ p, color, style, radius = 20 }: { p: Product; color?: string; style?: StyleProp<ViewStyle>; radius?: number }) {
  const t = useTheme(), s = useShop();
  usePics(p, !!color && p.imgColor !== color);
  const src = imgSource({ ...p, img: s.photoFor(p, color) });
  const [w, setW] = useState(0);
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={[{ backgroundColor: t.tile, borderRadius: radius, aspectRatio: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {src ? <Photo uri={src.uri} /> : w > 0 && <Glyph cat={p.cat} size={w * 0.56} />}
    </View>
  );
}

// ---- текст: b — полужирный, xb — цена или заголовок. Крупный полужирный тоже набираем шрифтом заголовков
export function T({ style, b, xb, m, mute, size, color, ...r }: React.ComponentProps<typeof Text> & { b?: boolean; xb?: boolean; m?: boolean; mute?: boolean; size?: number; color?: string }) {
  const t = useTheme();
  const fs = size || 15, disp = xb || (b && fs >= 18);
  const s: TextStyle = { color: color || (mute ? t.mute : t.ink), fontFamily: disp ? F.disp : b ? F.b : m ? F.m : F.r, fontSize: fs, ...(disp ? { letterSpacing: -0.02 * fs } : null) };
  return <Text {...r} style={[s, style]} />;
}

// ---- ценник: жёлтая бирка с дырочкой. hole — цвет того, что под биркой
export function PriceTag({ children, size = 17, hole }: { children: React.ReactNode; size?: number; hole?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: size * 0.32, backgroundColor: ACC, borderRadius: 7, paddingLeft: size * 0.42, paddingRight: size * 0.5, paddingVertical: size * 0.14 }}>
      <View style={{ width: size * 0.42, height: size * 0.42, borderRadius: size, backgroundColor: hole || t.bg }} />
      <T xb size={size} color={INK} numberOfLines={1}>{children}</T>
    </View>
  );
}

// ---- кнопки
export function Btn({ title, onPress, icon, kind = 'main', disabled, style, loading, left }: {
  title: string; onPress?: () => void; icon?: string; kind?: 'main' | 'ghost' | 'red' | 'outline'; disabled?: boolean; style?: StyleProp<ViewStyle>; loading?: boolean; left?: React.ReactNode;
}) {
  const t = useTheme();
  // red — удаление: только контур, чтобы не спорить с главной кнопкой
  const bg = kind === 'main' ? t.btn : kind === 'red' ? 'transparent' : t.card;
  const fg = kind === 'main' ? t.btnInk : kind === 'red' ? RED : t.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: 14, minHeight: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
        ...(kind !== 'main' ? { borderWidth: 1.5, borderColor: kind === 'red' ? RED : t.edge } : {}),
      }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{left}{icon && <Icon n={icon} color={icon === 'wa' && kind !== 'main' ? WA_GREEN : fg} />}<Text style={{ fontFamily: F.b, fontSize: kind === 'ghost' ? 16 : 17, color: fg, textAlign: 'center', flexShrink: 1 }}>{title}</Text></>}
    </Pressable>
  );
}
export function IconBtn({ n, onPress, label, bg, color, size = 44, badge }: { n: string; onPress?: () => void; label: string; bg?: string; color?: string; size?: number; badge?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={6} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
      <Icon n={n} color={color} />
      {!!badge && <Badge n={badge} />}
    </Pressable>
  );
}
export function Badge({ n }: { n: number }) {
  return <View style={{ position: 'absolute', top: 2, right: 0, backgroundColor: RED, borderRadius: 999, paddingHorizontal: 5, minWidth: 16, alignItems: 'center' }}><T b size={10} color="#fff">{n}</T></View>;
}
export function Chip({ title, on, onPress }: { title: string; on?: boolean; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={{ backgroundColor: on ? t.chipOn : t.card, borderRadius: 12, paddingHorizontal: 15, minHeight: 44, justifyContent: 'center', borderWidth: 1.5, borderColor: on ? t.chipOn : t.line }}>
      <T m size={15} color={on ? t.chipOnInk : t.ink}>{title}</T>
    </Pressable>
  );
}
export function Chips({ children, wrap, style }: { children: React.ReactNode; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  if (wrap) return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ marginHorizontal: -20, flexGrow: 0 }, style]} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 2 }}>{children}</ScrollView>;
}

// ---- экран, шапка, нижняя панель
export function Screen({ children, scroll = true, foot, pad = true, refresh }: { children: React.ReactNode; scroll?: boolean; foot?: React.ReactNode; pad?: boolean; refresh?: React.ReactElement<any> }) {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const body = scroll
    ? <ScrollView keyboardShouldPersistTaps="handled" refreshControl={refresh} contentContainerStyle={{ paddingHorizontal: pad ? 20 : 0, paddingBottom: foot ? 120 : 32 }}>{children}</ScrollView>
    : <View style={{ flex: 1, paddingHorizontal: pad ? 20 : 0 }}>{children}</View>;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top }}>
      {body}
      {foot && <Foot>{foot}</Foot>}
    </KeyboardAvoidingView>
  );
}
export function Foot({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: t.card, borderTopWidth: 1, borderColor: t.line, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 + ins.bottom, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      {children}
    </View>
  );
}
export function Bar({ title, right, noBack }: { title?: string; right?: React.ReactNode; noBack?: boolean }) {
  const nav = useNavigation<any>();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 }}>
      {!noBack && <View style={{ marginLeft: -10, marginRight: -8 }}><IconBtn n="back" label="Назад" onPress={() => nav.goBack()} /></View>}
      <T xb size={24} numberOfLines={1} style={{ flex: 1 }}>{title}</T>
      {right}
    </View>
  );
}
export function Sec({ title, more, onMore }: { title: string; more?: string; onMore?: () => void }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 32, marginBottom: 12 }}>
      <T xb size={width < 350 ? 20 : 24} style={{ flexShrink: 1 }}>{title}</T>
      {more && <Pressable onPress={onMore} accessibilityRole="button" hitSlop={8} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 }}><T b>{more}</T>{more !== 'Очистить' && <Icon n="chev" size={18} />}</Pressable>}
    </View>
  );
}
export function Lbl({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <T xb size={19} style={[{ marginTop: 26, marginBottom: 10 }, style]}>{children}</T>;
}
export function Hr() { const t = useTheme(); return <View style={{ height: 1, backgroundColor: t.line, marginVertical: 16 }} />; }
export function Pill({ children, bg, color }: { children: React.ReactNode; bg?: string; color?: string }) {
  const t = useTheme();
  return <View style={{ borderRadius: 8, backgroundColor: bg || t.tile, paddingHorizontal: 9, paddingVertical: 3 }}><T m size={13} color={color}>{children}</T></View>;
}

export function Empty({ icon, title, text, children }: { icon?: string; title: string; text?: string; children?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16, gap: 10 }}>
      {icon && <View style={{ width: 104, height: 104, borderRadius: 32, backgroundColor: ACC, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}><Icon n={icon} size={48} sw={1.7} /></View>}
      <T xb size={24} style={{ textAlign: 'center' }}>{title}</T>
      {text && <T mute style={{ textAlign: 'center' }}>{text}</T>}
      {children}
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
        style={{ minHeight: p.multiline ? 110 : 54, borderRadius: 14, backgroundColor: t.card, borderWidth: 1.5, borderColor: t.edge, paddingHorizontal: 16, paddingVertical: p.multiline ? 14 : 0, fontSize: 16, color: t.ink, fontFamily: F.r, textAlignVertical: p.multiline ? 'top' : 'center' }} />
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
          style={{ minHeight: 54, borderRadius: 14, backgroundColor: t.card, borderWidth: 1.5, borderColor: t.edge, paddingLeft: 16, paddingRight: 128, fontSize: 16, color: t.ink, fontFamily: show ? F.mono : F.r, letterSpacing: show ? 1 : 0 }} />
        <Pressable onPress={() => setShow(v => !v)} accessibilityRole="button" accessibilityLabel={show ? 'Скрыть пароль' : 'Показать пароль'}
          style={{ position: 'absolute', right: 5, height: 44, paddingHorizontal: 13, borderRadius: 11, backgroundColor: t.tile, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon n="eye" size={18} /><T m size={14}>{show ? 'Скрыть' : 'Показать'}</T>
        </Pressable>
      </View>
    </View>
  );
}
// Подсказка под вторым паролем: совпадают или нет
export function PwMatch({ a, b }: { a: string; b: string }) {
  if (!b) return null;
  return <T b size={13} color={a === b ? OK : RED} style={{ marginTop: -6 }}>{a === b ? 'Пароли совпадают' : 'Пароли не совпадают'}</T>;
}
export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }} accessibilityRole="checkbox" accessibilityState={{ checked: value }}>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: value ? t.ink : t.edge, backgroundColor: value ? t.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value && <Icon n="ok" size={16} sw={3} color={t.btnInk} />}
      </View>
      <T m style={{ flex: 1 }}>{label}</T>
    </Pressable>
  );
}
export function Seg({ items, value, onChange, scroll }: { items: [string, string][]; value: string; onChange: (k: string) => void; scroll?: boolean }) {
  const t = useTheme();
  const btns = items.map(([k, l]) => (
    <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: value === k }} style={{ flexGrow: 1, flexShrink: scroll ? 0 : 1, flexBasis: scroll ? 'auto' : 0, paddingHorizontal: scroll ? 10 : 0, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: value === k ? t.ink : 'transparent' }}>
      <T b={value === k} m size={15} color={value === k ? t.ink : t.mute} numberOfLines={1}>{l}</T>
    </Pressable>
  ));
  if (scroll) return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -20, marginBottom: 16, borderBottomWidth: 1, borderColor: t.line }} contentContainerStyle={{ paddingHorizontal: 12, flexGrow: 1 }}>{btns}</ScrollView>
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
export const card = (t: ReturnType<typeof useTheme>): ViewStyle => ({ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line });

// Строки в одной карточке: способ доставки, оплата, адрес
export function OptCard({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={[card(t), { paddingHorizontal: 16 }]}>{children}</View>;
}
export function OptLine({ icon, radio, title, sub, right, onPress, last }: { icon?: string; radio?: boolean; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole={radio === undefined ? 'button' : 'radio'} accessibilityState={radio === undefined ? undefined : { checked: radio }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderColor: t.line }}>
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
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const s = small ? 42 : 44;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.tile, borderRadius: 12 }}>
      <Pressable accessibilityLabel="Меньше" onPress={() => onChange(value - 1)} style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }}><T m size={23}>−</T></Pressable>
      <TextInput value={txt} onChangeText={x => setTxt(x.replace(/\D/g, ''))} onEndEditing={() => onChange(Math.max(0, +txt || 0))} keyboardType="number-pad" accessibilityLabel="Количество"
        style={{ width: small ? 36 : 44, textAlign: 'center', fontFamily: F.disp, fontSize: 17, color: t.ink, padding: 0 }} />
      <Pressable accessibilityLabel="Больше" onPress={() => onChange(value + 1)} style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }}><T m size={23}>+</T></Pressable>
    </View>
  );
}

// ---- нижняя шторка
export function Sheet({ visible, onClose, title, children, lock }: { visible: boolean; onClose: () => void; title?: string; children: React.ReactNode; lock?: boolean }) {
  const t = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (!lock) onClose(); }} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(42,29,24,.55)' }]} onPress={() => !lock && onClose()} />
        <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '90%' }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: t.line, alignSelf: 'center', marginTop: 12 }} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 14, paddingBottom: 24 + ins.bottom, gap: 14 }}>
            {title && <T xb size={24}>{title}</T>}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    if (!toastMsg) return;
    setMsg(toastMsg);
    op.setValue(0);
    Animated.sequence([Animated.timing(op, { toValue: 1, duration: 150, useNativeDriver: true }), Animated.delay(toastMsg.undo ? 4800 : 2000), Animated.timing(op, { toValue: 0, duration: 250, useNativeDriver: true })]).start(({ finished }) => { if (finished) setMsg(null); });
  }, [toastMsg]);
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, top: 12 + ins.top, alignItems: 'center', opacity: op }}>
      {!!msg && <View pointerEvents={msg.undo ? 'auto' : 'none'} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: t.ink, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 13 }}>
        <T m size={15} color="#fff" style={{ flexShrink: 1 }}>{msg.t}</T>
        {msg.undo && <Pressable hitSlop={12} accessibilityRole="button" onPress={() => { msg.undo!(); hide(); }}><T b color={ACC}>Вернуть</T></Pressable>}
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
