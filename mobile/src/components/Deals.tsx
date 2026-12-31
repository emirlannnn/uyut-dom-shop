// Акции: товары со скидкой, промокод на первый заказ и цена от N штук. Всё берётся из товаров
// и настроек магазина, поэтому раздел не пустеет, когда скидок на товары нет.
import React, { useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SvgXml } from 'react-native-svg';
import { ACC, GOLD, HOT, INK, TEAL } from '../theme';
import { type Product } from '../data';
import { useShop } from '../store';
import { firstOnly } from '../util';
import { Glyph, Grad, Icon, imgSource, Photo, T } from './ui';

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
const lampXml = (id: string) => `<svg viewBox="0 0 180 204" preserveAspectRatio="xMaxYMin slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M62 92h72l42 112H20z" fill="url(#${id})"/><path d="M98 -10v52" stroke="${INK}" stroke-width="2.5"/><circle cx="98" cy="91" r="11" fill="#fff"/><path d="M58 91a40 46 0 0 1 80 0z" fill="${INK}"/><path d="M91 38h14v8H91z" fill="${INK}"/></svg>`;
// лампа в акции качается так же, как в логотипе
function Lamp() {
  const swing = useRef(new Animated.Value(-1)).current;
  useEffect(() => {
    const to = (v: number) => Animated.timing(swing, { toValue: v, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([to(1), to(-1)]));
    a.start();
    return () => a.stop();
  }, []);
  const rotate = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] });
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, width: 180, height: 208, transformOrigin: '50% 0px', transform: [{ rotate }] }}><SvgXml xml={lampXml(useGid())} width={180} height={208} /></Animated.View>;
}
export function DealCard({ d, width }: { d: Deal; width: number }) {
  const s = useShop(), nav = useNavigation<any>(), tight = width < 300;
  const box = { width, minHeight: 208, overflow: 'hidden' as const, borderRadius: 26 };
  const text = { width: '55%' as const, minHeight: 208, paddingVertical: 20, paddingLeft: 18, paddingRight: 6, alignItems: 'flex-start' as const };
  const press = ({ pressed }: { pressed: boolean }) => [box, { opacity: pressed ? 0.8 : 1 }];
  if (d.k === 'promo') {
    const on = s.ck.promo === d.code;
    return (
      <Pressable disabled={s.owner} accessibilityRole="button" style={press}
        onPress={() => { s.setCk({ ...s.ck, promo: d.code }); s.toast(`Промокод ${d.code} применится при оформлении`); }}>
        <Grad c={GOLD} /><Lamp />
        <View style={text}>
          <T m size={14}>На первый заказ</T>
          <T h size={tight ? 40 : 46} style={{ marginTop: 2, marginBottom: 4 }}>−{d.pct}%</T>
          <T style={{ lineHeight: 20 }}>{on ? 'Скидка учтётся в заказе' : 'Нажмите, и скидка учтётся в заказе'}</T>
          <View style={{ marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: INK, borderRadius: 20, minHeight: 40, paddingHorizontal: 16 }}>
            {on && <Icon n="ok" size={18} color={ACC} />}<T b size={14} color="#fff">{d.code}</T>
          </View>
        </View>
      </Pressable>
    );
  }
  const { p } = d, src = imgSource(p), sale = d.k === 'sale';
  // фото на белой плитке: так хорошо выглядят и фото без фона, и обычные
  const pic = Math.min(180, width * 0.42);
  return (
    <Pressable accessibilityRole="button" onPress={() => nav.navigate('Product', { id: p.id })} style={press}>
      <Grad c={sale ? HOT : TEAL} />
      <View style={{ position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' }}>
        <View style={{ width: pic, height: pic, borderRadius: 22, backgroundColor: '#fff', padding: 6, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {src ? <Photo uri={src.uri} /> : <Glyph cat={p.cat} size={pic * 0.7} />}
        </View>
      </View>
      <View style={text}>
        <T m size={14} color="#fff">{sale ? 'Скидка' : 'Оптовая цена'}</T>
        {sale ? <T h size={tight ? 40 : 46} color="#fff" style={{ marginTop: 2, marginBottom: 4 }}>−{p.disc}%</T>
          : <T h size={tight ? 21 : 24} color="#fff" style={{ marginTop: 4, marginBottom: 6 }}>От {s.settings.th} штук дешевле</T>}
        <T color="#fff" numberOfLines={2} style={{ lineHeight: 20 }}>{p.name}</T>
        <View style={{ marginTop: 'auto', paddingTop: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}>
          <T xb size={20} color="#fff">{s.money(sale ? s.retail(p) : p.whole)}</T>
          <T size={14} color="#fff" style={{ textDecorationLine: 'line-through' }}>{s.money(sale ? p.price : s.retail(p))}</T>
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
      {deals.length > 1 && <View style={st.dots}>{deals.map((d, i) => <View key={d.id} style={{ width: i === slide ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === slide ? INK : '#CFCFCF' }} />)}</View>}
    </>
  );
}
const st = StyleSheet.create({ dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 } });
