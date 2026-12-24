import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ACC, F, NAVY, PHBG, RED, useTheme } from '../theme';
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
export function Icon({ n, size = 22, color, fill = 'none', sw = 1.8 }: { n: string; size?: number; color?: string; fill?: string; sw?: number }) {
  const t = useTheme();
  const c = color || t.ink;
  // настоящий логотип WhatsApp (форма из Simple Icons), зелёный, если цвет не задан явно
  const xml = n === 'wa'
    ? `<svg viewBox="0 0 24 24"><path fill="${color || WA_GREEN}" d="${WA_PATH}"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="${fill}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

// ---- значки категорий (когда у товара нет фото)
const G: Record<string, string> = {
  kitchen: '<path d="M10 26h44v6a14 14 0 0 1-14 14H24a14 14 0 0 1-14-14z" fill="#e2572f"/><rect x="6" y="22" width="52" height="5" rx="2.5" fill="#152033"/><rect x="28" y="14" width="8" height="8" rx="3" fill="#152033"/><path d="M54 30h8" stroke="#152033" stroke-width="4" stroke-linecap="round"/>',
  textile: '<rect x="8" y="14" width="48" height="12" rx="4" fill="#3d5ccc"/><rect x="8" y="28" width="48" height="12" rx="4" fill="#ff8a65"/><rect x="8" y="42" width="48" height="12" rx="4" fill="#3d5ccc"/>',
  storage: '<path d="M8 22l24-10 24 10v28L32 60 8 50z" fill="#c99a5b"/><path d="M8 22l24 10 24-10M32 32v28" stroke="#8a6230" stroke-width="3" fill="none"/><rect x="26" y="38" width="12" height="6" rx="2" fill="#fff"/>',
  clean: '<rect x="18" y="26" width="26" height="32" rx="6" fill="#18a5b5"/><path d="M24 14h14l6 8H24z" fill="#152033"/><rect x="26" y="20" width="10" height="7" fill="#152033"/><rect x="23" y="36" width="16" height="10" rx="2" fill="#fff"/>',
  decor: '<path d="M24 12h16v8c8 6 10 14 8 24-2 10-8 14-16 14s-14-4-16-14c-2-10 0-18 8-24z" fill="#c2489a"/><path d="M20 36h24" stroke="#fff" stroke-width="3"/>',
  light: '<path d="M18 8h28l8 24H10z" fill="#f2b705"/><rect x="30" y="32" width="4" height="20" fill="#152033"/><rect x="18" y="52" width="28" height="6" rx="3" fill="#152033"/>',
  beauty: '<rect x="14" y="30" width="16" height="28" rx="3" fill="#152033"/><path d="M16 30V18l12-6v18z" fill="#c2185b"/><rect x="36" y="38" width="20" height="20" rx="4" fill="#f8bbd0"/><rect x="34" y="32" width="24" height="8" rx="3" fill="#152033"/>',
  bath: '<path d="M6 30h52v6a16 16 0 0 1-16 16H22A16 16 0 0 1 6 36z" fill="#3d8bd9"/><path d="M12 30V14a6 6 0 0 1 12 0" stroke="#152033" stroke-width="4" fill="none"/><circle cx="34" cy="22" r="3" fill="#3d8bd9"/><circle cx="44" cy="18" r="4" fill="#3d8bd9"/>',
};
export function Glyph({ cat, size }: { cat: string; size: number }) {
  return <View style={{ opacity: 0.55 }}><SvgXml xml={`<svg viewBox="0 0 64 64">${G[cat] || G.decor}</svg>`} width={size} height={size} /></View>;
}

export const imgSource = (p: Product) => (p.img ? { uri: p.img } : null);
// Фото целиком, без обрезки, на подложке PHBG. Белый фон обычных фото сливается с ней (multiply);
// у фото с пометкой cut=1 фон уже убран, подложка в них такая же.
export function Photo({ uri, style }: { uri: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: '100%', height: '100%', backgroundColor: PHBG, isolation: 'isolate' }, style]}>
      <Image source={{ uri }} style={[{ width: '100%', height: '100%' }, !uri.slice(0, 40).includes('cut=1') && { mixBlendMode: 'multiply' }]} resizeMode="contain" />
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
      {src ? <Photo uri={src.uri} /> : w > 0 && <Glyph cat={p.cat} size={w * 0.46} />}
    </View>
  );
}

// ---- текст
export function T({ style, b, xb, m, mute, size, color, ...r }: React.ComponentProps<typeof Text> & { b?: boolean; xb?: boolean; m?: boolean; mute?: boolean; size?: number; color?: string }) {
  const t = useTheme();
  const s: TextStyle = { color: color || (mute ? t.mute : t.ink), fontFamily: xb ? F.xb : b ? F.b : m ? F.sb : F.r, fontSize: size || 15 };
  return <Text {...r} style={[s, style]} />;
}

// ---- кнопки
export function Btn({ title, onPress, icon, kind = 'main', disabled, style, loading, left }: {
  title: string; onPress?: () => void; icon?: string; kind?: 'main' | 'ghost' | 'red' | 'outline'; disabled?: boolean; style?: StyleProp<ViewStyle>; loading?: boolean; left?: React.ReactNode;
}) {
  const t = useTheme();
  const bg = kind === 'main' ? t.btn : kind === 'red' ? RED : kind === 'outline' ? t.bg : t.card;
  const fg = kind === 'main' ? t.btnInk : kind === 'red' ? '#fff' : t.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: 12, minHeight: 52, paddingHorizontal: kind === 'ghost' ? 14 : 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
        ...(kind === 'outline' || kind === 'ghost' ? { borderWidth: 1, borderColor: t.line } : {}),
      }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{left}{icon && <Icon n={icon} color={icon === 'wa' && kind !== 'main' && kind !== 'red' ? WA_GREEN : fg} />}<T b size={kind === 'ghost' ? 15 : 16} color={fg}>{title}</T></>}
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
    <Pressable onPress={onPress} style={{ backgroundColor: on ? t.chipOn : t.card, borderRadius: 10, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: on ? t.chipOn : t.line }}>
      <T m size={14} color={on ? t.chipOnInk : t.ink}>{title}</T>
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingTop: 6 }}>
      {!noBack && <IconBtn n="back" label="Назад" onPress={() => nav.goBack()} />}
      <T b size={20} numberOfLines={1} style={{ flex: 1 }}>{title}</T>
      {right}
    </View>
  );
}
export function Sec({ title, more, onMore }: { title: string; more?: string; onMore?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26, marginBottom: 12 }}>
      <T xb size={20}>{title}</T>
      {more && <Pressable onPress={onMore} hitSlop={8} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 }}><T b size={14} color={RED}>{more}</T></Pressable>}
    </View>
  );
}
export function Lbl({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <T b size={16} style={[{ marginTop: 16, marginBottom: 8 }, style]}>{children}</T>;
}
export function Hr() { const t = useTheme(); return <View style={{ height: 1, backgroundColor: t.line, marginVertical: 16 }} />; }
export function Pill({ children, bg, color }: { children: React.ReactNode; bg?: string; color?: string }) {
  const t = useTheme();
  return <View style={{ borderRadius: 6, backgroundColor: bg || t.card, borderWidth: 1, borderColor: bg || t.line, paddingHorizontal: 8, paddingVertical: 1 }}><T m size={12} color={color}>{children}</T></View>;
}

export function Empty({ icon, title, text, children }: { icon?: string; title: string; text?: string; children?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16, gap: 10 }}>
      {icon && <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: t.tile, alignItems: 'center', justifyContent: 'center' }}><Icon n={icon} size={44} color={RED} sw={1.6} /></View>}
      <T b size={20} style={{ textAlign: 'center' }}>{title}</T>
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
        style={{ minHeight: p.multiline ? 96 : 52, borderRadius: 12, backgroundColor: t.card, borderWidth: 1.5, borderColor: t.line, paddingHorizontal: 16, paddingVertical: p.multiline ? 14 : 0, fontSize: 16, color: t.ink, fontFamily: F.r, textAlignVertical: p.multiline ? 'top' : 'center' }} />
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
          style={{ minHeight: 52, borderRadius: 12, backgroundColor: t.card, borderWidth: 1.5, borderColor: t.line, paddingLeft: 16, paddingRight: 128, fontSize: 16, color: t.ink, fontFamily: show ? F.mono : F.r, letterSpacing: show ? 1 : 0 }} />
        <Pressable onPress={() => setShow(v => !v)} accessibilityRole="button" accessibilityLabel={show ? 'Скрыть пароль' : 'Показать пароль'}
          style={{ position: 'absolute', right: 6, height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: show ? NAVY : ACC, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon n="eye" size={16} sw={2.2} color={show ? ACC : NAVY} />
          <Text style={{ fontFamily: F.eye, fontSize: 10.5, letterSpacing: 0.6, color: show ? ACC : NAVY }}>{show ? 'СКРЫТЬ' : 'ПОКАЗАТЬ'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
// Подсказка под вторым паролем: совпадают или нет
export function PwMatch({ a, b }: { a: string; b: string }) {
  if (!b) return null;
  return <T b size={13} color={a === b ? '#1a8a3a' : RED} style={{ marginTop: -6 }}>{a === b ? 'Пароли совпадают' : 'Пароли не совпадают'}</T>;
}
export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }} accessibilityRole="checkbox" accessibilityState={{ checked: value }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: t.btn, backgroundColor: value ? t.btn : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {value && <Icon n="ok" size={16} sw={3} color={t.btnInk} />}
      </View>
      <T m style={{ flex: 1 }}>{label}</T>
    </Pressable>
  );
}
export function Seg({ items, value, onChange, scroll }: { items: [string, string][]; value: string; onChange: (k: string) => void; scroll?: boolean }) {
  const t = useTheme();
  const btns = items.map(([k, l]) => (
    <Pressable key={k} onPress={() => onChange(k)} style={{ flexGrow: 1, flexShrink: scroll ? 0 : 1, flexBasis: scroll ? 'auto' : 0, paddingHorizontal: scroll ? 10 : 0, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: value === k ? ACC : 'transparent' }}>
      <T b size={14} color={value === k ? t.btn : t.mute} numberOfLines={1}>{l}</T>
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
    <Pressable onPress={onPress} style={({ pressed }) => [card(t), { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: radio ? RED : t.line, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <Icon n={icon} color={RED} />
      <View style={{ flex: 1 }}><T b>{title}</T>{!!sub && <T mute size={13}>{sub}</T>}</View>
      {right}
      {radio !== undefined && <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: t.btn, alignItems: 'center', justifyContent: 'center' }}>{radio && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.btn }} />}</View>}
    </Pressable>
  );
}
export const card = (t: ReturnType<typeof useTheme>): ViewStyle => ({ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line });

// Строки в одной карточке: способ доставки, оплата, адрес
export function OptCard({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={[card(t), { paddingHorizontal: 14 }]}>{children}</View>;
}
export function OptLine({ icon, radio, title, sub, right, onPress, last }: { icon?: string; radio?: boolean; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole={radio === undefined ? 'button' : 'radio'} accessibilityState={radio === undefined ? undefined : { checked: radio }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderColor: t.line }}>
      {radio !== undefined && <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: t.btn, alignItems: 'center', justifyContent: 'center' }}>{radio && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.btn }} />}</View>}
      {icon && <Icon n={icon} color={RED} />}
      <View style={{ flex: 1 }}><T m>{title}</T>{!!sub && <T mute size={13}>{sub}</T>}</View>
      {right}
    </Pressable>
  );
}

// ---- количество
export function Qty({ value, onChange, small }: { value: number; onChange: (n: number) => void; small?: boolean }) {
  const t = useTheme();
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const s = small ? 38 : 40;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.tile, borderRadius: 12, padding: 2 }}>
      <Pressable accessibilityLabel="Меньше" onPress={() => onChange(value - 1)} style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }}><T xb size={20} color={t.btn}>−</T></Pressable>
      <TextInput value={txt} onChangeText={x => setTxt(x.replace(/\D/g, ''))} onEndEditing={() => onChange(Math.max(0, +txt || 0))} keyboardType="number-pad" accessibilityLabel="Количество"
        style={{ width: small ? 36 : 44, textAlign: 'center', fontFamily: F.xb, fontSize: small ? 15 : 16, color: t.ink, padding: 0 }} />
      <Pressable accessibilityLabel="Больше" onPress={() => onChange(value + 1)} style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center' }}><T xb size={20} color={t.btn}>+</T></Pressable>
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
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,.5)' }]} onPress={() => !lock && onClose()} />
        <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '90%' }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: t.line, alignSelf: 'center', marginTop: 12 }} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 14, paddingBottom: 24 + ins.bottom, gap: 14 }}>
            {title && <T b size={20} style={{ textAlign: 'center', paddingBottom: 12, borderBottomWidth: 1, borderColor: t.line }}>{title}</T>}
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
      {!!msg && <View pointerEvents={msg.undo ? 'auto' : 'none'} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: t.ink, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 }}>
        <T m size={14} color="#fff" style={{ flexShrink: 1 }}>{msg.t}</T>
        {msg.undo && <Pressable hitSlop={12} accessibilityRole="button" onPress={() => { msg.undo!(); hide(); }}><T xb size={14} color={ACC}>Вернуть</T></Pressable>}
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
      {x ? <T b size={12} numberOfLines={1} style={{ flexShrink: 1 }}>{x.name}</T> : <T mute size={12}>свой товар</T>}
    </View>
  );
}
