// Витрина: главная, список с фильтрами, поиск, карточка товара, избранное
import React, { useEffect, useRef, useState } from 'react';
import { ReviewsBlock, Stars } from './Reviews';
import { plural } from '../data';
import { Linking, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { HomeLogo } from '../components/HomeLogo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, F, GUT, INK, OK, RED, useTheme } from '../theme';
import { CATS, catOf, colorsOf, keyOf, STAT, type Product } from '../data';
import { countF, EMPTY_F, useShop, type Filters } from '../store';
import { Arrivals } from '../components/Arrivals';
import { DealCard, useDeals } from '../components/Deals';
import { Grid, Offer, ProductCard } from '../components/ProductCard';
import { ReelButton, ReelsRow } from './Reels';
import {
  Bar, Btn, Chip, Chips, Count, Empty, Foot, Grad, Head, Icon, IconBtn, Lbl, OptCard, OptLine, Price, Qty, Screen, Sec, Sheet, T, Field, type ScrollRef,
  ProductImage,
} from '../components/ui';
import { Gallery } from '../components/Gallery';
import { ColorChips } from '../components/Colors';
import { Aisles, CatalogStrip, CatTiles, FavBtn, filterBy, SearchBar, SearchPage } from '../components/ShopNav';

// Пока товары загружаются, показываем пустые карточки, а не «товаров нет»
function Skeleton() {
  const t = useTheme();
  const one = <View style={{ flex: 1, paddingBottom: 14, gap: 10 }}><View style={{ aspectRatio: 1, borderRadius: 20, backgroundColor: t.tile }} /><View style={{ height: 14, borderRadius: 5, backgroundColor: t.tile }} /><View style={{ height: 14, borderRadius: 5, width: '50%', backgroundColor: t.tile }} /></View>;
  return <View accessibilityLabel="Загружаем товары" style={{ gap: 12, marginTop: 24 }}>{[0, 1].map(i => <View key={i} style={{ flexDirection: 'row', gap: 12 }}>{one}{one}</View>)}</View>;
}

export function Home({ navigation }: any) {
  const s = useShop();
  const t = useTheme(), { width } = useWindowDimensions();
  const neu = s.products.filter(p => p.stock > 0 && s.isNew(p)).sort((a, b) => b.created - a.created);
  const pop = s.popular(), [fo, setFo] = useState(false);
  const open = (id?: string) => { s.setF(filterBy(id)); navigation.navigate('List'); };
  const hi = s.session && !s.owner ? s.profile.name : '', deals = useDeals();
  const ao = s.session && !s.owner ? [...s.orders].sort((a, b) => b.date - a.date).find(o => !['done', 'cancel'].includes(o.status)) : null;
  return (
    <SearchPage top={<>
      <HomeLogo h={width <= 370 ? 76 : 88} edge />
      <View style={{ flex: 1, alignItems: 'flex-end' }}>{!!hi && <><T size={13}>Здравствуйте</T><T h size={17} numberOfLines={1}>{hi}</T></>}</View>
      <View style={{ marginRight: -8 }}><FavBtn /></View>
    </>}>
        {ao && <Pressable onPress={() => navigation.navigate('MyOrders')} accessibilityRole="button" style={{ marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: t.line, borderRadius: 20 }}>
          <Icon n="truck" />
          <View style={{ flex: 1 }}><T m size={16}>Заказ №{ao.num}</T><T mute size={14}>{ao.status === 'new' ? 'Принят' : STAT[ao.status]}, {s.money(ao.total)}</T></View>
          <Icon n="chev" size={20} />
        </Pressable>}
        {!s.products.length && !!s.loadErr && <Empty icon="box" title="Не удалось загрузить товары"
          text={s.loadErr === 'slow' ? 'Нет ответа от базы. Проверьте интернет на телефоне и перезапустите приложение.' : 'Ошибка базы: ' + s.loadErr} />}
        <View style={{ gap: 20 }}>
          {neu.length > 0 ? <Arrivals items={neu} onAll={() => open('neu')} />
            // новинок нет: на их месте товары со скидкой и промокод
            : deals.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUT }} contentContainerStyle={{ gap: 10, paddingHorizontal: GUT }}>{deals.map(d => <DealCard key={d.id} d={d} width={(width - GUT * 2) * (deals.length > 1 ? 0.95 : 1)} />)}</ScrollView>}
          <Aisles onPick={open} />
        </View>
        {pop.length > 4 && <Colls items={pop} onPick={open} />}
        {pop.length > 0 ? <PopBlock items={pop} onAll={() => open()} onFilter={() => setFo(true)} />
          : !s.loaded ? !s.loadErr && <Skeleton />
          : !s.loadErr && <Empty icon="box" title="Товаров пока нет" text={s.owner ? 'Добавьте первый товар, и он сразу появится на витрине.' : undefined}>
              {s.owner ? <Btn title="Добавить товар" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Adm', { tab: 'prod' })} />
                : !!s.waNum() && <Btn kind="ghost" icon="wa" title="Уточнить наличие" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
            </Empty>}
        <ReelsRow />
        {!s.owner && <Terms />}
      <FilterSheet visible={fo} onClose={() => setFo(false)} value={EMPTY_F} onChange={v => { s.setF(v); navigation.navigate('List'); }} />
    </SearchPage>
  );
}
// Подборки на цветном фоне: раздел попадает сюда, когда в нём хотя бы два товара с фото в наличии
const COLLS = [['Для кухни', 'kitchen', ['#FFC72C', '#FF9345']], ['Тёплая спальня', 'textile', ['#FFB199', '#FFD98A']], ['Порядок в доме', 'storage', ['#A9DDBE', '#F4E58C']]] as const;
function Colls({ items, onPick }: { items: Product[]; onPick: (id: string) => void }) {
  return <>{COLLS.map(([title, c, bg]) => {
    const a = items.filter(p => p.cat === c && p.stock > 0 && p.img).slice(0, 6);
    return a.length < 2 ? null : (
      <View key={c} style={{ marginTop: 18, marginHorizontal: 12 - GUT, borderRadius: 28, overflow: 'hidden', paddingTop: 8, paddingBottom: 14 }}>
        <Grad c={[...bg]} />
        <Pressable onPress={() => onPick(c)} accessibilityRole="button" accessibilityLabel={'Все: ' + title} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, marginBottom: 4 }}>
          <T h size={22} style={{ flex: 1 }}>{title}</T><T b size={14}>Все</T>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Icon n="chev" size={16} sw={2} /></View>
        </Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 14 }}>
          {a.map(p => <View key={p.id} style={{ width: 164, flexDirection: 'row' }}><ProductCard p={p} /></View>)}
        </ScrollView>
      </View>
    );
  })}</>;
}
// Товары на главной и в каталоге: до восьми. Пока их не больше, вместо «Все товары» — фильтры
function PopBlock({ items, onAll, onMore, onFilter }: { items: Product[]; onAll?: () => void; onMore?: () => void; onFilter: () => void }) {
  const many = items.length > 8, all = many && !!onAll;
  return <><Sec title={many ? 'Популярное' : 'Все товары'} more={all ? 'Все товары' : 'Фильтры'} icon={all ? undefined : 'filter'} onMore={all ? onAll : onFilter} /><Grid items={items.slice(0, 8)} />{many && !onAll && onMore && <Btn kind="ghost" title="Показать все товары" style={{ marginTop: 14 }} onPress={onMore} />}</>;
}
// Условия магазина одним блоком: те же цены доставки и порог опта, что и при оформлении
function Terms() {
  const s = useShop(), t = useTheme();
  const a = [['truck', s.term('dT'), s.shipTx()], ['box', s.term('pT'), s.term('pX')],
    ['wallet', s.term('oT'), s.term('oX')], ['tag', `Опт от ${s.settings.th} ${plural(s.settings.th, 'штуки', 'штук', 'штук')}`, s.term('wX')]];
  return (
    <>
      <Sec title="Доставка и оплата" />
      <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 20, paddingHorizontal: 16 }}>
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

// Вкладка «Каталог»: поиск, разделы, ниже популярное
export function Cats({ navigation }: any) {
  const s = useShop(), pop = s.popular(), [fo, setFo] = useState(false);
  const open = (id?: string) => { s.setF(filterBy(id)); navigation.navigate('List'); };
  return (
    <SearchPage top={<><View style={{ width: 36 }} /><T h size={20} style={{ flex: 1, textAlign: 'center' }}>Каталог</T><View style={{ marginRight: -8 }}><FavBtn /></View></>}>
        <CatTiles onPick={open} />
        {pop.length > 0 ? <PopBlock items={pop} onMore={() => open()} onFilter={() => setFo(true)} /> : !s.loaded ? !s.loadErr && <Skeleton /> : <Empty icon="search" title="Товаров пока нет" text="Загляните позже." />}
      <FilterSheet visible={fo} onClose={() => setFo(false)} value={EMPTY_F} onChange={v => { s.setF(v); navigation.navigate('List'); }} />
    </SearchPage>
  );
}

const SORTS = [['pop', 'Популярные'], ['new', 'Новые'], ['cheap', 'Дешевле'], ['exp', 'Дороже'], ['disc', 'Скидка']] as const;
const FLAGS = [['sale', 'Скидки'], ['whole', 'Оптовые цены'], ['neu', 'Новинки'], ['stock', 'В наличии']] as const;
const SORT_N = { pop: 'Популярные', new: 'Новые', cheap: 'Дешевле', exp: 'Дороже', disc: 'Скидка' };
// Полоса над товарами: фильтры, сортировка и включённые условия, каждое снимается касанием
function Tools({ n, f, set, onFilter }: { n: number; f: Filters; set: (f: Filters) => void; onFilter: () => void }) {
  const s = useShop(), t = useTheme(), c = countF(f);
  const [so, setSo] = useState(false);
  const on: [string, string, Partial<Filters>][] = [
    ...(f.cats.length > 1 ? f.cats.map(x => ['c' + x, catOf(x).n, { cats: f.cats.filter(y => y !== x) }] as [string, string, Partial<Filters>]) : []),
    ...FLAGS.filter(([k]) => f[k]).map(([k, l]) => [k, l, { [k]: false }] as [string, string, Partial<Filters>]),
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
  const rs = visible ? s.products.map(s.retail).filter(x => x > 0) : [];
  const tog = (k: (typeof FLAGS)[number][0]) => setF({ ...f, [k]: !f[k] });
  return (
    <Sheet visible={visible} onClose={onClose} title="Фильтры" close>
      <T h size={20}>Категории</T>
      <Chips wrap>{CATS.filter(c => f.cats.includes(c.id) || s.sections().includes(c)).map(c => <Chip key={c.id} title={c.n} on={f.cats.includes(c.id)} onPress={() => setF({ ...f, cats: f.cats.includes(c.id) ? f.cats.filter(x => x !== c.id) : [...f.cats, c.id] })} />)}</Chips>
      <T h size={20}>Цена</T>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="от" placeholder={rs.length ? String(Math.min(...rs)) : ''} value={f.min} onChangeText={v => setF({ ...f, min: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
        <Field label="до" placeholder={rs.length ? String(Math.max(...rs)) : ''} value={f.max} onChangeText={v => setF({ ...f, max: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>
      <T h size={20}>Сортировка</T>
      <Chips wrap>{SORTS.map(([k, l]) => <Chip key={k} title={l} on={f.sort === k} onPress={() => setF({ ...f, sort: k })} />)}</Chips>
      <T h size={20}>Показать</T>
      <Chips wrap>{FLAGS.map(([k, l]) => <Chip key={k} title={l} on={f[k]} onPress={() => tog(k)} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn kind="ghost" title="Сбросить" style={{ flex: 1 }} onPress={() => setF(EMPTY_F)} />
        <Btn title={n ? `Показать ${n} ${plural(n, 'товар', 'товара', 'товаров')}` : 'Ничего не подходит'} style={{ flex: 1.6 }} onPress={() => { if (f.min !== '' && f.max !== '' && +f.min > +f.max) { s.toast('Минимальная цена выше максимальной'); return; } onClose(); onChange(f); }} />
      </View>
    </Sheet>
  );
}

export function List({ navigation }: any) {
  const s = useShop();
  const [fo, setFo] = useState(false), strip = useRef<ScrollRef>(null);
  const t = useTheme(), { width } = useWindowDimensions();
  const f = s.f, a = s.filtered(''), all = useDeals(), deals = f.sale && !f.cats.length && s.fCount === 1 ? all : [];
  // скидок на товары нет: на странице остаются сами акции, без «Ничего не подошло»
  const only = deals.length > 0 && !a.length && s.fCount === 1;
  const title = f.whole ? 'Оптовые цены' : f.sale && !f.cats.length ? 'Акции' : f.neu && !f.cats.length ? 'Новинки' : f.cats.length === 1 ? catOf(f.cats[0]).n : 'Все товары';
  return (
    <Screen>
      <Bar title={title} right={<IconBtn n="search" label="Поиск" onPress={() => navigation.navigate('Search')} />} />
      <Chips innerRef={strip} style={{ marginBottom: 14 }}>
        <Chip title="Все" on={!f.cats.length} onPress={() => s.setF({ ...f, cats: [] })} />
        {/* выбранный раздел сразу виден в ленте */}
        {CATS.filter(c => f.cats.includes(c.id) || s.sections().includes(c)).map(c => <View key={c.id} onLayout={f.cats[0] === c.id ? e => strip.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 60), animated: false }) : undefined}><Chip title={c.n} on={f.cats.includes(c.id)} onPress={() => s.setF({ ...f, cats: [c.id] })} /></View>)}
      </Chips>
      {deals.length > 0 && <View style={{ gap: 12, marginBottom: 22 }}>{deals.map(d => <DealCard key={d.id} d={d} width={width - GUT * 2} />)}</View>}
      {only ? s.owner && <View style={{ backgroundColor: t.tile, borderRadius: 14, padding: 16 }}><T style={{ lineHeight: 21 }}>Чтобы здесь появились товары со скидкой, откройте товар в панели и заполните поле «Скидка, %».</T></View> : <>
      <Tools n={a.length} f={f} set={s.setF} onFilter={() => setFo(true)} />
      {a.length ? <Grid items={a} whole={f.whole} /> : !s.loaded ? <Skeleton /> : s.fCount
        ? <Empty icon="search" title="Ничего не подошло" text="Попробуйте убрать часть фильтров."><Btn kind="ghost" title="Сбросить фильтры" style={{ alignSelf: 'stretch' }} onPress={() => s.setF(EMPTY_F)} /></Empty>
        : <Empty icon="box" title="Здесь пока пусто" text="В этом разделе ещё нет товаров."><Btn kind="ghost" title="Показать все товары" style={{ alignSelf: 'stretch' }} onPress={() => s.setF(EMPTY_F)} /></Empty>}
      {s.loaded && !a.length && !s.fCount && <Offer />}
      </>}
      <FilterSheet visible={fo} onClose={() => setFo(false)} value={f} onChange={s.setF} />
    </Screen>
  );
}

export function Search({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [q, setQ] = useState('');
  const [fo, setFo] = useState(false), [f, setF] = useState<Filters>(EMPTY_F);
  const tm = useRef<any>(null);
  const change = (v: string) => { setQ(v); clearTimeout(tm.current); tm.current = setTimeout(() => s.addRecent(v), 1200); };
  useEffect(() => () => clearTimeout(tm.current), []);
  const res = q.trim() ? s.filtered(q, f) : null, fc = countF(f);
  // подсказки — названия популярных товаров, которые есть в наличии
  const pop = s.popular().filter(p => p.stock > 0).slice(0, 6);
  return (
    <Screen>
      <Head style={{ gap: 4, paddingLeft: 6 }}>
        <IconBtn n="back" label="Назад" onPress={() => navigation.goBack()} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 14, height: 46, paddingHorizontal: 12 }}>
          <Icon n="search" size={21} color={t.mute} />
          <TextInput autoFocus value={q} onChangeText={change} onSubmitEditing={() => s.addRecent(q)} placeholder="Найти товар" placeholderTextColor={t.mute} returnKeyType="search" accessibilityLabel="Поиск"
            style={{ flex: 1, fontSize: 16, color: t.ink, fontFamily: F.r, height: '100%' }} />
          {!!q && <Pressable hitSlop={8} onPress={() => { clearTimeout(tm.current); setQ(''); }} accessibilityLabel="Очистить"><Icon n="x" size={18} color={t.mute} /></Pressable>}
        </View>
      </Head>
      {res ? <>
        <Tools n={res.length} f={f} set={setF} onFilter={() => setFo(true)} />
        {res.length ? <Grid items={res} whole={f.whole} /> : <Empty icon="search" title="Ничего не нашли" text={fc ? 'Попробуйте убрать фильтры или изменить запрос.' : 'Проверьте, нет ли опечатки, или спросите у нас.'}>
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
        {pop.length > 0 && <><Sec title="Быстрый поиск" /><Chips>{pop.map(p => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} onPress={() => navigation.navigate('Product', { id: p.id })}
            style={{ width: 228, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 8, paddingRight: 12, borderWidth: 1, borderColor: t.line, borderRadius: 16, backgroundColor: '#fff' }}>
            <ProductImage p={p} radius={10} style={{ width: 60 }} />
            <View style={{ flex: 1 }}><T b size={14} numberOfLines={2} style={{ lineHeight: 18 }}>{p.name}</T><T mute size={14} style={{ marginTop: 3 }}>{s.money(s.retail(p))}</T></View>
          </Pressable>
        ))}</Chips></>}
        <Sec title="Разделы" />
        <CatTiles onPick={id => { s.setF(filterBy(id)); navigation.navigate('List'); }} />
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
  // пока товар открыт, его могли раскупить: больше остатка не показываем
  const [want, setQ] = useState(inC || 1), q = p ? Math.min(want, Math.max(1, Math.floor(p.stock) - oth)) : want;
  if (!p && !s.loaded) return <Screen><Bar /><Skeleton /></Screen>;
  if (!p) return <Screen><Bar /><Empty icon="box" title="Товара больше нет" text="Возможно, его сняли с продажи." /></Screen>;
  const r = s.retail(p), w = s.availableWholesale(p) ? s.wholeOf(p) : 0, fav = s.favs.includes(p.id), sold = s.sold(p.id);
  const same = s.products.filter(x => x.cat === p.cat && x.id !== p.id).sort((x, y) => +(y.stock > 0) - +(x.stock > 0) || s.sold(y.id) - s.sold(x.id)).slice(0, 4);
  const u = s.unitFor(p, q + oth), left = s.settings.th - q - oth;
  const choose = (c: string) => { const n = s.cart[keyOf(p.id, c)]; if (n || inC) setQ(n || 1); setCol(c); };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <SearchBar right={<Pressable onPress={() => s.toggleFav(p.id)} accessibilityRole="button" accessibilityLabel={fav ? 'Удалить из избранного' : 'В избранное'} accessibilityState={{ selected: fav }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon n="heart" size={24} color={fav ? RED : INK} fill={fav ? RED : 'none'} />
      </Pressable>} />
      <ScrollView contentContainerStyle={{ paddingTop: 10, paddingBottom: 130 }}>
        <CatalogStrip cat={p.cat} />
        <Gallery p={p} color={color} />
        <View style={{ paddingHorizontal: GUT }}>
          <T h size={24} style={{ lineHeight: 30, marginTop: 18, marginBottom: 8 }}>{p.name}</T>
          {(() => { const x = s.rstat(p.id); return x.n ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}><Stars v={x.r} size={18} /><T b>{x.r.toFixed(1)}</T><T mute>{x.n} {plural(x.n, 'отзыв', 'отзыва', 'отзывов')}</T></View> : null; })()}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6, marginTop: 6 }}>
            {p.disc ? <><Price v={r} size={32} color={RED} /><View><T mute size={17} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T><T b size={16} color={RED}>−{p.disc}%</T></View></> : <Price v={r} size={32} />}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, alignItems: 'center', marginTop: 8 }}>
            {p.stock > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon n="ok" size={18} sw={2.4} color={OK} /><T m color={OK}>В наличии {p.stock} шт</T></View> : <T m color={RED}>Нет в наличии</T>}
            {s.isNew(p) && <View style={{ backgroundColor: RED, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}><T b size={13} color="#fff">Новинка</T></View>}
            {!!sold && <T mute>Продано {sold} шт</T>}
          </View>
          {/* две цены рядом, подсвечена та, что действует для выбранного количества */}
          {!!w && <View style={{ flexDirection: 'row', marginTop: 14, borderWidth: 1, borderColor: t.line, borderRadius: 18, backgroundColor: t.card, overflow: 'hidden' }}>
            {([[`1–${s.settings.th - 1} шт`, r, left > 0], [`от ${s.settings.th} шт`, w, left <= 0]] as const).map(([l, v, on], i) => (
              <View key={l} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: on ? '#FFF5D6' : undefined, borderBottomWidth: 3, borderBottomColor: on ? ACC : 'transparent', borderLeftWidth: i ? 1 : 0, borderLeftColor: t.line }}><T mute={!on} size={14}>{l}</T><T xb size={18}>{s.money(v)}</T></View>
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
          {!s.owner && <View style={{ marginTop: 26, borderWidth: 1, borderColor: t.line, borderRadius: 20, paddingHorizontal: 16 }}>
            {([['truck', `${s.term('dT')}: ${s.shipTx()}`], ['box', s.term('pT')], ['wallet', `${s.term('oT')}: ${s.term('oX').replace(/^./, c => c.toLowerCase())}`]] as const).map(([i, x], n) => (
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
        {!s.owner && <Btn kind={inC && inC === q ? 'done' : 'buy'} style={{ flex: 1 }} disabled={p.stock <= 0} title={p.stock <= 0 ? 'Нет в наличии' : !ready ? 'Выберите цвет' : !inC ? 'В корзину' : inC === q ? 'Открыть корзину' : `Изменить на ${q} шт`}
          onPress={() => { if (!ck) { s.toast('Выберите цвет'); return; } if (inC && inC === q) { navigation.popTo('Tabs', { screen: 'Cart' }); } else if (s.setCart(ck, q)) s.toast(inC ? 'Количество изменено' : 'Добавлено в корзину'); }} />}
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
      {a.length < 5 && <Offer skip={a} />}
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
