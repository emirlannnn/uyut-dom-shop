// Верх страницы товара: строка поиска, под ней «Каталог» и разделы. Шторка каталога открывается поверх товара.
import React, { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, GUT, HEAD, HOT, SUN, useTheme } from '../theme';
import { CATS, plural } from '../data';
import { EMPTY_F, useShop } from '../store';
import { useDeals } from './Deals';
import { Btn, CatPic, Chip, Chips, Corners, Grad, Head, Icon, IconBtn, Sheet, T } from './ui';

// Поле поиска в шапке: открывает экран поиска
export function SearchBox() {
  const t = useTheme(), nav = useNavigation<any>();
  return (
    <Pressable onPress={() => nav.navigate('Search')} accessibilityRole="search" accessibilityLabel="Найти товар" style={{ flex: 1, height: 46, borderRadius: 14, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 }}>
      <Icon n="search" size={21} color={t.mute} /><T mute numberOfLines={1} style={{ flex: 1 }}>Найти товар</T>
    </Pressable>
  );
}
// Шапка товара: назад, поиск и то, что передали справа. Не уезжает при прокрутке
export function SearchBar({ right }: { right?: React.ReactNode }) {
  const ins = useSafeAreaInsets(), nav = useNavigation<any>();
  return (
    <>
      <View style={{ height: ins.top, backgroundColor: HEAD[0] }} />
      <Head style={{ paddingLeft: 6, paddingRight: right ? 6 : GUT, gap: 4 }}><IconBtn n="back" label="Назад" onPress={() => nav.goBack()} /><SearchBox />{right}</Head>
    </>
  );
}
// Страница с поиском: верхняя строка уезжает при прокрутке, поиск остаётся
export function SearchPage({ top, children }: { top: React.ReactNode; children: React.ReactNode }) {
  const t = useTheme(), ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ height: ins.top, backgroundColor: HEAD[0], zIndex: 2 }} />
      <ScrollView stickyHeaderIndices={[1]} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingHorizontal: GUT }}>
          {/* жёлтое над шапкой, когда экран оттягивают вниз */}
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -600, height: 601, backgroundColor: HEAD[0] }} />
          <Grad c={[HEAD[0], '#FFCC3C']} angle="v" />{top}
        </View>
        {/* Закреплённый блок без своих отступов: на телефоне ScrollView переносит его стиль на обёртку, и жёлтый фон с уголками сжимался до ширины поиска */}
        <View style={{ zIndex: 1 }}>
          <View style={{ flexDirection: 'row', paddingHorizontal: GUT, paddingTop: 6, paddingBottom: 10 }}><Grad c={['#FFCC3C', ACC]} angle="v" /><Corners /><SearchBox /></View>
        </View>
        <View style={{ paddingHorizontal: GUT, paddingTop: 20 }}>{children}</View>
      </ScrollView>
    </View>
  );
}

// Избранное: сердечко в шапке, на нём число товаров
export function FavBtn() {
  const s = useShop(), nav = useNavigation<any>(), n = s.favs.filter(s.P).length;
  if (s.owner) return null;
  return <IconBtn n="heart" label={'Избранное' + (n ? `, ${n}` : '')} badge={n || undefined} onPress={() => nav.navigate('Favs')} />;
}

// по n в ряд, пустые места в конце заполняет null
const rows = <X,>(a: X[], n: number) => a.reduce<(X | null)[][]>((r, x, i) => { if (!(i % n)) r.push(Array(n).fill(null)); r[r.length - 1][i % n] = x; return r; }, []);

// Разделы плитками: на вкладке «Каталог», в шторке и в поиске. Здесь все разделы, даже пустые: так просил владелец.
// Первая плитка — акции, внизу строка «Оптовые цены»
export function CatTiles({ onPick }: { onPick: (id: string) => void }) {
  const s = useShop(), { width } = useWindowDimensions(), tight = width <= 350, cols = width >= 600 ? 4 : 3;
  const pic = Math.min(150, (width - GUT * 2 - 10 * (cols - 1)) / cols - 12); // почти во всю ширину плитки
  const deals = useDeals().length > 0, opt = s.products.some(s.availableWholesale), th = s.settings.th;
  const a = [...(deals ? [{ id: 'sale', n: 'Акции' }] : []), ...CATS];
  return (
    <View style={{ gap: 10 }}>
      {rows(a, cols).map((r, k) => (
        <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
          {r.map((c, i) => c ? (
            <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, height: tight ? 118 : 134, borderRadius: 22, overflow: 'hidden', paddingHorizontal: tight ? 8 : 12, paddingVertical: 11, opacity: pressed ? 0.8 : 1 })}>
              <Grad c={c.id === 'sale' ? HOT : SUN} angle={c.id === 'sale' ? 'd' : 'v'} />
              <View style={{ position: 'absolute', right: 6, bottom: 8 }}><CatPic id={c.id} size={pic} /></View>
              <T xb size={tight ? 12 : 15} color={c.id === 'sale' ? '#fff' : undefined} numberOfLines={2} style={{ lineHeight: tight ? 16 : 18, letterSpacing: -0.3 }}>{c.n}</T>
            </Pressable>
          ) : <View key={i} style={{ flex: 1, paddingHorizontal: tight ? 8 : 12 }} />)}
        </View>
      ))}
      {opt && <Pressable onPress={() => onPick('whole')} accessibilityRole="button" style={({ pressed }) => ({ borderRadius: 22, backgroundColor: '#E3F3EA', minHeight: 62, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.8 : 1 })}>
        <Icon n="tag" /><View style={{ flex: 1 }}><T b size={16}>Оптовые цены</T><T size={14} color="#35574A">От {th} {plural(th, 'штуки', 'штук', 'штук')} дешевле</T></View><Icon n="chev" size={20} />
      </Pressable>}
    </View>
  );
}

// Разделы на главной, под новинками. В последнем ряду не оставляем одну плитку
export function Aisles({ onPick }: { onPick: (id: string) => void }) {
  const cats = useShop().sections(), n = cats.length, { width } = useWindowDimensions(), cols = n < 5 ? n : n % 4 && n % 4 < 3 ? 3 : 4;
  const h = Math.max(66, Math.min(112, width * 0.2));
  return (
    <View style={{ gap: 14 }}>
      {rows(cats, cols || 1).map((r, k) => (
        <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
          {r.map((c, i) => c ? (
            <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, opacity: pressed ? 0.8 : 1 })}>
              <View style={{ alignSelf: 'stretch', height: h, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}><Grad c={['#FFF3CC', '#FFE28A']} angle="v" /><CatPic id={c.id} size={Math.min(h * 1.18, (width - GUT * 2 - 10 * (cols - 1)) / cols - 10)} /></View>
              <T m size={width <= 350 ? 12 : 13} numberOfLines={2} style={{ textAlign: 'center', lineHeight: 16 }}>{c.n}</T>
            </Pressable>
          ) : <View key={i} style={{ flex: 1 }} />)}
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
