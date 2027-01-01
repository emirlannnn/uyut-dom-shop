// Акции: товары со скидкой и промокод на первый заказ. Оптовые цены — отдельный список (см. фильтр whole).
import React, { useEffect, useId, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SvgXml } from 'react-native-svg';
import { ACC, HOT, INK } from '../theme';
import { type Product } from '../data';
import { useShop } from '../store';
import { firstOnly } from '../util';
import { Glyph, Grad, Icon, imgSource, Photo, T } from './ui';

type Deal =
  | { k: 'sale'; id: string; p: Product }
  | { k: 'promo'; id: string; code: string; pct: number };

export function useDeals(): Deal[] {
  const s = useShop();
  const sale = s.products.filter(p => p.stock > 0 && p.disc > 0).sort((a, b) => b.disc - a.disc).slice(0, 4);
  // промокод показываем, только когда известно, что он сработает
  const promo = s.firstPromoAvailable && s.settingsReady ? s.promos.filter(firstOnly).slice(0, 1) : [];
  return [
    ...sale.map(p => ({ k: 'sale' as const, id: 's' + p.id, p })),
    ...promo.map(x => ({ k: 'promo' as const, id: 'c' + x.code, code: x.code, pct: x.pct })),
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
      <Pressable disabled={s.owner} accessibilityRole="button" style={st => [press(st), { backgroundColor: '#FFD151' }]}
        onPress={() => { s.setCk({ ...s.ck, promo: d.code }); s.toast(`Промокод ${d.code} применится при оформлении`); }}>
        <Lamp />
        <View style={text}>
          <T m size={14}>На первый заказ</T>
          <T h size={tight ? 40 : 46} style={{ marginTop: 2, marginBottom: 4 }}>−{d.pct}%</T>
          <T style={{ lineHeight: 20 }}>{on ? 'Промокод применён' : 'Применить промокод'}</T>
          <View style={{ marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: INK, borderRadius: 20, minHeight: 40, paddingHorizontal: 16 }}>
            {on && <Icon n="ok" size={18} color={ACC} />}<T b size={14} color="#fff">{d.code}</T>
          </View>
        </View>
      </Pressable>
    );
  }
  const { p } = d, src = imgSource(p);
  // фото на белой плитке: так хорошо выглядят и фото без фона, и обычные
  const pic = Math.min(180, width * 0.42);
  return (
    <Pressable accessibilityRole="button" onPress={() => nav.navigate('Product', { id: p.id })} style={press}>
      <Grad c={HOT} />
      <View style={{ position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' }}>
        <View style={{ width: pic, height: pic, borderRadius: 22, backgroundColor: '#fff', padding: 6, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {src ? <Photo uri={src.uri} /> : <Glyph cat={p.cat} size={pic * 0.7} />}
        </View>
      </View>
      <View style={text}>
        <T m size={14} color="#fff">Скидка</T>
        <T h size={tight ? 40 : 46} color="#fff" style={{ marginTop: 2, marginBottom: 4 }}>−{p.disc}%</T>
        <T color="#fff" numberOfLines={2} style={{ lineHeight: 20 }}>{p.name}</T>
        <View style={{ marginTop: 'auto', paddingTop: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}>
          <T xb size={20} color="#fff">{s.money(s.retail(p))}</T>
          <T size={14} color="#fff" style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>
        </View>
      </View>
    </Pressable>
  );
}
