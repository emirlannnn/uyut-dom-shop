import React from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ACC, INK, RED, SHADOW, useTheme } from '../theme';
import type { Product } from '../data';
import { useShop } from '../store';
import { Icon, ProductImage, SupLine, T } from './ui';
import { RatingLine } from '../screens/Reviews';

export function ProductCard({ p }: { p: Product }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const s = useShop();
  const r = s.retail(p), fav = s.favs.includes(p.id), sold = s.sold(p.id), inC = s.cart[p.id] || 0;
  return (
    <View style={{ flex: 1, backgroundColor: t.card, borderRadius: 24, padding: 8, paddingBottom: 12, ...SHADOW }}>
      <Pressable onPress={() => nav.navigate('Product', { id: p.id })} accessibilityLabel={p.name} style={({ pressed }) => ({ gap: 6, flexGrow: 1, opacity: pressed ? 0.85 : 1 })}>
        <View style={{ marginBottom: 2 }}>
          <ProductImage p={p} radius={18} style={{ backgroundColor: t.ph }} />
          {p.disc ? <Tag text={`−${p.disc}%`} bg={RED} color="#fff" /> : s.isNew(p) ? <Tag text="Новинка" bg={ACC} color={INK} /> : sold > 5 ? <Tag text="Хит" bg={INK} color={ACC} /> : null}
        </View>
        <View style={{ paddingHorizontal: 4, gap: 6, flexGrow: 1 }}>
        <T b size={14} numberOfLines={2} style={{ lineHeight: 19, minHeight: 38 }}>{p.name}</T>
        <RatingLine pid={p.id} />
        <SupLine pid={p.id} />
        <View style={{ flexDirection: 'row', columnGap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
          {p.stock > 0 ? <T mute size={12}>в наличии {p.stock}</T> : <T size={12} color={RED}>нет в наличии</T>}
          {!!sold && <T mute size={12}>· продано {sold}</T>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6, marginTop: 'auto' }}>
          <T xb size={17}>{s.money(r)}</T>
          {!!p.disc && <T mute size={13} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>}
        </View>
        {!!p.whole && <T mute size={12}>от {s.settings.th} шт — {s.money(Math.min(p.whole, r))}</T>}
        </View>
      </Pressable>
      {/* «+» кладёт товар в корзину; когда он уже там — показывает количество */}
      {p.stock > 0 && !s.owner && <View pointerEvents="box-none" style={{ position: 'absolute', top: 8, left: 8, right: 8, aspectRatio: 1 }}>
        <Pressable onPress={() => { if (s.setCart(p.id, inC + 1)) s.toast('Добавлено в корзину'); }} accessibilityRole="button" accessibilityLabel={inC ? `В корзине ${inC} шт, добавить ещё` : 'Добавить в корзину'}
          style={({ pressed }) => ({ position: 'absolute', right: 8, bottom: 8, width: 44, height: 44, borderRadius: 14, backgroundColor: inC ? ACC : RED, alignItems: 'center', justifyContent: 'center', shadowColor: inC ? ACC : RED, shadowOpacity: 0.4, shadowRadius: 7, shadowOffset: { width: 0, height: 6 }, elevation: 3, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
          {inC ? <T xb size={16} color={INK}>{inC}</T> : <Icon n="plus" size={20} color="#fff" sw={2.6} />}
        </Pressable>
      </View>}
      <Pressable onPress={() => s.toggleFav(p.id)} accessibilityLabel="В избранное" hitSlop={6}
        style={{ position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.92)', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
        <Icon n="heart" size={18} color={RED} fill={fav ? RED : 'none'} />
      </Pressable>
    </View>
  );
}
function Tag({ text, bg, color }: { text: string; bg: string; color: string }) {
  return <View style={{ position: 'absolute', top: 6, left: 6, backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><T b size={12} color={color}>{text}</T></View>;
}

// Сетка в два столбца
export function Grid({ items }: { items: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 14 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
          <ProductCard p={r[0]} />
          {r[1] ? <ProductCard p={r[1]} /> : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
