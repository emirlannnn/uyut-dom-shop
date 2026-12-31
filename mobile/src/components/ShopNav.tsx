// Верх страницы товара: строка поиска, под ней «Каталог» и разделы. Шторка каталога открывается поверх товара.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, HOT, SUN, useTheme } from '../theme';
import { CATS, plural } from '../data';
import { EMPTY_F, useShop } from '../store';
import { useDeals } from './Deals';
import { Btn, CatPic, Chip, Chips, Corners, Grad, Icon, IconBtn, Sheet, T } from './ui';

// назад, поиск и то, что передали справа. Не уезжает при прокрутке
export function SearchBar({ right, noBack }: { right?: React.ReactNode; noBack?: boolean }) {
  const t = useTheme(), ins = useSafeAreaInsets(), nav = useNavigation<any>();
  return (
    <View style={{ backgroundColor: ACC, zIndex: 1, paddingTop: ins.top + 6, paddingBottom: 8, paddingLeft: noBack ? 20 : 10, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Corners />
      {!noBack && <IconBtn n="back" label="Назад" onPress={() => nav.goBack()} />}
      <Pressable onPress={() => nav.navigate('Search')} accessibilityRole="search" accessibilityLabel="Найти товар" style={{ flex: 1, height: 46, borderRadius: 16, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
        <Icon n="search" size={20} /><T mute size={16} numberOfLines={1} style={{ flex: 1 }}>Найти товар</T>
      </Pressable>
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

// Разделы плитками с фото: на вкладке «Каталог», в шторке и в поиске. id 'sale' — акции
export function CatTiles({ onPick }: { onPick: (id: string) => void }) {
  const s = useShop(), deals = useDeals().length;
  const [w, setW] = useState(0), tw = Math.floor((w - 20) / 3);
  const cnt = (n: number) => `${n} ${plural(n, 'товар', 'товара', 'товаров')}`;
  const sale = s.products.filter(p => p.disc > 0 && p.stock > 0).length;
  const all = [...(deals ? [{ id: 'sale', n: 'Акции', d: sale ? cnt(sale) : 'Промокод, опт' }] : []), ...CATS.map(c => { const n = s.products.filter(p => p.cat === c.id).length; return { id: c.id, n: c.n, d: n ? cnt(n) : 'Пока пусто' }; })];
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {w > 0 && all.map(c => {
        const hot = c.id === 'sale', size = Math.min(84, tw - 14);
        return (
          <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" style={({ pressed }) => ({ width: tw, height: 146, borderRadius: 22, overflow: 'hidden', paddingTop: 12, paddingLeft: tw < 100 ? 9 : 12, opacity: pressed ? 0.8 : 1 })}>
            <Grad c={hot ? HOT : SUN} angle={hot ? 'd' : 'v'} />
            <View style={{ position: 'absolute', right: 5, bottom: 4 }}><CatPic id={c.id} size={size} /></View>
            <T xb size={tw < 100 ? 13 : 15} color={hot ? '#fff' : undefined} numberOfLines={1}>{c.n}</T><T size={12.5} mute={!hot} color={hot ? '#fff' : undefined} numberOfLines={1}>{c.d}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

// cat — раздел открытого товара, он стоит первым
export function CatalogStrip({ cat }: { cat: string }) {
  const t = useTheme(), s = useShop(), nav = useNavigation<any>();
  const [open, setOpen] = useState(false);
  const go = (id?: string) => { setOpen(false); s.setF({ ...EMPTY_F, sale: id === 'sale', cats: id && id !== 'sale' ? [id] : [] }); nav.navigate('List'); };
  const cats = [...CATS].sort((a, b) => +(b.id === cat) - +(a.id === cat));
  return (
    <>
      <Chips style={{ marginHorizontal: 0, marginTop: 20, marginBottom: 10 }}>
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
