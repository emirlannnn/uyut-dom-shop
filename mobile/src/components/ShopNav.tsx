// Верх страницы товара: строка поиска, под ней «Каталог» и разделы. Шторка каталога открывается поверх товара.
import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, GUT, tint, useTheme } from '../theme';
import { plural } from '../data';
import { EMPTY_F, useShop } from '../store';
import { useDeals } from './Deals';
import { Btn, CatPic, Chip, Chips, Icon, IconBtn, Sheet, T } from './ui';

// Поле поиска в шапке: открывает экран поиска
export function SearchBox() {
  const t = useTheme(), nav = useNavigation<any>();
  return (
    <Pressable onPress={() => nav.navigate('Search')} accessibilityRole="search" accessibilityLabel="Найти товар" style={{ flex: 1, height: 46, borderRadius: 13, backgroundColor: t.tile, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 }}>
      <Icon n="search" size={21} color={t.mute} /><T mute numberOfLines={1} style={{ flex: 1 }}>Найти товар</T>
    </Pressable>
  );
}
// Шапка: назад или логотип, поиск и то, что передали справа. Не уезжает при прокрутке
export function SearchBar({ right, noBack, logo }: { right?: React.ReactNode; noBack?: boolean; logo?: React.ReactNode }) {
  const t = useTheme(), ins = useSafeAreaInsets(), nav = useNavigation<any>();
  return (
    <View style={{ backgroundColor: t.bg, zIndex: 1, paddingTop: ins.top + 4, paddingBottom: 6, paddingLeft: noBack ? GUT : 6, paddingRight: right ? 6 : GUT, flexDirection: 'row', alignItems: 'center', gap: logo ? 10 : 4, borderBottomWidth: logo ? 1 : 0, borderColor: t.line }}>
      {logo}
      {!noBack && <IconBtn n="back" label="Назад" onPress={() => nav.goBack()} />}
      <SearchBox />
      {right}
    </View>
  );
}

// Избранное: сердечко в шапке, на нём число товаров
export function FavBtn() {
  const s = useShop(), nav = useNavigation<any>(), n = s.favs.filter(s.P).length;
  if (s.owner) return null;
  return <IconBtn n="heart" label={'Избранное' + (n ? `, ${n}` : '')} badge={n || undefined} onPress={() => nav.navigate('Favs')} />;
}

// Разделы плитками: на вкладке «Каталог», в шторке и в поиске. Пустые разделы не показываем.
// Сверху широкая плитка: 'sale' — акции, 'whole' — оптовые цены
export function CatTiles({ onPick }: { onPick: (id: string) => void }) {
  const s = useShop(), t = useTheme(), deals = useDeals().length > 0, opt = s.products.some(s.availableWholesale), cats = s.sections();
  const tile = (pressed: boolean) => ({ borderRadius: 14, opacity: pressed ? 0.8 : 1 });
  return (
    <View style={{ gap: 10 }}>
      {(deals || opt) && <Pressable onPress={() => onPick(deals ? 'sale' : 'whole')} accessibilityRole="button" style={({ pressed }) => ({ ...tile(pressed), backgroundColor: '#FFE399', minHeight: 52, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' })}>
        <T b>{deals ? 'Акции' : 'Оптовые цены'}</T><Icon n="chev" size={19} />
      </Pressable>}
      {pairs(cats).map(r => (
        <View key={r[0].id} style={{ flexDirection: 'row', gap: 10 }}>
          {r.map(c => {
            const n = s.products.filter(p => p.cat === c.id).length;
            return (
              <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" style={({ pressed }) => ({ ...tile(pressed), flex: 1, height: 88, backgroundColor: tint(c.id), overflow: 'hidden', justifyContent: 'center', paddingLeft: 12 })}>
                <View style={{ position: 'absolute', right: -6, bottom: 2 }}><CatPic id={c.id} size={66} /></View>
                <T b numberOfLines={1}>{c.n}</T><T size={13} color={t.mute}>{n} {plural(n, 'товар', 'товара', 'товаров')}</T>
              </Pressable>
            );
          })}
          {r.length < 2 && cats.length > 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
const pairs = <X,>(a: X[]) => a.reduce<X[][]>((r, x, i) => { if (i % 2) r[r.length - 1].push(x); else r.push([x]); return r; }, []);

// Разделы на главной, под новинками
export function Aisles({ onPick }: { onPick: (id: string) => void }) {
  const cats = useShop().sections(), { width } = useWindowDimensions(), tight = width <= 370;
  return (
    <View style={{ gap: 10 }}>
      {pairs(cats).map(r => (
        <View key={r[0].id} style={{ flexDirection: 'row', gap: 10 }}>
          {r.map(c => (
            <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, minHeight: tight ? 56 : 66, borderRadius: 14, backgroundColor: tint(c.id), flexDirection: 'row', alignItems: 'center', gap: tight ? 3 : 6, paddingLeft: 5, paddingRight: 10, opacity: pressed ? 0.8 : 1 })}>
              <CatPic id={c.id} size={tight ? 32 : Math.max(40, Math.min(56, width * 0.12))} /><T b size={tight ? 13 : 15} numberOfLines={1} style={{ flex: 1 }}>{c.n}</T><Icon n="chev" size={tight ? 14 : 17} sw={2} />
            </Pressable>
          ))}
          {r.length < 2 && cats.length > 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}
// Условие списка по плитке: раздел, акции, оптовые цены, новинки или всё
export const filterBy = (id?: string) => ({ ...EMPTY_F, sale: id === 'sale', whole: id === 'whole', neu: id === 'neu', cats: id && !['sale', 'whole', 'neu', 'all'].includes(id) ? [id] : [] });

// cat — раздел открытого товара, он стоит первым
export function CatalogStrip({ cat }: { cat: string }) {
  const t = useTheme(), s = useShop(), nav = useNavigation<any>();
  const [open, setOpen] = useState(false);
  const go = (id?: string) => { setOpen(false); s.setF(filterBy(id)); nav.navigate('List'); };
  const cats = s.sections().sort((a, b) => +(b.id === cat) - +(a.id === cat));
  return (
    <>
      <Chips style={{ marginHorizontal: 0, marginTop: 6, marginBottom: 10 }}>
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={{ minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: t.ink, backgroundColor: t.card, paddingLeft: 13, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon n="shelf" hl={ACC} /><T b>Каталог</T>
        </Pressable>
        {cats.map(c => <Chip key={c.id} title={c.n} onPress={() => go(c.id)} />)}
      </Chips>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Каталог">
        <CatTiles onPick={go} />
        <Btn kind="ghost" title="Все товары" onPress={() => go()} />
      </Sheet>
    </>
  );
}
