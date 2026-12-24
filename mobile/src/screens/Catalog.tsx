// Витрина: главная, список с фильтрами, поиск, карточка товара, избранное
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ReviewsBlock, Stars } from './Reviews';
import { plural } from '../data';
import { Image, Linking, NativeScrollEvent, NativeSyntheticEvent, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { HomeLogo } from '../components/HomeLogo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, F, OK, RED, useTheme } from '../theme';
import { CATS, catOf, colorsOf, keyOf, SHIP } from '../data';
import { countF, EMPTY_F, hit, useShop, type Filters } from '../store';
import { Grid } from '../components/ProductCard';
import { ReelButton, ReelsRow } from './Reels';
import {
  Bar, Btn, card, Chip, Chips, Empty, Foot, Glyph, Hr, Icon, IconBtn, imgSource, Lbl, OptCard, OptLine, Pill, ProductImage, Qty, Screen, Sec, Sheet, T, Field,
} from '../components/ui';
import { ColorChips } from '../components/Colors';

const hi = () => { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
// Пока товары загружаются, показываем пустые карточки, а не «товаров нет»
function Skeleton() {
  const t = useTheme();
  const one = <View style={{ flex: 1, backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden', paddingBottom: 16, gap: 8 }}><View style={{ aspectRatio: 1, backgroundColor: t.tile }} /><View style={{ height: 12, borderRadius: 4, marginHorizontal: 12, backgroundColor: t.tile }} /><View style={{ height: 12, borderRadius: 4, marginHorizontal: 12, width: '40%', backgroundColor: t.tile }} /></View>;
  return <View accessibilityLabel="Загружаем товары" style={{ gap: 12, marginTop: 24 }}>{[0, 1].map(i => <View key={i} style={{ flexDirection: 'row', gap: 12 }}>{one}{one}</View>)}</View>;
}

export function Home({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [slide, setSlide] = useState(0);
  const sale = s.products.filter(p => p.disc > 0 && p.stock > 0).sort((a, b) => b.disc - a.disc).slice(0, 4);
  const neu = s.products.filter(s.isNew).sort((a, b) => b.created - a.created);
  const pop = [...s.products].sort((a, b) => s.sold(b.id) - s.sold(a.id) || +(b.stock > 0) - +(a.stock > 0));
  const banW = (width - 40) * 0.9;
  const catW = (width - 40 - 30) / 4;
  const open = (kind: string) => {
    const f: Filters = { ...EMPTY_F, cats: [], sale: kind === 'sale', neu: kind === 'neu' };
    if (kind.startsWith('cat:')) f.cats = [kind.slice(4)];
    s.setF(f); navigation.navigate('List');
  };
  const imgOf = (cat: string) => { const q = s.products.find(p => p.cat === cat && imgSource(p)); return q ? imgSource(q) : null; };
  // подборка видна, только когда в ней есть из чего выбрать
  const colls = COLLS.map(([title, sub, cat]) => ({ title, sub, cat, a: s.products.filter(p => p.cat === cat && imgSource(p)) })).filter(x => x.a.length > 1).map(x => ({ ...x, src: imgSource(x.a[1])! }));
  const u = s.session && s.session.role === 'user' ? s.profile : null;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView stickyHeaderIndices={[0]} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* шапка: желтоватая, полупрозрачная, с размытием под ней — прилипает сверху */}
        <View style={{ overflow: 'hidden' }}>
          <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,224,130,.38)' }]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: ins.top + 6, paddingBottom: 6, paddingHorizontal: 20, minHeight: 58 + ins.top }}>
            <HomeLogo />
            {u && !!u.name && <View style={{ flexShrink: 1 }}><T mute size={13}>{hi()}</T><T b size={18} numberOfLines={1}>{u.name}</T></View>}
          </View>
        </View>
        <View style={{ paddingHorizontal: 20 }}>
          <Pressable onPress={() => navigation.navigate('Search')} style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.sbox, borderRadius: 12, height: 52, paddingHorizontal: 14 }}>
            <Icon n="search" color={t.mute} /><T mute size={16} style={{ flex: 1 }}>Поиск товаров</T><Icon n="filter" color={t.mute} />
          </Pressable>
          {!s.products.length && !!s.loadErr && <Empty icon="box" title="Не удалось загрузить товары"
            text={s.loadErr === 'slow' ? 'Нет ответа от базы. Проверьте интернет на телефоне и перезапустите приложение.' : 'Ошибка базы: ' + s.loadErr} />}
          {sale.length > 0 && <>
            <Sec title="Скидки" more="Все" onMore={() => open('sale')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={banW + 12} decelerationRate="fast" style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
              onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setSlide(Math.round(e.nativeEvent.contentOffset.x / (banW + 12)))} scrollEventThrottle={32}>
              {sale.map(p => {
                const src = imgSource(p);
                return (
                  <Pressable key={p.id} onPress={() => navigation.navigate('Product', { id: p.id })} style={{ width: banW, height: 176, backgroundColor: RED, borderRadius: 16, flexDirection: 'row', overflow: 'hidden' }}>
                    <View style={{ flex: 1, paddingVertical: 18, paddingLeft: 18, paddingRight: 12 }}>
                      <T xb size={36} color={ACC} style={{ lineHeight: 40, letterSpacing: -1 }}>−{p.disc}%</T>
                      <T m size={15} color="#fff" numberOfLines={2} style={{ marginTop: 6, lineHeight: 20 }}>{p.name}</T>
                      <T xb size={16} color="#fff" style={{ marginTop: 'auto' }}>{s.money(s.retail(p))}</T>
                      <T size={13} color="rgba(255,255,255,.85)" style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>
                    </View>
                    <View style={{ width: '48%', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                      {src ? <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Glyph cat={p.cat} size={80} />}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
              {sale.map((_, i) => <View key={i} style={{ width: i === slide ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === slide ? RED : 'rgba(229,62,47,.25)' }} />)}
            </View>
          </>}
          <Sec title="Категории" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 14 }}>
            {CATS.slice(0, 8).map(c => {
              const src = imgOf(c.id);
              return (
                <Pressable key={c.id} onPress={() => open('cat:' + c.id)} style={{ width: catW, alignItems: 'center', gap: 6 }} accessibilityLabel={c.n}>
                  <View style={{ width: catW, height: catW, borderRadius: 14, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                    {src ? <Image source={src} style={{ width: '100%', height: '100%' }} /> : <Glyph cat={c.id} size={catW * 0.5} />}
                  </View>
                  <T m size={12} style={{ textAlign: 'center', lineHeight: 15 }} numberOfLines={2}>{c.n}</T>
                </Pressable>
              );
            })}
          </View>
          {colls.length > 0 && <>
            <Sec title="Подборки" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
              {colls.map(({ title, sub, cat, src }) => (
                <Pressable key={cat} onPress={() => open('cat:' + cat)} style={{ width: width * 0.56, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden', backgroundColor: t.card }}>
                  <Image source={src} style={{ width: '100%', height: 112 }} resizeMode="cover" />
                  <View style={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 }}><T b>{title}</T><T mute size={13}>{sub}</T></View>
                </Pressable>
              ))}
            </ScrollView>
          </>}
          <ReelsRow />
          {neu.length > 0 && <><Sec title="Новинки" more="Все" onMore={() => open('neu')} /><Grid items={neu.slice(0, 4)} /></>}
          {pop.length > 0 ? <><Sec title="Популярное" more="Все" onMore={() => open('all')} /><Grid items={pop.slice(0, 6)} /></>
            : !s.loaded ? !s.loadErr && <Skeleton />
            : !s.loadErr && <Empty icon="box" title="Товаров пока нет" text={s.owner ? 'Добавьте первый товар, и он сразу появится на витрине.' : 'Скоро выложим первые. Спросить о наличии можно в WhatsApp.'}>
                {!s.owner && !!s.waNum() && <Btn kind="ghost" icon="wa" title="Написать" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
              </Empty>}
        </View>
      </ScrollView>
    </View>
  );
}
const COLLS: [string, string, string][] = [['Для кухни', 'Посуда и хранение продуктов', 'kitchen'], ['Спальня', 'Пледы, бельё, полотенца', 'textile'], ['Порядок в доме', 'Корзины и контейнеры', 'storage']];

const SORTS = [['pop', 'Популярные'], ['new', 'Новые'], ['cheap', 'Дешевле'], ['exp', 'Дороже'], ['disc', 'Скидка']] as const;
const SORT_N = { pop: 'популярные', new: 'новые', cheap: 'дешевле', exp: 'дороже', disc: 'со скидкой' };
export function FilterSheet({ visible, onClose, value, onChange }: { visible: boolean; onClose: () => void; value: Filters; onChange: (f: Filters) => void }) {
  const [f, setF] = useState<Filters>(value);
  useEffect(() => { if (visible) setF(value); }, [visible]);
  const tog = (k: 'sale' | 'neu' | 'stock') => setF({ ...f, [k]: !f[k] });
  return (
    <Sheet visible={visible} onClose={onClose} title="Сортировка и фильтры">
      <T b size={16}>Категории</T>
      <Chips wrap>{CATS.map(c => <Chip key={c.id} title={c.n} on={f.cats.includes(c.id)} onPress={() => setF({ ...f, cats: f.cats.includes(c.id) ? f.cats.filter(x => x !== c.id) : [...f.cats, c.id] })} />)}</Chips>
      <T b size={16}>Цена</T>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="от" value={f.min} onChangeText={v => setF({ ...f, min: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
        <Field label="до" value={f.max} onChangeText={v => setF({ ...f, max: v.replace(/\D/g, '') })} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>
      <T b size={16}>Сортировка</T>
      <Chips wrap>{SORTS.map(([k, l]) => <Chip key={k} title={l} on={f.sort === k} onPress={() => setF({ ...f, sort: k })} />)}</Chips>
      <T b size={16}>Показать</T>
      <Chips wrap>{([['sale', 'Акции'], ['neu', 'Новинки'], ['stock', 'В наличии']] as const).map(([k, l]) => <Chip key={k} title={l} on={f[k]} onPress={() => tog(k)} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn kind="ghost" title="Сбросить" style={{ flex: 1 }} onPress={() => { onChange(EMPTY_F); onClose(); }} />
        <Btn title="Применить" style={{ flex: 1 }} onPress={() => { onChange(f); onClose(); }} />
      </View>
    </Sheet>
  );
}

export function List({ navigation }: any) {
  const s = useShop();
  const [fo, setFo] = useState(false), [so, setSo] = useState(false);
  const f = s.f, a = s.filtered('');
  const title = f.sale && !f.cats.length ? 'Акции' : f.neu && !f.cats.length ? 'Новинки' : f.cats.length === 1 ? catOf(f.cats[0]).n : 'Все товары';
  return (
    <Screen>
      <Bar title={title} right={<><IconBtn n="search" label="Поиск" onPress={() => navigation.navigate('Search')} /><IconBtn n="filter" label="Фильтры" onPress={() => setFo(true)} /></>} />
      <Chips style={{ marginBottom: 16 }}>
        <Chip title="Все" on={!f.cats.length} onPress={() => s.setF({ ...f, cats: [] })} />
        {CATS.map(c => <Chip key={c.id} title={c.n} on={f.cats.includes(c.id)} onPress={() => s.setF({ ...f, cats: [c.id] })} />)}
      </Chips>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 40, marginTop: -8, marginBottom: 8 }}>
        <T mute size={13}>{a.length} {plural(a.length, 'товар', 'товара', 'товаров')}</T>
        {s.fCount > 0 && <Pressable onPress={() => setFo(true)} hitSlop={8}><Pill>Фильтры: {s.fCount}</Pill></Pressable>}
        <Pressable onPress={() => setSo(true)} hitSlop={8} accessibilityLabel="Сортировка" style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 }}><T mute size={13}>Сначала</T><T b size={13}>{SORT_N[f.sort]}</T></Pressable>
      </View>
      {a.length ? <Grid items={a} /> : !s.loaded ? <Skeleton /> : s.fCount
        ? <Empty icon="search" title="Ничего не подошло" text="Попробуйте убрать часть фильтров."><Btn kind="ghost" title="Сбросить фильтры" style={{ alignSelf: 'stretch' }} onPress={() => s.setF(EMPTY_F)} /></Empty>
        : <Empty icon="box" title="Здесь пока пусто" text="В этом разделе ещё нет товаров." />}
      <FilterSheet visible={fo} onClose={() => setFo(false)} value={f} onChange={s.setF} />
      <Sheet visible={so} onClose={() => setSo(false)} title="Показать сначала">
        <OptCard>{SORTS.map(([k], i) => <OptLine key={k} title={SORT_N[k][0].toUpperCase() + SORT_N[k].slice(1)} radio={f.sort === k} last={i === SORTS.length - 1} onPress={() => { s.setF({ ...f, sort: k }); setSo(false); }} />)}</OptCard>
      </Sheet>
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingTop: 6 }}>
        <IconBtn n="back" label="Назад" onPress={() => navigation.goBack()} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.sbox, borderRadius: 12, height: 52, paddingHorizontal: 14 }}>
          <Icon n="search" color={t.mute} />
          <TextInput autoFocus value={q} onChangeText={change} onSubmitEditing={() => s.addRecent(q)} placeholder="Поиск товаров" placeholderTextColor={t.mute} returnKeyType="search" accessibilityLabel="Поиск"
            style={{ flex: 1, fontSize: 16, color: t.ink, fontFamily: F.r, height: '100%' }} />
          {!!q && <Pressable hitSlop={8} onPress={() => { clearTimeout(tm.current); setQ(''); }} accessibilityLabel="Очистить"><Icon n="x" size={18} color={t.mute} /></Pressable>}
          <Pressable hitSlop={8} onPress={() => setFo(true)} accessibilityLabel="Фильтры"><Icon n="filter" color={fc ? RED : t.mute} /></Pressable>
        </View>
      </View>
      {res ? <>
        {res.length > 0 && <T mute size={13} style={{ marginVertical: 12 }}>Нашли {res.length} {plural(res.length, 'товар', 'товара', 'товаров')}{fc ? ` · фильтры: ${fc}` : ''}</T>}
        {res.length ? <Grid items={res} /> : <Empty icon="search" title="Ничего не нашли" text={fc ? 'Попробуйте убрать фильтры или изменить запрос.' : 'Проверьте, нет ли опечатки, или спросите у нас.'}>
          {!!s.waNum() && !s.owner && <Btn kind="ghost" icon="wa" title="Спросить в WhatsApp" style={{ alignSelf: 'stretch' }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Есть ли у вас «' + q.trim() + '»?'))} />}
        </Empty>}
      </> : <>
        {s.recent.length > 0 && <Sec title="Недавние" more="Очистить" onMore={s.clearRecent} />}
        {s.recent.map((r, i) => (
          <View key={r} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46, borderBottomWidth: 1, borderColor: t.line }}>
            <Pressable style={{ flex: 1, minHeight: 46, justifyContent: 'center' }} onPress={() => { setQ(r); s.addRecent(r); }}><T mute>{r}</T></Pressable>
            <IconBtn n="x" label="Удалить" color={t.mute} onPress={() => s.delRecent(i)} />
          </View>
        ))}
        {pop.length > 0 && <><Sec title="Часто ищут" /><Chips wrap>{pop.map(w => <Chip key={w} title={w} onPress={() => { setQ(w); s.addRecent(w); }} />)}</Chips></>}
        <Sec title="Разделы" />
        <Chips wrap>{CATS.map(c => <Chip key={c.id} title={c.n} onPress={() => { s.setF({ ...EMPTY_F, cats: [c.id] }); navigation.navigate('List'); }} />)}</Chips>
      </>}
      <FilterSheet visible={fo} onClose={() => setFo(false)} value={f} onChange={v => { setF(v); if (!q.trim() && countF(v)) { s.setF(v); navigation.navigate('List'); } }} />
    </Screen>
  );
}

export function ProductScreen({ route, navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const p = s.P(route.params.id);
  const cs = colorsOf(p);
  const [col, setCol] = useState(''), color = cs.length === 1 ? cs[0] : cs.includes(col) ? col : '';
  const ready = !cs.length || !!color; // цвет выбран или не нужен
  const ck = p && ready ? keyOf(p.id, color) : null, inC = ck ? s.cart[ck] || 0 : 0, oth = p ? s.inCart(p.id, ck) : 0;
  const [q, setQ] = useState(inC || 1);
  if (!p) return <Screen><Bar /><Empty icon="box" title="Товар не найден" text="Возможно, его удалили." /></Screen>;
  const r = s.retail(p), w = p.whole ? Math.min(p.whole, r) : 0, fav = s.favs.includes(p.id), sold = s.sold(p.id);
  const u = s.unitFor(p, q + oth), left = s.settings.th - q - oth;
  const choose = (c: string) => { const n = s.cart[keyOf(p.id, c)]; if (n || inC) setQ(n || 1); setCol(c); };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <ProductImage p={p} radius={0} style={{ width: '100%', maxHeight: 440 }} />
        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', marginTop: 18, marginBottom: 8 }}>
            <T xb size={24} style={{ flex: 1, lineHeight: 28 }}>{p.name}</T>
            <Pressable onPress={() => s.toggleFav(p.id)} accessibilityLabel="В избранное" hitSlop={6} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
              <Icon n="heart" size={24} color={RED} fill={fav ? RED : 'none'} />
            </Pressable>
          </View>
          {(() => { const x = s.rstat(p.id); return x.n ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}><Stars v={x.r} /><T b size={14}>{x.r.toFixed(1)}</T><T mute size={14}>{x.n} {plural(x.n, 'отзыв', 'отзыва', 'отзывов')}</T></View> : null; })()}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Pill>{catOf(p.cat).n}</Pill>
            {!!sold && <Pill>продано {sold}</Pill>}
            {!!p.disc && <Pill bg={RED} color="#fff">−{p.disc}%</Pill>}
            {s.isNew(p) && <Pill>новинка</Pill>}
            <T mute size={12}>{p.stock > 0 ? `в наличии ${p.stock} шт` : 'нет в наличии'}</T>
          </View>
          {cs.length > 0 && <>
            <Lbl>{'Цвет' + (color ? ': ' + color : '')}</Lbl>
            <ColorChips colors={cs} on={color ? [color] : []} note={c => { const n = s.cart[keyOf(p.id, c)]; return n && !s.owner ? ` · ${n} шт` : ''; }} onPress={choose} />
          </>}
          {/* цена и количество — сразу под названием, чтобы не искать их под отзывами */}
          <View style={[card(t), { padding: 16, marginTop: 14, gap: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 }}>
                  <T xb size={24}>{s.money(r)}</T>{!!p.disc && <T mute size={14} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>}
                </View>
                {!!w && <T mute size={13}>от {s.settings.th} шт — <T b size={13} color={OK}>{s.money(w)}</T> за шт</T>}
              </View>
              <Qty value={q} onChange={n => { const mx = Math.max(1, p.stock - oth); if (n > mx) s.toast(`На складе только ${mx} шт`); setQ(Math.max(1, Math.min(mx, n))); }} />
            </View>
            {!!p.whole && <T mute size={13} style={{ borderTopWidth: 1, borderColor: t.line, paddingTop: 10 }}>{left > 0 ? `Ещё ${left} шт — и цена станет ${s.money(w)} за шт${cs.length > 1 ? ', цвета можно смешивать' : ''}` : `Применена оптовая цена: ${s.money(u)} за шт`}</T>}
          </View>
          {s.owner && <SupNote pid={p.id} />}
          {!s.owner && <View style={{ gap: 10, marginTop: 16 }}>
            {([['truck', `Доставка по Бишкеку: ${SHIP[1].d}, ${s.money(SHIP[1].p)}. Экспресс за 3 часа: ${s.money(SHIP[2].p)}`], ['box', 'Самовывоз бесплатно'], ['wallet', 'Оплата при получении или переводом']] as const).map(([i, x]) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10 }}><Icon n={i} size={20} color={RED} /><T size={14} style={{ flex: 1, lineHeight: 20 }}>{x}</T></View>
            ))}
          </View>}
          {!!s.waNum() && !s.owner && <Btn kind="ghost" icon="wa" title="Спросить о товаре" style={{ marginTop: 12 }} onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по товару «' + p.name + '»'))} />}
          {!!p.desc && <><Hr /><Lbl style={{ marginTop: 0 }}>Описание</Lbl><T mute>{p.desc}</T></>}
          <ReelButton p={p} />
          <ReviewsBlock p={p} />
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 20, top: ins.top + 8 }}>
        <IconBtn n="back" label="Назад" bg={t.bg} onPress={() => navigation.goBack()} />
      </View>
      <Foot>
        <View><T mute size={12}>Итого</T><T xb size={22}>{s.money(u * q)}</T></View>
        {!s.owner && <Btn style={{ flex: 1 }} disabled={p.stock <= 0} title={p.stock <= 0 ? 'Нет в наличии' : !ready ? 'Выберите цвет' : !inC ? 'В корзину' : inC === q ? 'Перейти в корзину' : `Изменить на ${q} шт`}
          onPress={() => { if (!ck) { s.toast('Выберите цвет'); return; } if (inC && inC === q) { navigation.popToTop(); navigation.navigate('Tabs', { screen: 'Cart' }); } else if (s.setCart(ck, q)) s.toast(inC ? 'Количество изменено' : 'Добавлено в корзину'); }} />}
      </Foot>
    </View>
  );
}

export function Favs({ navigation }: any) {
  const s = useShop();
  const a = s.favs.map(s.P).filter(Boolean) as any[];
  return (
    <Screen>
      <Bar title="Избранное" noBack={!navigation.canGoBack() || navigation.getState().type === 'tab'} />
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
      <View style={{ backgroundColor: t.tile, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon n="truck" size={18} />
        <T size={14} style={{ flex: 1 }}>Поставщик: <T b size={14}>{x ? x.name : 'нет, свой товар'}</T></T>
      </View>
      <T mute size={12} style={{ marginTop: 4 }}>Видите только вы</T>
    </View>
  );
}
