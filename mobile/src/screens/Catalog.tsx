// Витрина: главная, список с фильтрами, поиск, карточка товара, избранное
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, Pressable, RefreshControl, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACC, F, NAVY, OK, RED, useTheme } from '../theme';
import { CATS, catOf } from '../data';
import { EMPTY_F, useShop, type Filters } from '../store';
import { Grid } from '../components/ProductCard';
import { ReelButton, ReelsRow } from './Reels';
import {
  Bar, Btn, Chip, Chips, Empty, Foot, Glyph, Hr, Icon, IconBtn, imgSource, Lbl, Logo, Pill, ProductImage, Qty, Screen, Sec, Sheet, T, Field,
} from '../components/ui';

export function Home({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const { width } = useWindowDimensions();
  const [slide, setSlide] = useState(0);
  const sale = s.products.filter(p => p.disc > 0 && p.stock > 0).sort((a, b) => b.disc - a.disc).slice(0, 4);
  const neu = s.products.filter(s.isNew).sort((a, b) => b.created - a.created);
  const pop = [...s.products].sort((a, b) => s.sold(b.id) - s.sold(a.id) || +(b.stock > 0) - +(a.stock > 0));
  const banW = (width - 40) * 0.9;
  const open = (kind: string) => {
    const f: Filters = { ...s.f, cats: [], sale: kind === 'sale', neu: kind === 'neu' };
    if (kind.startsWith('cat:')) f.cats = [kind.slice(4)];
    s.setF(f); navigation.navigate('List');
  };
  const u = s.session && s.session.role === 'user' ? s.profile : null;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingTop: 6 }}>
        <Logo />
        {u && !!u.name && <View><T mute size={13}>Добрый день</T><T b size={18}>{u.name}</T></View>}
      </View>
      <Pressable onPress={() => navigation.navigate('Search')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.tile, borderRadius: 14, height: 52, paddingHorizontal: 14 }}>
        <Icon n="search" color={t.mute} /><T mute size={16} style={{ flex: 1 }}>Поиск товаров</T><Icon n="filter" color={t.mute} />
      </Pressable>
      {!s.loaded && !s.loadErr && <Empty title="Загружаем товары…" />}
      {!s.products.length && !!s.loadErr && <Empty icon="box" title="Не удалось загрузить товары"
        text={s.loadErr === 'slow' ? 'Нет ответа от базы. Проверьте интернет на телефоне и перезапустите приложение.' : 'Ошибка базы: ' + s.loadErr} />}
      {s.loaded && !s.loadErr && !s.products.length && <Empty icon="box" title="Товаров пока нет" text="Скоро здесь появятся товары." />}
      {sale.length > 0 && <>
        <Sec title="Специальные предложения" more="Все" onMore={() => open('sale')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={banW + 12} decelerationRate="fast" style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
          onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setSlide(Math.round(e.nativeEvent.contentOffset.x / (banW + 12)))} scrollEventThrottle={32}>
          {sale.map(p => {
            const src = imgSource(p);
            return (
              <Pressable key={p.id} onPress={() => navigation.navigate('Product', { id: p.id })} style={{ width: banW, minHeight: 170, backgroundColor: NAVY, borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,199,63,.18)' }} />
                <View style={{ flex: 1 }}>
                  <T xb size={40} color={ACC} style={{ lineHeight: 44 }}>{p.disc}%</T>
                  <T b size={16} color="#fff" style={{ marginTop: 8, marginBottom: 4 }}>{catOf(p.cat).n}</T>
                  <T size={13} color="rgba(255,255,255,.72)" numberOfLines={2}>{p.name}</T>
                </View>
                <View style={{ width: '42%', aspectRatio: 1, borderRadius: 16, backgroundColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                  {src ? <Image source={src} style={{ width: '100%', height: '100%' }} /> : <Glyph cat={p.cat} size={60} />}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {sale.map((_, i) => <View key={i} style={{ width: i === slide ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === slide ? t.btn : t.line }} />)}
        </View>
      </>}
      <ReelsRow />
      <Sec title="Категории" />
      <Chips>
        <Chip title="Все" on onPress={() => open('all')} />
        {CATS.map(c => <Chip key={c.id} title={c.n} onPress={() => open('cat:' + c.id)} />)}
      </Chips>
      {neu.length > 0 && <><Sec title="Новинки" more="Все" onMore={() => open('neu')} /><Grid items={neu.slice(0, 4)} /></>}
      {pop.length > 0 && <><Sec title="Популярное" more="Все" onMore={() => open('all')} /><Grid items={pop.slice(0, 6)} /></>}
      <T mute size={14} style={{ marginTop: 28 }}>Фото товаров — примеры, созданные ИИ. Владелец может заменить их своими.</T>
    </Screen>
  );
}

export function FilterSheet({ visible, onClose, onApply }: { visible: boolean; onClose: () => void; onApply?: () => void }) {
  const s = useShop();
  const [f, setF] = useState<Filters>(s.f);
  useEffect(() => { if (visible) setF(s.f); }, [visible]);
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
      <Chips wrap>{([['pop', 'Популярные'], ['new', 'Новые'], ['cheap', 'Дешевле'], ['exp', 'Дороже'], ['disc', 'Скидка']] as const).map(([k, l]) => <Chip key={k} title={l} on={f.sort === k} onPress={() => setF({ ...f, sort: k })} />)}</Chips>
      <T b size={16}>Показать</T>
      <Chips wrap>{([['sale', 'Акции'], ['neu', 'Новинки'], ['stock', 'В наличии']] as const).map(([k, l]) => <Chip key={k} title={l} on={f[k]} onPress={() => tog(k)} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn kind="ghost" title="Сбросить" style={{ flex: 1 }} onPress={() => { s.setF(EMPTY_F); onClose(); }} />
        <Btn title="Применить" style={{ flex: 1 }} onPress={() => { s.setF(f); onClose(); onApply && onApply(); }} />
      </View>
    </Sheet>
  );
}

export function List({ navigation }: any) {
  const s = useShop();
  const [fo, setFo] = useState(false);
  const f = s.f, a = s.filtered('');
  const title = f.sale && !f.cats.length ? 'Акции' : f.neu && !f.cats.length ? 'Новинки' : f.cats.length === 1 ? catOf(f.cats[0]).n : 'Все товары';
  return (
    <Screen>
      <Bar title={title} right={<><IconBtn n="search" label="Поиск" onPress={() => navigation.navigate('Search')} /><IconBtn n="filter" label="Фильтры" onPress={() => setFo(true)} /></>} />
      <Chips style={{ marginBottom: 16 }}>
        <Chip title="Все" on={!f.cats.length} onPress={() => s.setF({ ...f, cats: [] })} />
        {CATS.map(c => <Chip key={c.id} title={c.n} on={f.cats.includes(c.id)} onPress={() => s.setF({ ...f, cats: [c.id] })} />)}
      </Chips>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 14 }}>
        <T mute size={12}>Найдено: {a.length}</T>
        {s.fCount > 0 && <Pressable onPress={() => setFo(true)}><Pill>Фильтры: {s.fCount}</Pill></Pressable>}
      </View>
      {a.length ? <Grid items={a} /> : <Empty icon="search" title="Ничего не найдено" text="Попробуйте убрать часть фильтров." />}
      <FilterSheet visible={fo} onClose={() => setFo(false)} />
    </Screen>
  );
}

export function Search({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [q, setQ] = useState('');
  const [fo, setFo] = useState(false);
  const tm = useRef<any>(null);
  const change = (v: string) => { setQ(v); clearTimeout(tm.current); tm.current = setTimeout(() => s.addRecent(v), 1200); };
  useEffect(() => () => clearTimeout(tm.current), []);
  const res = q.trim() ? s.filtered(q) : null;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingTop: 6 }}>
        <IconBtn n="back" label="Назад" onPress={() => navigation.goBack()} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.tile, borderRadius: 14, height: 52, paddingHorizontal: 14 }}>
          <Icon n="search" color={t.mute} />
          <TextInput autoFocus value={q} onChangeText={change} onSubmitEditing={() => s.addRecent(q)} placeholder="Поиск товаров" placeholderTextColor={t.mute} returnKeyType="search" accessibilityLabel="Поиск"
            style={{ flex: 1, fontSize: 16, color: t.ink, fontFamily: F.r, height: '100%' }} />
          <Pressable onPress={() => setFo(true)} accessibilityLabel="Фильтры"><Icon n="filter" color={s.fCount ? t.ink : t.mute} /></Pressable>
        </View>
      </View>
      {res ? <>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 12 }}>
          <T b size={17} style={{ flex: 1 }} numberOfLines={1}>Результаты «{q}»</T><T mute size={14}>{res.length} шт</T>
        </View>
        {res.length ? <Grid items={res} /> : <Empty icon="search" title="Не найдено" text="К сожалению, по этому запросу ничего нет. Проверьте написание или попробуйте другое слово." />}
      </> : <>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, minHeight: 40 }}>
          <T b size={17}>Недавние</T>
          {s.recent.length > 0 && <Pressable onPress={s.clearRecent}><T b size={14}>Очистить</T></Pressable>}
        </View>
        {s.recent.length ? s.recent.map((r, i) => (
          <View key={r} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46, borderBottomWidth: 1, borderColor: t.line }}>
            <Pressable style={{ flex: 1, minHeight: 46, justifyContent: 'center' }} onPress={() => { setQ(r); s.addRecent(r); }}><T mute>{r}</T></Pressable>
            <IconBtn n="x" label="Удалить" color={t.mute} onPress={() => s.delRecent(i)} />
          </View>
        )) : <T mute size={14} style={{ marginTop: 8 }}>Здесь появятся ваши запросы.</T>}
        <Sec title="Часто ищут" />
        <Chips wrap>{['плед', 'сковорода', 'полотенце', 'лампа', 'крем', 'контейнеры'].map(w => <Chip key={w} title={w} onPress={() => { setQ(w); s.addRecent(w); }} />)}</Chips>
      </>}
      <FilterSheet visible={fo} onClose={() => setFo(false)} onApply={() => { if (!q.trim()) navigation.navigate('List'); }} />
    </Screen>
  );
}

export function ProductScreen({ route, navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const ins = useSafeAreaInsets();
  const p = s.P(route.params.id);
  const inC = p ? s.cart[p.id] || 0 : 0;
  const [q, setQ] = useState(inC || 1);
  if (!p) return <Screen><Bar /><Empty icon="box" title="Товар не найден" text="Возможно, его удалили." /></Screen>;
  const r = s.retail(p), w = p.whole ? Math.min(p.whole, r) : 0, fav = s.favs.includes(p.id), sold = s.sold(p.id);
  const u = s.unitFor(p, q), left = s.settings.th - q;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <ProductImage p={p} radius={0} style={{ width: '100%', maxHeight: 440 }} />
        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', marginTop: 18, marginBottom: 8 }}>
            <T xb size={24} style={{ flex: 1, lineHeight: 28 }}>{p.name}</T>
            <Pressable onPress={() => s.toggleFav(p.id)} accessibilityLabel="В избранное" hitSlop={6} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon n="heart" size={26} fill={fav ? t.ink : 'none'} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Pill>{catOf(p.cat).n}</Pill>
            {!!sold && <Pill>продано {sold}</Pill>}
            {!!p.disc && <Pill bg={RED} color="#fff">−{p.disc}%</Pill>}
            {s.isNew(p) && <Pill>новинка</Pill>}
            <T mute size={12}>{p.stock > 0 ? `в наличии ${p.stock} шт` : 'нет в наличии'}</T>
          </View>
          {s.owner && <SupNote pid={p.id} />}
          <Hr />
          <Lbl style={{ marginTop: 0 }}>Описание</Lbl>
          <T mute>{p.desc}</T>
          <ReelButton p={p} />
          <Lbl>Цена</Lbl>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <T xb size={20}>{s.money(r)}</T>{!!p.disc && <T mute size={13} style={{ textDecorationLine: 'line-through' }}>{s.money(p.price)}</T>}
          </View>
          {!!w && <View style={{ backgroundColor: t.tile, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginTop: 12 }}>
            <T size={14}>Оптовая цена <T b size={14} color={OK}>{s.money(w)}</T> за шт при заказе от {s.settings.th} шт</T>
          </View>}
          <Lbl>Количество</Lbl>
          <View style={{ flexDirection: 'row' }}><Qty value={q} onChange={n => setQ(Math.max(1, n))} /></View>
          {!!p.whole && <T mute size={14} style={{ marginTop: 8 }}>{left > 0 ? `Ещё ${left} шт — и цена станет ${s.money(w)} за шт` : `Применена оптовая цена: ${s.money(u)} за шт`}</T>}
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 20, top: ins.top + 8 }}>
        <IconBtn n="back" label="Назад" bg={t.bg} onPress={() => navigation.goBack()} />
      </View>
      <Foot>
        <View><T mute size={12}>Итого</T><T xb size={22}>{s.money(u * q)}</T></View>
        <Btn style={{ flex: 1 }} icon="cart" disabled={p.stock <= 0} title={p.stock > 0 ? (inC ? 'Обновить' : 'В корзину') : 'Нет в наличии'}
          onPress={() => { if (s.setCart(p.id, q)) s.toast('Корзина обновлена'); }} />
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
