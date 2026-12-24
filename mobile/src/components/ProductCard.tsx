import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { INK, RED, WARN } from '../theme';
import { cardKey, colorsOf, type Product } from '../data';
import { useShop } from '../store';
import { Icon, PriceTag, ProductImage, SupLine, T } from './ui';
import { ColorSheet } from './Colors';
import { RatingLine } from '../screens/Reviews';

export function ProductCard({ p }: { p: Product }) {
  const nav = useNavigation<any>();
  const s = useShop();
  const r = s.retail(p), fav = s.favs.includes(p.id), sold = s.sold(p.id), many = colorsOf(p).length > 1, key = cardKey(p), inC = many ? s.inCart(p.id) : s.cart[key] || 0;
  const [pick, setPick] = useState(false); // несколько цветов: «+» открывает выбор
  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => nav.navigate('Product', { id: p.id })} accessibilityLabel={p.name} style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}>
        <View style={{ marginBottom: 10 }}>
          <ProductImage p={p} style={p.stock > 0 ? undefined : { opacity: 0.55 }} />
          {p.disc ? <Tag text={`−${p.disc}%`} bg={RED} color="#fff" /> : s.isNew(p) ? <Tag text="Новинка" bg="#fff" color={INK} /> : sold > 5 ? <Tag text="Хит" bg={INK} color="#fff" /> : null}
        </View>
        {/* сначала цена: по ней сравнивают товары */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7, rowGap: 2, minHeight: 28 }}>
          {p.disc ? <><PriceTag>{s.money(r)}</PriceTag><T mute size={14} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T></> : <T xb size={18}>{s.money(r)}</T>}
        </View>
        <T numberOfLines={2} style={{ lineHeight: 20, marginTop: 4 }}>{p.name}</T>
        {!!p.whole && <T size={13} style={{ marginTop: 3 }}>от {s.settings.th} шт по <T b size={13}>{s.money(Math.min(p.whole, r))}</T></T>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, marginTop: 4 }}>
          <RatingLine pid={p.id} />
          {!(p.stock > 0) ? <T m size={13} color={RED}>нет в наличии</T> : s.owner ? <T mute size={13}>в наличии {p.stock}</T> : p.stock < 10 ? <T m size={13} color={WARN}>осталось {p.stock}</T> : null}
        </View>
        <SupLine pid={p.id} />
      </Pressable>
      {/* «+» кладёт товар в корзину, дальше количество меняют прямо здесь */}
      {p.stock > 0 && !s.owner && <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: 1 }}>
        <View style={{ position: 'absolute', right: 8, bottom: 8, height: 46, borderRadius: 14, backgroundColor: many && inC ? INK : RED, flexDirection: 'row', alignItems: 'center' }}>
          {many ? <Pressable onPress={() => setPick(true)} accessibilityRole="button" accessibilityLabel={'Выбрать цвет' + (inC ? `, в корзине ${inC} шт` : '')} style={{ minWidth: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
            {inC ? <T b size={16} color="#fff">{inC}</T> : <Icon n="plus" size={20} color="#fff" sw={2.6} />}
          </Pressable> : <>
          {inC > 0 && <>
            <Pressable onPress={() => s.setCart(key, inC - 1)} accessibilityRole="button" accessibilityLabel="Убрать одну штуку" style={{ width: 42, height: 46, alignItems: 'center', justifyContent: 'center' }}><T b size={22} color="#fff">−</T></Pressable>
            <T b size={15} color="#fff" style={{ minWidth: 18, textAlign: 'center' }} accessibilityLabel={`В корзине ${inC} шт`}>{inC}</T>
          </>}
          <Pressable onPress={() => { if (s.setCart(key, inC + 1) && !inC) s.toast('Добавлено в корзину'); }} accessibilityRole="button" accessibilityLabel={inC ? 'Добавить ещё' : 'Добавить в корзину'}
            style={{ width: inC ? 42 : 46, height: 46, alignItems: 'center', justifyContent: 'center' }}><Icon n="plus" size={inC ? 18 : 20} color="#fff" sw={2.6} /></Pressable>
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
  return <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}><T b size={13} color={color}>{text}</T></View>;
}

// Сетка в два столбца
export function Grid({ items }: { items: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 26 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <ProductCard p={r[0]} />
          {r[1] ? <ProductCard p={r[1]} /> : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
