// Акции: товары со скидкой, промокод на первый заказ и цена от N штук. Всё берётся из товаров
// и настроек магазина, поэтому раздел не пустеет, когда скидок на товары нет.
import React, { useEffect, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SvgXml } from 'react-native-svg';
import { ACC, INK, OK, PHBG, RED, SOFT } from '../theme';
import { type Product } from '../data';
import { useShop } from '../store';
import { firstOnly } from '../util';
import { Glyph, Icon, imgSource, Photo, T } from './ui';

type Deal =
  | { k: 'sale' | 'opt'; id: string; p: Product }
  | { k: 'promo'; id: string; code: string; pct: number };

export function useDeals(): Deal[] {
  const s = useShop(), th = s.settings.th;
  const live = s.products.filter(p => p.stock > 0);
  const sale = live.filter(p => p.disc > 0).sort((a, b) => b.disc - a.disc).slice(0, 4);
  const used = !s.owner && s.orders.some(o => o.status !== 'cancel');
  const promo = used ? [] : s.promos.filter(firstOnly).slice(0, 1);
  const save = (p: Product) => 1 - p.whole / s.retail(p);
  const opt = live.filter(p => p.whole && p.whole < s.retail(p) && p.stock >= th).sort((a, b) => save(b) - save(a)).slice(0, sale.length > 1 ? 1 : 2);
  return [
    ...sale.map(p => ({ k: 'sale' as const, id: 's' + p.id, p })),
    ...promo.map(x => ({ k: 'promo' as const, id: 'c' + x.code, code: x.code, pct: x.pct })),
    ...opt.map(p => ({ k: 'opt' as const, id: 'o' + p.id, p })),
  ];
}

// id градиента свой у каждой карточки: в веб-сборке одинаковые id мешают друг другу
const useGid = () => 'g' + useId().replace(/\W/g, '');
const lampXml = (id: string) => `<svg viewBox="0 0 180 204" preserveAspectRatio="xMaxYMin slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M62 92h72l42 112H20z" fill="url(#${id})"/><path d="M98 -10v52" stroke="${INK}" stroke-width="2"/><circle cx="98" cy="91" r="11" fill="#fff"/><path d="M58 91a40 46 0 0 1 80 0z" fill="${ACC}"/><path d="M91 38h14v8H91z" fill="${INK}"/></svg>`;
function Fade() {
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '26%' }}><SvgXml xml={fadeXml(useGid())} width="100%" height="100%" /></View>;
}
function Lamp() {
  const id = useGid();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null, off = false;
    AccessibilityInfo.isReduceMotionEnabled().then(still => {
      if (still || off) return;
      const to = (toValue: number) => Animated.timing(a, { toValue, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' });
      loop = Animated.loop(Animated.sequence([to(1), to(-1), to(0)]));
      loop.start();
    });
    return () => { off = true; loop?.stop(); };
  }, []);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, width: 180, height: 204, transformOrigin: '98px 0px', transform: [{ rotate: a.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) }] }}>
      <SvgXml xml={lampXml(id)} width={180} height={204} />
    </Animated.View>
  );
}
// край фото плавно переходит в подложку
const fadeXml = (id: string) => `<svg viewBox="0 0 10 10" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PHBG}"/><stop offset="1" stop-color="${PHBG}" stop-opacity="0"/></linearGradient></defs><path d="M0 0h10v10H0z" fill="url(#${id})"/></svg>`;

export function DealCard({ d, width }: { d: Deal; width: number }) {
  const s = useShop(), nav = useNavigation<any>(), tight = width < 300;
  const box = { width, minHeight: 204, borderRadius: 26, overflow: 'hidden' as const, backgroundColor: d.k === 'promo' ? SOFT : PHBG };
  const text = { width: '56%' as const, minHeight: 204, paddingVertical: 20, paddingLeft: 20, alignItems: 'flex-start' as const };
  const press = ({ pressed }: { pressed: boolean }) => [box, { opacity: pressed ? 0.8 : 1 }];
  if (d.k === 'promo') {
    const on = s.ck.promo === d.code;
    return (
      <Pressable disabled={s.owner} accessibilityRole="button" style={press}
        onPress={() => { s.setCk({ ...s.ck, promo: d.code }); s.toast(`Промокод ${d.code} применится при оформлении`); }}>
        <Lamp />
        <View style={text}>
          <T size={14}>На первый заказ</T>
          <T h size={tight ? 38 : 44} style={{ marginTop: 2, marginBottom: 4 }}>−{d.pct}%</T>
          <T style={{ lineHeight: 20 }}>{on ? 'Скидка учтётся в заказе' : 'Нажмите, и скидка учтётся в заказе'}</T>
          <View style={{ marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 20, minHeight: 38, paddingHorizontal: 15 }}>
            {on && <Icon n="ok" size={18} color={OK} />}<T m size={14}>{d.code}</T>
          </View>
        </View>
      </Pressable>
    );
  }
  const { p } = d, src = imgSource(p), sale = d.k === 'sale';
  return (
    <Pressable accessibilityRole="button" onPress={() => nav.navigate('Product', { id: p.id })} style={press}>
      <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '56%', alignItems: 'center', justifyContent: 'center' }}>
        {src ? <><Photo cover uri={src.uri} /><Fade /></> : <Glyph cat={p.cat} size={112} />}
      </View>
      <View style={text}>
        <T size={14}>{sale ? 'Скидка' : 'Оптовая цена'}</T>
        {sale ? <T h size={tight ? 38 : 44} color={RED} style={{ marginTop: 2, marginBottom: 4 }}>−{p.disc}%</T>
          : <T h size={tight ? 20 : 24} style={{ marginTop: 4, marginBottom: 6 }}>От {s.settings.th} штук дешевле</T>}
        <T numberOfLines={2} style={{ lineHeight: 20 }}>{p.name}</T>
        <View style={{ marginTop: 'auto', paddingTop: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}>
          <T xb size={18}>{s.money(sale ? s.retail(p) : p.whole)}</T>
          <T size={14} color="#6B5A50" style={{ textDecorationLine: 'line-through' }}>{s.money(sale ? p.price : s.retail(p))}</T>
        </View>
      </View>
    </Pressable>
  );
}

// Лента на главной
export function DealsRow({ deals }: { deals: Deal[] }) {
  const { width } = useWindowDimensions();
  const [slide, setSlide] = useState(0);
  const w = deals.length > 1 ? (width - 40) * 0.9 : width - 40;
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 12} decelerationRate="fast" style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setSlide(Math.min(deals.length - 1, Math.round(e.nativeEvent.contentOffset.x / (w + 12))))} scrollEventThrottle={32}>
        {deals.map(d => <DealCard key={d.id} d={d} width={w} />)}
      </ScrollView>
      {deals.length > 1 && <View style={st.dots}>{deals.map((d, i) => <View key={d.id} style={{ width: i === slide ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === slide ? INK : 'rgba(154,134,114,.4)' }} />)}</View>}
    </>
  );
}
const st = StyleSheet.create({ dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 } });
