// Витрина: главная, список с фильтрами, поиск, карточка товара, избранное
import React, { useEffect, useRef, useState } from 'react';
import { ReviewsBlock, Stars } from './Reviews';
import { plural } from '../data';
import { Linking, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { HomeLogo } from '../components/HomeLogo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, COLL_BG, F, INK, OK, RED, SUN, useTheme } from '../theme';
import { CATS, catOf, colorsOf, keyOf, SHIP, STAT, type Product } from '../data';
import { countF, EMPTY_F, hit, useShop, type Filters } from '../store';
import { DealCard, DealsRow, useDeals } from '../components/Deals';
import { Grid, ProductCard } from '../components/ProductCard';
import { ReelButton, ReelsRow } from './Reels';
import {
  Bar, Btn, CatPic, Chip, Chips, Corners, Count, Empty, Foot, Grad, Icon, IconBtn, imgSource, Lbl, OptCard, OptLine, Overscroll, Price, Qty, Screen, Sec, Sheet, T, Field, type ScrollRef,
} from '../components/ui';
import { Gallery } from '../components/Gallery';
import { ColorChips } from '../components/Colors';
import { CatalogStrip, CatTiles, FavBtn, SearchBar } from '../components/ShopNav';

const hi = () => { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
// Пока товары загружаются, показываем пустые карточки, а не «товаров нет»
function Skeleton() {
  const t = useTheme();
  const one = <View style={{ flex: 1, paddingBottom: 14, gap: 10 }}><View style={{ aspectRatio: 1, borderRadius: 20, backgroundColor: t.tile }} /><View style={{ height: 14, borderRadius: 5, backgroundColor: t.tile }} /><View style={{ height: 14, borderRadius: 5, width: '50%', backgroundColor: t.tile }} /></View>;
  return <View accessibilityLabel="Загружаем товары" style={{ gap: 12, marginTop: 24 }}>{[0, 1].map(i => <View key={i} style={{ flexDirection: 'row', gap: 12 }}>{one}{one}</View>)}</View>;
}

export function Home({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const deals = useDeals();
  const neu = s.products.filter(s.isNew).sort((a, b) => b.created - a.created);
  const pop = [...s.products].sort((a, b) => s.sold(b.id) - s.sold(a.id) || +(b.stock > 0) - +(a.stock > 0));
  // пока товаров мало, «Новинки» и «Популярное» показали бы одно и то же
  const few = s.products.length <= 4;
  const catW = (width - 40 - 30) / 4;
  const open = (kind: string) => {
    const f: Filters = { ...EMPTY_F, cats: [], sale: kind === 'sale', neu: kind === 'neu' };
    if (kind.startsWith('cat:')) f.cats = [kind.slice(4)];
    s.setF(f); navigation.navigate('List');
  };
  // подборка видна, только когда в разделе хотя бы два товара с фото
  const colls = few ? [] : COLLS.map(([title, cat]) => ({ title, cat, a: pop.filter(p => p.cat === cat && p.stock > 0 && imgSource(p)).slice(0, 6) })).filter(x => x.a.length > 1);
  const coll = (i: number) => colls[i] && <Coll title={colls[i].title} items={colls[i].a} bg={COLL_BG[i]} onMore={() => open('cat:' + colls[i].cat)} />;
  const u = s.session && s.session.role === 'user' ? s.profile : null;
  const ao = u ? [...s.orders].sort((a, b) => b.date - a.date).find(o => !['done', 'cancel'].includes(o.status)) : null;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ height: ins.top, backgroundColor: ACC }} />
      {/* логотип уезжает при прокрутке, поиск остаётся сверху */}
      <ScrollView stickyHeaderIndices={[1]} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ backgroundColor: ACC, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 20, paddingRight: 10, minHeight: 92 }}>
          <Overscroll />
          <HomeLogo edge />
          <View style={{ flex: 1, alignItems: 'flex-end' }}>{u && !!u.name && <><T size={13}>{hi()}</T><T xb size={17} numberOfLines={1}>{u.name}</T></>}</View>
          <FavBtn />
        </View>
        <View style={{ backgroundColor: ACC, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 10 }}>
          <Corners />
          <Pressable onPress={() => navigation.navigate('Search')} accessibilityRole="search" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 16, height: 50, paddingHorizontal: 16 }}>
            <Icon n="search" /><T mute size={16} style={{ flex: 1 }}>Найти товар</T>
          </Pressable>
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
          {ao && <Pressable onPress={() => navigation.navigate('MyOrders')} accessibilityRole="button" style={{ marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: t.line, borderRadius: 14 }}>
            <Icon n="truck" />
            <View style={{ flex: 1 }}><T m size={16}>Заказ №{ao.num}</T><T mute size={14}>{ao.status === 'new' ? 'Принят' : STAT[ao.status]}, {s.money(ao.total)}</T></View>
            <Icon n="chev" size={20} />
          </Pressable>}
          {!s.products.length && !!s.loadErr && <Empty icon="box" title="Не удалось загрузить товары"
            text={s.loadErr === 'slow' ? 'Нет ответа от базы. Проверьте интернет на телефоне и перезапустите приложение.' : 'Ошибка базы: ' + s.loadErr} />}
          {deals.length > 0 && <DealsRow deals={deals} />}
          <Sec title="Категории" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 14 }}>
            {CATS.slice(0, 8).map(c => {
              return (
                <Pressable key={c.id} onPress={() => open('cat:' + c.id)} style={{ width: catW, alignItems: 'center', gap: 6 }} accessibilityLabel={c.n}>
                  <View style={{ width: catW, height: catW * 0.94, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                    <Grad c={SUN} angle="v" /><CatPic id={c.id} size={catW * 0.76} />
                  </View>
                  <T m size={width < 350 ? 11 : 13} style={{ textAlign: 'center', width: catW + 10, marginHorizontal: -5 }} numberOfLines={1} adjustsFontSizeToFit>{c.n}</T>
                </Pressable>
              );
            })}
          </View>
          {coll(0)}
          {neu.length > 0 && !few && <><Sec title="Новинки" more="Все" onMore={() => open('neu')} /><Grid items={neu.slice(0, 4)} /><ReelsRow /></>}
          {pop.length > 0 ? <><Sec title={few ? 'Товары' : 'Популярное'} more="Все" onMore={() => open('all')} /><Grid items={pop.slice(0, 6)} /></>
            : !s.loaded ? !s.loadErr && <Skeleton />
            : !s.loadErr && <Empty icon="box" title="Товаров пока нет" text={s.owner ? 'Добавьте первый товар, и он сразу появится на витрине.' : 'Скоро выложим первые. Спросить о наличии можно в WhatsApp.'}>
                {!s.owner && !!s.waNum() && <Btn kind="ghost" icon="wa" title="Написать" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
              </Empty>}
          {!(neu.length > 0 && !few) && <ReelsRow />}
          {coll(1)}{coll(2)}
          {!s.owner && <Terms />}
        </View>
      </ScrollView>
    </View>
  );
}
// Условия магазина одним блоком: те же цены доставки и порог опта, что и при оформлении
function Terms() {
  const s = useShop(), t = useTheme();
  const a = [['truck', 'Доставка по Бишкеку', `${SHIP[1].d}, ${s.money(SHIP[1].p)}. Экспресс за 3 часа, ${s.money(SHIP[2].p)}`], ['box', 'Самовывоз бесплатно', 'Можно забрать сегодня'],
    ['wallet', 'Оплата при получении', 'Наличными, картой или переводом'], ['tag', `Опт от ${s.settings.th} штук`, 'Цена снижается сама, цвета можно смешивать']];
  return (
    <>
      <Sec title="Доставка и оплата" />
      <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 14, paddingHorizontal: 16 }}>
        {a.map(([i, x, d], n) => (
          <View key={i} style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: n ? 1 : 0, borderColor: t.line }}>
            <Icon n={i} size={24} /><View style={{ flex: 1 }}><T b size={16}>{x}</T><T mute size={14} style={{ lineHeight: 20 }}>{d}</T></View>
          </View>
        ))}
      </View>
      {!!s.waNum() && <Btn kind="ghost" icon="wa" title="Написать в магазин" style={{ marginTop: 12 }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
    </>
  );
}
const COLLS: [string, string][] = [['Для кухни', 'kitchen'], ['Тёплая спальня', 'textile'], ['Порядок в доме', 'storage']];
// Подборка: карточки в ряд на цветном блоке
function Coll({ title, items, bg, onMore }: { title: string; items: Product[]; bg: string[]; onMore: () => void }) {
  return (
    <View style={{ marginTop: 30, marginHorizontal: -10, borderRadius: 28, overflow: 'hidden', paddingTop: 12, paddingBottom: 16 }}>
      <Grad c={bg} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 8, gap: 10 }}>
        <T h size={22} style={{ flexShrink: 1 }}>{title}</T>
        <Pressable onPress={onMore} accessibilityRole="button" accessibilityLabel={'Все: ' + title} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}><T b>Все</T><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Icon n="chev" size={16} /></View></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 10 }}>
        {items.map(p => <ProductCard key={p.id} p={p} width={164} />)}
      </ScrollView>
    </View>
  );
}

// Вкладка «Каталог»: поиск, разделы с фото, ниже популярное
export function Cats({ navigation }: any) {
  const s = useShop(), t = useTheme();
  const pop = [...s.products].sort((a, b) => s.sold(b.id) - s.sold(a.id) || +(b.stock > 0) - +(a.stock > 0)).slice(0, 8);
  const open = (id?: string) => { s.setF({ ...EMPTY_F, sale: id === 'sale', cats: id && id !== 'sale' ? [id] : [] }); navigation.navigate('List'); };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <SearchBar noBack right={<FavBtn />} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32 }}>
        <CatTiles onPick={open} />
        {pop.length > 0 ? <><Sec title="Популярное" more="Все" onMore={() => open()} /><Grid items={pop} /></> : !s.loaded && !s.loadErr && <Skeleton />}
      </ScrollView>
    </View>
  );
}

const SORTS = [['pop', 'Популярные'], ['new', 'Новые'], ['cheap', 'Дешевле'], ['exp', 'Дороже'], ['disc', 'Скидка']] as const;
const SORT_N = { pop: 'Популярные', new: 'Новые', cheap: 'Дешевле', exp: 'Дороже', disc: 'Скидка' };
// Полоса над товарами: фильтры, сортировка и включённые условия, каждое снимается касанием
function Tools({ n, f, set, onFilter }: { n: number; f: Filters; set: (f: Filters) => void; onFilter: () => void }) {
  const s = useShop(), t = useTheme(), c = countF(f);
  const [so, setSo] = useState(false);
  const on: [string, string, Partial<Filters>][] = [
    ...(f.cats.length > 1 ? f.cats.map(x => ['c' + x, catOf(x).n, { cats: f.cats.filter(y => y !== x) }] as [string, string, Partial<Filters>]) : []),
    ...([['sale', 'Акции'], ['neu', 'Новинки'], ['stock', 'В наличии']] as const).filter(([k]) => f[k]).map(([k, l]) => [k, l, { [k]: false }] as [string, string, Partial<Filters>]),
    ...(f.min !== '' ? [['min', 'от ' + s.money(+f.min), { min: '' }] as [string, string, Partial<Filters>]] : []),
    ...(f.max !== '' ? [['max', 'до ' + s.money(+f.max), { max: '' }] as [string, string, Partial<Filters>]] : []),
  ];
  const tool = { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 13, borderWidth: 1, borderColor: t.edge, borderRadius: 22 } as const;
  return (
    <View style={{ marginBottom: 6 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={onFilter} accessibilityRole="button" accessibilityLabel="Фильтры" style={tool}><Icon n="filter" size={19} /><T m size={15}>Фильтры</T>{c > 0 && <Count n={c} />}</Pressable>
        <Pressable onPress={() => setSo(true)} accessibilityRole="button" accessibilityLabel="Сортировка" style={tool}><Icon n="sort" size={19} /><T m size={15}>{SORT_N[f.sort]}</T></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, minHeight: 44, marginTop: 2 }}>
        <T mute size={15}>{n} {plural(n, 'товар', 'товара', 'товаров')}</T>
        {on.map(([k, l, v]) => <Pressable key={k} onPress={() => set({ ...f, ...v })} accessibilityRole="button" accessibilityLabel={'Убрать фильтр: ' + l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 }}><T m size={15} style={{ textDecorationLine: 'underline' }}>{l}</T><Icon n="x" size={15} sw={2.2} /></Pressable>)}
      </View>
      <Sheet visible={so} onClose={() => setSo(false)} title="Сортировка">
        <OptCard>{SORTS.map(([k, l], i) => <OptLine key={k} title={l} radio={f.sort === k} last={i === SORTS.length - 1} onPress={() => { set({ ...f, sort: k }); setSo(false); }} />)}</OptCard>
      </Sheet>
    </View>
  );
}
export function FilterSheet({ visible, onClose, value, onChange, q = '' }: { q?: string; visible: boolean; onClose: () => void; value: Filters; onChange: (f: Filters) => void }) {
  const [f, setF] = useState<Filters>(value);
  useEffect(() => { if (visible) setF(value); }, [visible]);
  const s = useShop(), n = visible ? s.filtered(q, f).length : 0; // на кнопке сразу видно, сколько товаров подойдёт
  const tog = (k: 'sale' | 'neu' | 'stock') => setF({ ...f, [k]: !f[k] });
  return (
    <Sheet visible={visible} onClose={onClose} title="Сортировка и фильтры">
      <T h size={20}>Категории</T>
      <Chips wrap>{CATS.map(c => <Chip key={c.id} title={c.n} on={f.cats.includes(c.id)} onPress={() => setF({ ...f, cats: f.cats.includes(c.id) ? f.cats.filter(x => x !== c.id) : [...f.cats, c.id] })} />)}</Chips>
      <T h size={20}>Цена</T>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="от" value={f.min} onChangeText={v => setF({ ...f, min: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
        <Field label="до" value={f.max} onChangeText={v => setF({ ...f, max: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>
      <T h size={20}>Сортировка</T>
      <Chips wrap>{SORTS.map(([k, l]) => <Chip key={k} title={l} on={f.sort === k} onPress={() => setF({ ...f, sort: k })} />)}</Chips>
      <T h size={20}>Показать</T>
      <Chips wrap>{([['sale', 'Акции'], ['neu', 'Новинки'], ['stock', 'В наличии']] as const).map(([k, l]) => <Chip key={k} title={l} on={f[k]} onPress={() => tog(k)} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn kind="ghost" title="Сбросить" style={{ flex: 1 }} onPress={() => { onChange(EMPTY_F); onClose(); }} />
        <Btn title={n ? `Показать ${n} ${plural(n, 'товар', 'товара', 'товаров')}` : 'Ничего не подходит'} style={{ flex: 1.6 }} onPress={() => { onChange(f); onClose(); }} />
      </View>
    </Sheet>
  );
}

export function List({ navigation }: any) {
  const s = useShop();
  const [fo, setFo] = useState(false), strip = useRef<ScrollRef>(null);
  const t = useTheme(), { width } = useWindowDimensions();
  const f = s.f, a = s.filtered(''), all = useDeals(), deals = f.sale && !f.cats.length ? all : [];
  // скидок на товары нет: на странице остаются сами акции, без «Ничего не подошло»
  const only = deals.length > 0 && !a.length && s.fCount === 1;
  const title = f.sale && !f.cats.length ? 'Акции' : f.neu && !f.cats.length ? 'Новинки' : f.cats.length === 1 ? catOf(f.cats[0]).n : 'Все товары';
  return (
    <Screen>
      <Bar title={title} right={<IconBtn n="search" label="Поиск" onPress={() => navigation.navigate('Search')} />} />
      <Chips innerRef={strip} style={{ marginBottom: 14 }}>
        <Chip title="Все" on={!f.cats.length} onPress={() => s.setF({ ...f, cats: [] })} />
        {/* выбранный раздел сразу виден в ленте */}
        {CATS.map(c => <View key={c.id} onLayout={f.cats[0] === c.id ? e => strip.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 60), animated: false }) : undefined}><Chip title={c.n} on={f.cats.includes(c.id)} onPress={() => s.setF({ ...f, cats: [c.id] })} /></View>)}
      </Chips>
      {deals.length > 0 && <View style={{ gap: 12, marginBottom: 22 }}>{deals.map(d => <DealCard key={d.id} d={d} width={width - 40} />)}</View>}
      {only ? s.owner && <View style={{ backgroundColor: t.tile, borderRadius: 14, padding: 16 }}><T style={{ lineHeight: 21 }}>Чтобы здесь появились товары со скидкой, откройте товар в панели и заполните поле «Скидка, %».</T></View> : <>
      <Tools n={a.length} f={f} set={s.setF} onFilter={() => setFo(true)} />
      {a.length ? <Grid items={a} /> : !s.loaded ? <Skeleton /> : s.fCount
        ? <Empty icon="search" title="Ничего не подошло" text="Попробуйте убрать часть фильтров."><Btn kind="ghost" title="Сбросить фильтры" style={{ alignSelf: 'stretch' }} onPress={() => s.setF(EMPTY_F)} /></Empty>
        : <Empty icon="box" title="Здесь пока пусто" text="В этом разделе ещё нет товаров." />}
      </>}
      <FilterSheet visible={fo} onClose={() => setFo(false)} value={f} onChange={s.setF} />
    </Screen>
  );
}

const HINTS = ['плед', 'сковорода', 'полотенце', 'лампа', 'крем', 'контейнеры', 'ваза', 'шампунь', 'корзина', 'коврик'];
export function Search({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [q, setQ] = useState('');
  const [fo, setFo] = useState(false), [f, setF] = useState<Filters>(EMPTY_F);
  const tm = useRef<any>(null);
  const change = (v: string) => { setQ(v); clearTimeout(tm.current); tm.current = setTimeout(() => s.addRecent(v), 1200); };
  useEffect(() => () => clearTimeout(tm.current), []);
  const res = q.trim() ? s.filtered(q, f) : null, fc = countF(f);
  const pop = HINTS.filter(w => s.products.some(p => hit(p, w))).slice(0, 6);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, marginHorizontal: -20, paddingLeft: 10, paddingRight: 20, backgroundColor: ACC, zIndex: 1 }}>
        <Overscroll /><Corners />
        <IconBtn n="back" label="Назад" onPress={() => navigation.goBack()} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 16, height: 48, paddingHorizontal: 16 }}>
          <Icon n="search" />
          <TextInput autoFocus value={q} onChangeText={change} onSubmitEditing={() => s.addRecent(q)} placeholder="Найти товар" placeholderTextColor={t.mute} returnKeyType="search" accessibilityLabel="Поиск"
            style={{ flex: 1, fontSize: 16, color: t.ink, fontFamily: F.r, height: '100%' }} />
          {!!q && <Pressable hitSlop={8} onPress={() => { clearTimeout(tm.current); setQ(''); }} accessibilityLabel="Очистить"><Icon n="x" size={18} color={t.mute} /></Pressable>}
        </View>
      </View>
      {res ? <>
        <View style={{ height: 20 }} /><Tools n={res.length} f={f} set={setF} onFilter={() => setFo(true)} />
        {res.length ? <Grid items={res} /> : <Empty icon="search" title="Ничего не нашли" text={fc ? 'Попробуйте убрать фильтры или изменить запрос.' : 'Проверьте, нет ли опечатки, или спросите у нас.'}>
          {!!s.waNum() && !s.owner && <Btn kind="ghost" icon="wa" title="Спросить в WhatsApp" style={{ alignSelf: 'stretch' }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Есть ли у вас «' + q.trim() + '»?'))} />}
        </Empty>}
      </> : <>
        {s.recent.length > 0 && <Sec title="Недавние" more="Очистить" onMore={s.clearRecent} />}
        {s.recent.map((r, i) => (
          <View key={r} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46, borderBottomWidth: 1, borderColor: t.line }}>
            <Pressable style={{ flex: 1, minHeight: 46, justifyContent: 'center' }} onPress={() => { setQ(r); s.addRecent(r); }}><T size={16}>{r}</T></Pressable>
            <IconBtn n="x" label="Удалить" color={t.mute} onPress={() => s.delRecent(i)} />
          </View>
        ))}
        {pop.length > 0 && <><Sec title="Часто ищут" /><Chips wrap>{pop.map(w => <Chip key={w} title={w} onPress={() => { setQ(w); s.addRecent(w); }} />)}</Chips></>}
        <Sec title="Разделы" />
        <CatTiles onPick={id => { s.setF({ ...EMPTY_F, sale: id === 'sale', cats: id === 'sale' ? [] : [id] }); navigation.navigate('List'); }} />
      </>}
      <FilterSheet q={q} visible={fo} onClose={() => setFo(false)} value={f} onChange={v => { setF(v); if (!q.trim() && countF(v)) { s.setF(v); navigation.navigate('List'); } }} />
    </Screen>
  );
}

export function ProductScreen({ route, navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const p = s.P(route.params.id);
  const cs = colorsOf(p);
  const [col, setCol] = useState(''), color = cs.length === 1 ? cs[0] : cs.includes(col) ? col : '';
  const ready = !cs.length || !!color; // цвет выбран или не нужен
  const ck = p && ready ? keyOf(p.id, color) : null, inC = ck ? s.cart[ck] || 0 : 0, oth = p ? s.inCart(p.id, ck) : 0;
  const [q, setQ] = useState(inC || 1);
  if (!p) return <Screen><Bar /><Empty icon="box" title="Товар не найден" text="Возможно, его удалили." /></Screen>;
  const r = s.retail(p), w = p.whole ? Math.min(p.whole, r) : 0, fav = s.favs.includes(p.id), sold = s.sold(p.id);
  const same = s.products.filter(x => x.cat === p.cat && x.id !== p.id).sort((x, y) => +(y.stock > 0) - +(x.stock > 0) || s.sold(y.id) - s.sold(x.id)).slice(0, 4);
  const u = s.unitFor(p, q + oth), left = s.settings.th - q - oth;
  const choose = (c: string) => { const n = s.cart[keyOf(p.id, c)]; if (n || inC) setQ(n || 1); setCol(c); };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <SearchBar right={<Pressable onPress={() => s.toggleFav(p.id)} accessibilityRole="button" accessibilityLabel="В избранное" accessibilityState={{ selected: fav }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon n="heart" size={24} color={fav ? RED : INK} fill={fav ? RED : 'none'} />
      </Pressable>} />
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <CatalogStrip cat={p.cat} />
        <Gallery p={p} color={color} />
        <View style={{ paddingHorizontal: 20 }}>
          <T h size={27} style={{ lineHeight: 34, marginTop: 20, marginBottom: 10 }}>{p.name}</T>
          {(() => { const x = s.rstat(p.id); return x.n ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}><Stars v={x.r} size={18} /><T b>{x.r.toFixed(1)}</T><T mute>{x.n} {plural(x.n, 'отзыв', 'отзыва', 'отзывов')}</T></View> : null; })()}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6, marginTop: 6 }}>
            {p.disc ? <><Price v={r} size={40} color={RED} /><View><T mute size={17} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T><T b size={16} color={RED}>−{p.disc}%</T></View></> : <Price v={r} size={40} />}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, alignItems: 'center', marginTop: 8 }}>
            {p.stock > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon n="ok" size={18} sw={2.4} color={OK} /><T m color={OK}>В наличии {p.stock} шт</T></View> : <T m color={RED}>Нет в наличии</T>}
            {s.isNew(p) && <View style={{ backgroundColor: ACC, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}><T b size={13} color={INK}>Новинка</T></View>}
            {!!sold && <T mute>Продано {sold} шт</T>}
          </View>
          {/* две цены рядом, подсвечена та, что действует для выбранного количества */}
          {!!w && <View style={{ flexDirection: 'row', marginTop: 14, borderWidth: 1, borderColor: t.line, borderRadius: 14, backgroundColor: t.card, overflow: 'hidden' }}>
            {([[`1–${s.settings.th - 1} шт`, r, left > 0], [`от ${s.settings.th} шт`, w, left <= 0]] as const).map(([l, v, on], i) => (
              <View key={l} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: on ? t.tile : undefined, borderBottomWidth: 3, borderBottomColor: on ? t.ink : 'transparent', borderLeftWidth: i ? 1 : 0, borderLeftColor: t.line }}><T mute={!on} size={14}>{l}</T><T xb size={18}>{s.money(v)}</T></View>
            ))}
          </View>}
          {cs.length > 0 && <>
            <Lbl>{'Цвет' + (color ? ': ' + color : '')}</Lbl>
            <ColorChips colors={cs} on={color ? [color] : []} note={c => { const n = s.cart[keyOf(p.id, c)]; return n && !s.owner ? `, ${n} шт` : ''; }} onPress={choose} />
          </>}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginTop: 14 }}>
            <T m size={16}>Количество</T>
            <Qty value={q} onChange={n => { const mx = Math.max(1, p.stock - oth); if (n > mx) s.toast(`На складе только ${mx} шт`); setQ(Math.max(1, Math.min(mx, n))); }} />
          </View>
          {!!w && left > 0 && <T mute size={14} style={{ marginTop: 8 }}>{`Ещё ${left} шт, и цена станет ${s.money(w)} за шт${cs.length > 1 ? '. Цвета можно смешивать' : ''}`}</T>}
          {s.owner && <SupNote pid={p.id} />}
          {!!p.desc && <><Lbl>Описание</Lbl><T size={16} style={{ lineHeight: 24 }}>{p.desc}</T></>}
          {!s.owner && <View style={{ marginTop: 26, borderWidth: 1, borderColor: t.line, borderRadius: 14, paddingHorizontal: 16 }}>
            {([['truck', `Доставка по Бишкеку: ${SHIP[1].d}, ${s.money(SHIP[1].p)}. Экспресс за 3 часа: ${s.money(SHIP[2].p)}`], ['box', 'Самовывоз бесплатно'], ['wallet', 'Оплата при получении или переводом']] as const).map(([i, x], n) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 13, borderTopWidth: n ? 1 : 0, borderColor: t.line }}><Icon n={i} size={24} /><T style={{ flex: 1, lineHeight: 20 }}>{x}</T></View>
            ))}
          </View>}
          {!!s.waNum() && !s.owner && <Btn kind="ghost" icon="wa" title="Спросить о товаре" style={{ marginTop: 12 }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по товару «' + p.name + '»'))} />}
          <ReelButton p={p} />
          <ReviewsBlock p={p} />
          {same.length > 0 && <><Sec title={`Ещё в разделе «${catOf(p.cat).n}»`} more="Все" onMore={() => { s.setF({ ...EMPTY_F, cats: [p.cat] }); navigation.navigate('List'); }} /><Grid items={same} push /></>}
        </View>
      </ScrollView>
      <Foot>
        <View><T mute size={12}>Итого</T><T xb size={22}>{s.money(u * q)}</T></View>
        {!s.owner && <Btn style={{ flex: 1 }} disabled={p.stock <= 0} title={p.stock <= 0 ? 'Нет в наличии' : !ready ? 'Выберите цвет' : !inC ? 'В корзину' : inC === q ? 'Перейти в корзину' : `Изменить на ${q} шт`}
          onPress={() => { if (!ck) { s.toast('Выберите цвет'); return; } if (inC && inC === q) { navigation.popToTop(); navigation.navigate('Tabs', { screen: 'Cart' }); } else if (s.setCart(ck, q)) s.toast(inC ? 'Количество изменено' : 'Добавлено в корзину'); }} />}
      </Foot>
    </View>
  );
}

export function Favs() {
  const s = useShop();
  const a = s.favs.map(s.P).filter(Boolean) as any[];
  return (
    <Screen>
      <Bar title="Избранное" />
      {a.length ? <Grid items={a} /> : <Empty icon="heart" title="Пока пусто" text="Нажмите на сердечко у товара, чтобы сохранить его." />}
    </Screen>
  );
}

function SupNote({ pid }: { pid: string }) {
  const s = useShop();
  const t = useTheme();
  const x = s.supOf(pid);
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ backgroundColor: t.tile, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon n="truck" size={18} />
        <T size={14} style={{ flex: 1 }}>Поставщик: <T b size={14}>{x ? x.name : 'нет, свой товар'}</T></T>
      </View>
      <T mute size={12} style={{ marginTop: 4 }}>Видите только вы</T>
    </View>
  );
}
