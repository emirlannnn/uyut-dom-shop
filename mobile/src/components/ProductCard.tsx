import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { INK, OK, RED, WARN, useTheme } from '../theme';
import { cardKey, colorsOf, type Product } from '../data';
import { EMPTY_F, useShop } from '../store';
import { Icon, Price, ProductImage, Sec, SupLine, T } from './ui';
import { ColorSheet } from './Colors';
import { RatingLine } from '../screens/Reviews';

// push — открыть новый экран поверх текущего товара, а не заменить его. whole — список «Оптовые цены»
export function ProductCard({ p, push, whole }: { p: Product; push?: boolean; whole?: boolean }) {
  const nav = useNavigation<any>();
  const s = useShop(), t = useTheme();
  const r = s.retail(p), fav = s.favs.includes(p.id), sold = s.sold(p.id), many = colorsOf(p).length > 1, key = cardKey(p), inC = many ? s.inCart(p.id) : s.cart[key] || 0;
  const w = s.wholeOf(p), opt = s.availableWholesale(p), bulk = !!whole && opt, min = `от ${s.settings.th} шт.`;
  const [stT, stC] = !(p.stock > 0) ? ['Нет в наличии', RED] : !s.owner && p.stock < 10 ? [`Осталось ${p.stock} шт`, WARN] : ['В наличии' + (s.owner ? ` ${p.stock} шт` : ''), '#2E7D3A'];
  const open = () => (push ? nav.push('Product', { id: p.id }) : nav.navigate('Product', { id: p.id }));
  const [pick, setPick] = useState(false); // несколько цветов: «+» открывает выбор
  return (
    <View style={{ flex: 1, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 20, overflow: 'hidden' }}>
      <Pressable onPress={open} accessibilityLabel={`${p.name}, ${bulk ? s.money(w) + ' ' + min : s.money(r)}`} style={({ pressed }) => ({ flexGrow: 1, opacity: pressed ? 0.78 : 1 })}>
        <View style={{ marginBottom: 6 }}>
          <ProductImage p={p} plain style={{ opacity: p.stock > 0 ? 1 : 0.55 }} />
          {p.disc ? <Tag text={`−${p.disc}%`} bg={RED} /> : s.isNew(p) ? <Tag text="Новинка" bg={RED} /> : sold > 5 ? <Tag text="Хит" bg={INK} /> : null}
        </View>
        <View style={{ paddingHorizontal: 12, paddingBottom: 10, flexGrow: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: stC }} /><T b size={13} color={stC}>{stT}</T>
          </View>
          <T b numberOfLines={2} style={{ lineHeight: 20 }}>{p.name}</T>
          <RatingLine pid={p.id} />
          <SupLine pid={p.id} />
          {bulk ? <T mute size={13} style={{ marginTop: 6 }}>В розницу {s.money(r)}</T> : opt && <T mute size={13} style={{ marginTop: 6 }}><T b size={13} color="#116249">{s.money(w)}</T> {min}</T>}
          {/* цена внизу: у соседних карточек она на одной высоте */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 7, marginTop: 'auto', paddingTop: 10 }}>
            <Price v={bulk ? w : r} size={21} color={bulk ? OK : p.disc ? RED : undefined} />
            {bulk ? <T m size={12}>{min}</T> : !!p.disc && <T mute size={14} style={{ textDecorationLine: 'line-through' }}>{Math.round(p.price).toLocaleString('ru-RU')}</T>}
          </View>
        </View>
      </Pressable>
      {/* «В корзину» во всю ширину, дальше количество меняют прямо здесь */}
      {p.stock > 0 && !s.owner && <View style={{ margin: 10, marginTop: 0, height: 46, borderRadius: 13, backgroundColor: bulk ? RED : many && inC ? INK : inC ? t.tile : RED, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {bulk ? <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={'Выбрать: ' + p.name} style={wide}><T xb size={15} color="#fff">Выбрать</T><Icon n="chev" size={17} color="#fff" /></Pressable> : many ? <Pressable onPress={() => setPick(true)} accessibilityRole="button" accessibilityLabel={'Выбрать цвет' + (inC ? `, в корзине ${inC} шт` : '')} style={wide}>
          <T xb size={15} color="#fff" numberOfLines={1}>{inC ? `В корзине ${inC}` : 'Выбрать цвет'}</T>
        </Pressable> : inC ? <>
          <Pressable onPress={() => s.setCart(key, inC - 1)} accessibilityRole="button" accessibilityLabel="Убрать одну штуку" style={step}><T b size={22}>−</T></Pressable>
          <T b size={16} accessibilityLabel={`В корзине ${inC} шт`}>{inC}</T>
          <Pressable onPress={() => s.setCart(key, inC + 1)} accessibilityRole="button" accessibilityLabel="Добавить ещё" style={step}><T b size={22}>+</T></Pressable>
        </> : <Pressable onPress={() => { if (s.setCart(key, 1)) s.toast('Добавлено в корзину'); }} accessibilityRole="button" accessibilityLabel="Добавить в корзину" style={wide}>
          <T xb size={15} color="#fff">В корзину</T>
        </Pressable>}
      </View>}
      {many && <ColorSheet p={pick ? p : null} onClose={() => setPick(false)} />}
      <Pressable onPress={() => s.toggleFav(p.id)} accessibilityRole="button" accessibilityLabel={fav ? 'Удалить из избранного' : 'В избранное'} accessibilityState={{ selected: fav }} hitSlop={6}
        style={{ position: 'absolute', top: 6, right: 6, width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', boxShadow: '0 1px 5px rgba(33,23,4,.08)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon n="heart" size={20} color={fav ? RED : INK} fill={fav ? RED : 'none'} />
      </Pressable>
    </View>
  );
}
const wide = { flex: 1, height: 46, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' } as const, step = { width: 48, height: 46, alignItems: 'center', justifyContent: 'center' } as const;
function Tag({ text, bg }: { text: string; bg: string }) {
  return <View style={{ position: 'absolute', bottom: 7, left: 7, borderRadius: 9, backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 4 }}><T xb size={13} color="#fff">{text}</T></View>;
}

// Популярные товары под пустой корзиной и пустым избранным
export function Offer({ skip = [] }: { skip?: Product[] }) {
  const s = useShop(), nav = useNavigation<any>(), a = s.popular().filter(p => p.stock > 0 && !skip.includes(p)).slice(0, 4);
  return a.length ? <><Sec title="Популярное" more="Все" onMore={() => { s.setF(EMPTY_F); nav.navigate('List'); }} /><Grid items={a} /></> : null;
}

// Сетка в два столбца
export function Grid({ items, push, whole }: { items: Product[]; push?: boolean; whole?: boolean }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <ProductCard p={r[0]} push={push} whole={whole} />
          {r[1] ? <ProductCard p={r[1]} push={push} whole={whole} /> : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
