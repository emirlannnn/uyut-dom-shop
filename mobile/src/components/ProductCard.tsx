import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ACC, INK, RED, useTheme } from '../theme';
import { cardKey, colorsOf, plural, type Product } from '../data';
import { useShop } from '../store';
import { Icon, ProductImage, SupLine, T } from './ui';
import { ColorSheet } from './Colors';
import { RatingLine } from '../screens/Reviews';

export function ProductCard({ p }: { p: Product }) {
  const t = useTheme();
  const nav = useNavigation<any>();
  const s = useShop();
  const r = s.retail(p), fav = s.favs.includes(p.id), sold = s.sold(p.id), many = colorsOf(p).length > 1, key = cardKey(p), inC = many ? s.inCart(p.id) : s.cart[key] || 0;
  const [pick, setPick] = useState(false); // несколько цветов: «+» открывает выбор
  return (
    <View style={{ flex: 1, backgroundColor: t.card, borderRadius: 16, paddingBottom: 12, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
      <Pressable onPress={() => nav.navigate('Product', { id: p.id })} accessibilityLabel={p.name} style={({ pressed }) => ({ gap: 6, flexGrow: 1, opacity: pressed ? 0.85 : 1 })}>
        <View style={{ marginBottom: 2 }}>
          <ProductImage p={p} radius={0} style={{ backgroundColor: t.ph }} />
          {p.disc ? <Tag text={`−${p.disc}%`} bg={RED} color="#fff" /> : s.isNew(p) ? <Tag text="Новинка" bg={ACC} color={INK} /> : sold > 5 ? <Tag text="Хит" bg={INK} color={ACC} /> : null}
        </View>
        <View style={{ paddingHorizontal: 12, gap: 6, flexGrow: 1 }}>
        <T m size={14} numberOfLines={2} style={{ lineHeight: 19, minHeight: 38 }}>{p.name}</T>
        <RatingLine pid={p.id} />
        <SupLine pid={p.id} />
        <View style={{ flexDirection: 'row', columnGap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
          {p.stock > 0 ? <T mute size={12}>в наличии {p.stock}</T> : <T size={12} color={RED}>нет в наличии</T>}
          {many && <T mute size={12}>· {colorsOf(p).length} {plural(colorsOf(p).length, 'цвет', 'цвета', 'цветов')}</T>}
          {!!sold && <T mute size={12}>· продано {sold}</T>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: 5, marginTop: 'auto' }}>
          <T xb size={16}>{s.money(r)}</T>
          {!!p.disc && <T mute size={12} numberOfLines={1} style={{ flexShrink: 1, textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>}
        </View>
        {!!p.whole && <T mute size={12}>от {s.settings.th} шт — {s.money(Math.min(p.whole, r))}</T>}
        </View>
      </Pressable>
      {/* «+» кладёт товар в корзину, дальше количество меняют прямо здесь */}
      {p.stock > 0 && !s.owner && <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: 1 }}>
        <View style={{ position: 'absolute', right: 8, bottom: 8, height: 44, borderRadius: 12, backgroundColor: RED, flexDirection: 'row', alignItems: 'center' }}>
          {many ? <Pressable onPress={() => setPick(true)} accessibilityRole="button" accessibilityLabel={'Выбрать цвет' + (inC ? `, в корзине ${inC} шт` : '')} style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            {inC ? <T b size={16} color="#fff">{inC}</T> : <Icon n="plus" size={20} color="#fff" sw={2.6} />}
          </Pressable> : <>
          {inC > 0 && <>
            <Pressable onPress={() => s.setCart(key, inC - 1)} accessibilityRole="button" accessibilityLabel="Убрать одну штуку" style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><T b size={22} color="#fff">−</T></Pressable>
            <T b size={15} color="#fff" style={{ minWidth: 18, textAlign: 'center' }} accessibilityLabel={`В корзине ${inC} шт`}>{inC}</T>
          </>}
          <Pressable onPress={() => { if (s.setCart(key, inC + 1) && !inC) s.toast('Добавлено в корзину'); }} accessibilityRole="button" accessibilityLabel={inC ? 'Добавить ещё' : 'Добавить в корзину'}
            style={{ width: inC ? 40 : 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon n="plus" size={inC ? 18 : 20} color="#fff" sw={2.6} /></Pressable>
          </>}
        </View>
      </View>}
      {many && <ColorSheet p={pick ? p : null} onClose={() => setPick(false)} />}
      <Pressable onPress={() => s.toggleFav(p.id)} accessibilityLabel="В избранное" hitSlop={6}
        style={{ position: 'absolute', top: 8, right: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.92)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon n="heart" size={18} color={RED} fill={fav ? RED : 'none'} />
      </Pressable>
    </View>
  );
}
function Tag({ text, bg, color }: { text: string; bg: string; color: string }) {
  return <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: bg, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}><T b size={12} color={color}>{text}</T></View>;
}

// Сетка в два столбца
export function Grid({ items }: { items: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <ProductCard p={r[0]} />
          {r[1] ? <ProductCard p={r[1]} /> : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
