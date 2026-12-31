// Верх страницы товара: строка поиска, под ней «Каталог» и разделы. Шторка каталога открывается поверх товара.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, useTheme } from '../theme';
import { CATS, plural } from '../data';
import { EMPTY_F, useShop } from '../store';
import { Btn, Chip, Chips, Glyph, Icon, IconBtn, Sheet, T } from './ui';

// назад, поиск и то, что передали справа. Не уезжает при прокрутке
export function SearchBar({ right }: { right?: React.ReactNode }) {
  const t = useTheme(), ins = useSafeAreaInsets(), nav = useNavigation<any>();
  return (
    <View style={{ backgroundColor: t.bg, paddingTop: ins.top + 6, paddingBottom: 6, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <IconBtn n="back" label="Назад" onPress={() => nav.goBack()} />
      <Pressable onPress={() => nav.navigate('Search')} accessibilityRole="search" accessibilityLabel="Найти товар" style={{ flex: 1, height: 46, borderRadius: 23, backgroundColor: t.tile, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
        <Icon n="search" size={20} /><T mute size={16} numberOfLines={1} style={{ flex: 1 }}>Найти товар</T>
      </Pressable>
      {right}
    </View>
  );
}

// Разделы плитками: в шторке «Каталог» и на экране поиска
export function CatTiles({ onPick }: { onPick: (id: string) => void }) {
  const t = useTheme(), s = useShop();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
      {CATS.map(c => {
        const n = s.products.filter(p => p.cat === c.id).length;
        return (
          <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" style={{ width: '48.5%', backgroundColor: t.tile, padding: 12, gap: 6 }}>
            <Glyph cat={c.id} size={46} />
            <View><T m size={16} numberOfLines={1}>{c.n}</T><T mute size={13}>{n ? `${n} ${plural(n, 'товар', 'товара', 'товаров')}` : 'Пока пусто'}</T></View>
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
  const go = (id?: string) => { setOpen(false); s.setF({ ...EMPTY_F, cats: id ? [id] : [] }); nav.navigate('List'); };
  const cats = [...CATS].sort((a, b) => +(b.id === cat) - +(a.id === cat));
  return (
    <>
      <Chips style={{ marginHorizontal: 0, marginTop: 4, marginBottom: 10 }}>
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
