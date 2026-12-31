import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ACC, INK, RED, WARN, useTheme } from '../theme';
import { cardKey, colorsOf, type Product } from '../data';
import { useShop } from '../store';
import { Icon, Price, ProductImage, SupLine, T } from './ui';
import { ColorSheet } from './Colors';
import { RatingLine } from '../screens/Reviews';

// push — открыть новый экран поверх текущего товара, а не заменить его
export function ProductCard({ p, push }: { p: Product; push?: boolean }) {
  const nav = useNavigation<any>();
  const s = useShop(), t = useTheme();
  const r = s.retail(p), fav = s.favs.includes(p.id), sold = s.sold(p.id), many = colorsOf(p).length > 1, key = cardKey(p), inC = many ? s.inCart(p.id) : s.cart[key] || 0;
  const [pick, setPick] = useState(false); // несколько цветов: «+» открывает выбор
  return (
    <View style={{ flex: 1, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 4, overflow: 'hidden' }}>
      <Pressable onPress={() => (push ? nav.push('Product', { id: p.id }) : nav.navigate('Product', { id: p.id }))} accessibilityLabel={p.name} style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}>
        <View style={{ marginBottom: 10 }}>
          <ProductImage p={p} style={p.stock > 0 ? undefined : { opacity: 0.55 }} />
          {p.disc ? <Tag text={`−${p.disc}%`} bg={RED} color="#fff" /> : s.isNew(p) ? <Tag text="Новинка" bg={ACC} color={INK} /> : sold > 5 ? <Tag text="Хит" bg={INK} color="#fff" /> : null}
        </View>
        <View style={{ paddingHorizontal: 12, paddingBottom: 14 }}>
        <T m numberOfLines={2} style={{ lineHeight: 20, minHeight: 40 }}>{p.name}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 7, marginTop: 6 }}>
          <Price v={r} size={26} color={p.disc ? RED : undefined} />
          {!!p.disc && <T mute size={14} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>}
        </View>
        {!!p.whole && p.whole < r && <T mute size={14} style={{ marginTop: 2 }}>от {s.settings.th} шт <T xb size={14}>{s.money(p.whole)}</T></T>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, marginTop: 4 }}>
          <RatingLine pid={p.id} />
          {!(p.stock > 0) ? <T m size={13} color={RED}>нет в наличии</T> : s.owner ? <T mute size={13}>в наличии {p.stock}</T> : p.stock < 10 ? <T m size={13} color={WARN}>осталось {p.stock}</T> : null}
        </View>
        <SupLine pid={p.id} />
        </View>
      </Pressable>
      {/* «+» кладёт товар в корзину, дальше количество меняют прямо здесь */}
      {p.stock > 0 && !s.owner && <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: 1 }}>
        <View style={{ position: 'absolute', right: 8, bottom: 8, height: 44, borderRadius: 22, backgroundColor: many && inC ? RED : inC ? '#fff' : INK, flexDirection: 'row', alignItems: 'center' }}>
          {many ? <Pressable onPress={() => setPick(true)} accessibilityRole="button" accessibilityLabel={'Выбрать цвет' + (inC ? `, в корзине ${inC} шт` : '')} style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            {inC ? <T b size={16} color="#fff">{inC}</T> : <Icon n="plus" size={22} color="#fff" sw={2} />}
          </Pressable> : <>
          {inC > 0 && <>
            <Pressable onPress={() => s.setCart(key, inC - 1)} accessibilityRole="button" accessibilityLabel="Убрать одну штуку" style={{ width: 42, height: 44, alignItems: 'center', justifyContent: 'center' }}><T b size={22}>−</T></Pressable>
            <T b size={15} style={{ minWidth: 18, textAlign: 'center' }} accessibilityLabel={`В корзине ${inC} шт`}>{inC}</T>
          </>}
          <Pressable onPress={() => { if (s.setCart(key, inC + 1) && !inC) s.toast('Добавлено в корзину'); }} accessibilityRole="button" accessibilityLabel={inC ? 'Добавить ещё' : 'Добавить в корзину'}
            style={{ width: inC ? 42 : 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon n="plus" size={inC ? 18 : 22} color={inC ? INK : '#fff'} sw={2} /></Pressable>
          </>}
        </View>
      </View>}
      {many && <ColorSheet p={pick ? p : null} onClose={() => setPick(false)} />}
      <Pressable onPress={() => s.toggleFav(p.id)} accessibilityLabel="В избранное" hitSlop={6}
        style={{ position: 'absolute', top: 6, right: 6, width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <Icon n="heart" size={20} color={fav ? RED : INK} fill={fav ? RED : 'none'} />
      </Pressable>
    </View>
  );
}
function Tag({ text, bg, color }: { text: string; bg: string; color: string }) {
  return <View style={{ position: 'absolute', top: 0, left: 0, backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 5 }}><T xb size={13} color={color}>{text}</T></View>;
}

// Сетка в два столбца
export function Grid({ items, push }: { items: Product[]; push?: boolean }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <ProductCard p={r[0]} push={push} />
          {r[1] ? <ProductCard p={r[1]} push={push} /> : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
