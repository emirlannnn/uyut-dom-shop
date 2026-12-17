// Панель владельца: сводка, товары и остатки, заказы, настройки
import React, { useEffect, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { F, RED, WARN, useTheme } from '../theme';
import { CATS, STAT, type Order, type Product, type Settings, type Status } from '../data';
import { useShop } from '../store';
import { daysAgo } from '../util';
import { Bar, Btn, Check, Chip, Chips, Empty, Field, Icon, imgSource, ProductImage, Screen, Sec, Seg, Sheet, T } from '../components/ui';
import { NotifCard, OrderCard } from './Account';

export function Admin({ navigation, route }: any) {
  const s = useShop();
  const t = useTheme();
  const [tab, setTab] = useState<string>(route?.params?.tab || 'sum');
  const [edit, setEdit] = useState<Product | 'new' | null>(null);
  const [aq, setAq] = useState('');
  const [of, setOf] = useState<string>('all');
  useEffect(() => { if (route?.params?.tab) setTab(route.params.tab); }, [route?.params?.tab]);
  if (!s.owner) return <Screen><Bar noBack title="Панель владельца" /><Empty icon="chart" title="Только для владельца" /></Screen>;

  const seg = <><Bar noBack title="Панель владельца" />
    <Seg items={[['sum', 'Сводка'], ['prod', 'Товары'], ['ord', 'Заказы' + (s.nNew ? ' •' : '')], ['set', 'Настройки']]} value={tab} onChange={setTab} /></>;
  const row = (p: Product) => (
    <View key={p.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
      <View style={{ width: 60 }}><ProductImage p={p} radius={14} /></View>
      <View style={{ flex: 1 }}>
        <T b size={14}>{p.name}</T>
        <T b size={12} color={p.stock === 0 ? RED : p.stock < 10 ? WARN : t.ink}>Остаток: {p.stock} шт</T>
        <T mute size={12}>{s.money(s.retail(p))}{p.whole ? ` · опт ${s.money(p.whole)}` : ''}{p.disc ? ` · −${p.disc}%` : ''}</T>
      </View>
      <Pressable onPress={() => setEdit(p)} style={{ borderWidth: 2, borderColor: t.ink, borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' }}><T b size={13}>Изменить</T></Pressable>
    </View>
  );

  let body: React.ReactNode;
  if (tab === 'prod') {
    const list = s.products.filter(p => !aq || p.name.toLowerCase().includes(aq.toLowerCase())).sort((a, b) => a.stock - b.stock);
    body = <>
      {s.loaded && !s.products.length && <Btn kind="ghost" title="Загрузить демо-товары (24 шт)" style={{ marginBottom: 12 }} onPress={s.seedCloud} />}
      <Btn icon="plus" title="Добавить товар" onPress={() => setEdit('new')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.tile, borderRadius: 14, height: 52, paddingHorizontal: 14, marginTop: 14, marginBottom: 4 }}>
        <Icon n="search" color={t.mute} />
        <TextInput value={aq} onChangeText={setAq} placeholder="Найти товар" placeholderTextColor={t.mute} style={{ flex: 1, fontSize: 16, color: t.ink, fontFamily: F.r, height: '100%' }} />
      </View>
      {list.length ? list.map(row) : <T mute size={14}>Ничего не найдено.</T>}
    </>;
  } else if (tab === 'ord') {
    const a = s.orders.filter(o => of === 'all' || o.status === of).sort((x, y) => y.date - x.date);
    body = <>
      <Chips style={{ marginBottom: 14 }}>
        {[['all', 'Все'] as [string, string], ...Object.entries(STAT)].map(([k, l]) => <Chip key={k} on={of === k} onPress={() => setOf(k)} title={`${l} (${k === 'all' ? s.orders.length : s.orders.filter(o => o.status === k).length})`} />)}
      </Chips>
      {a.length ? a.map(o => (
        <OrderCard key={o.id} o={o} admin>
          <OrderWarn o={o} />
          <T m size={14} style={{ marginTop: 6 }}>Статус</T>
          <Chips wrap>{(Object.keys(STAT) as Status[]).map(k => <Chip key={k} title={STAT[k]} on={o.status === k} onPress={() => s.setStatus(o, k)} />)}</Chips>
        </OrderCard>
      )) : <Empty title="Заказов нет" />}
    </>;
  } else if (tab === 'set') {
    body = <SettingsForm />;
  } else {
    const act = s.orders.filter(o => o.status !== 'cancel'), rev = act.reduce((a, o) => a + o.total, 0);
    const low = s.products.filter(p => p.stock < 10).sort((a, b) => a.stock - b.stock);
    const top = s.products.map(p => [p, s.sold(p.id)] as const).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top[0] ? top[0][1] : 1;
    const kpi = (v: string | number, l: string) => <View style={{ flex: 1, backgroundColor: t.tile, borderRadius: 20, padding: 16 }}><T xb size={24} color={t.btn} numberOfLines={1} adjustsFontSizeToFit>{v}</T><T mute size={13}>{l}</T></View>;
    body = <>
      <NotifCard owner />
      <View style={{ gap: 12, marginBottom: 8 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>{kpi(s.orders.filter(o => o.status === 'new').length, 'новых заказов')}{kpi(act.length, 'заказов всего')}</View>
        <View style={{ flexDirection: 'row', gap: 12 }}>{kpi(s.money(rev), 'выручка')}{kpi(s.products.length, 'товаров')}</View>
      </View>
      <Sec title="Заканчиваются" more="Все товары" onMore={() => setTab('prod')} />
      {low.length ? low.map(row) : <T mute size={14}>Все товары в достатке.</T>}
      <Sec title="Продаётся лучше всего" />
      {top.length ? top.map(([p, q]) => (
        <View key={p.id} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T size={14} style={{ flex: 1 }}>{p.name}</T><T b size={14}>{q} шт</T></View>
          <View style={{ height: 8, backgroundColor: t.tile, borderRadius: 4 }}><View style={{ height: 8, borderRadius: 4, backgroundColor: t.ink, width: `${q / mx * 100}%` }} /></View>
        </View>
      )) : <T mute size={14}>Продаж пока нет.</T>}
    </>;
  }
  return (
    <Screen>
      {seg}{body}
      <EditSheet p={edit} onClose={() => setEdit(null)} />
    </Screen>
  );
}

function OrderWarn({ o }: { o: Order }) {
  const s = useShop();
  const t = useTheme();
  const w: string[] = [], sum = (o.items || []).reduce((a, i) => a + i.unit * i.qty, 0);
  if (Math.abs(sum - o.goods) > 1) w.push(`сумма товаров не сходится (${s.money(sum)} вместо ${s.money(o.goods)})`);
  const low = (o.items || []).filter(i => { const p = s.P(i.pid); return p && i.unit < s.unitFor(p, i.qty) - 1; });
  if (low.length) w.push('цена ниже текущей: ' + low.map(i => i.name).join(', '));
  if (o.promo) { const pr = s.promos.find(x => x.code === o.promo); if (!pr) w.push('промокода ' + o.promo + ' нет в настройках'); else if ((o.disc || 0) > Math.round(o.goods * pr.pct / 100) + 1) w.push('скидка больше, чем даёт промокод'); }
  if (o.total !== o.goods - (o.disc || 0) + (o.ship || 0)) w.push('итог не равен товары − скидка + доставка');
  if (!w.length) return null;
  return <View style={{ backgroundColor: t.warnBg, borderRadius: 14, padding: 12, marginVertical: 8 }}><T size={13} color={t.warnInk}>⚠ Проверьте заказ: {w.join('; ')}. Возможно, цены изменили после заказа или заказ подделан.</T></View>;
}

function SettingsForm() {
  const s = useShop();
  const [v, setV] = useState<Settings>(s.settings);
  useEffect(() => setV(s.settings), [s.settings]);
  const n = (x: string) => x.replace(/\D/g, '');
  return (
    <View style={{ gap: 14 }}>
      <Field label="Название магазина" value={v.name} onChangeText={x => setV({ ...v, name: x })} />
      <Field label="Валюта" value={v.cur} onChangeText={x => setV({ ...v, cur: x })} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field style={{ flex: 1 }} label="Опт от (шт)" keyboardType="number-pad" value={String(v.th)} onChangeText={x => setV({ ...v, th: +n(x) as any })} />
        <Field style={{ flex: 1 }} label="Новинка (дней)" keyboardType="number-pad" value={String(v.newDays)} onChangeText={x => setV({ ...v, newDays: +n(x) as any })} />
      </View>
      <Field label="Промокоды (по одному в строке: КОД процент описание)" multiline value={v.promos} onChangeText={x => setV({ ...v, promos: x })} />
      <Btn title="Сохранить" onPress={() => {
        if (!v.name.trim() || !v.cur.trim()) { s.toast('Заполните название и валюту'); return; }
        s.saveSettings({ ...v, name: v.name.trim(), cur: v.cur.trim(), th: Math.max(2, +v.th || 10), newDays: Math.max(1, +v.newDays || 14) });
      }} />
    </View>
  );
}

function EditSheet({ p, onClose }: { p: Product | 'new' | null; onClose: () => void }) {
  const s = useShop();
  const t = useTheme();
  const isNewP = p === 'new';
  const base = p && p !== 'new' ? p : null;
  const [d, setD] = useState({ name: '', cat: 'kitchen', price: '', whole: '', stock: '', disc: '0', desc: '', img: '' });
  const [neu, setNeu] = useState(false), [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!p) return;
    setSure(false);
    if (base) { setD({ name: base.name, cat: base.cat, price: String(base.price), whole: base.whole ? String(base.whole) : '', stock: String(base.stock), disc: String(base.disc || 0), desc: base.desc || '', img: base.img || '' }); setNeu(s.isNew(base)); }
    else setD({ name: '', cat: 'kitchen', price: '', whole: '', stock: '', disc: '0', desc: '', img: '' });
  }, [p]);
  const num = (x: string) => x.replace(/\D/g, '');
  async function pick() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0], m = 600;
    try {
      const ctx = ImageManipulator.manipulate(a.uri);
      if (a.width && a.height && Math.max(a.width, a.height) > m) ctx.resize(a.width >= a.height ? { width: m } : { height: m });
      const img = await ctx.renderAsync();
      const out = await img.saveAsync({ compress: 0.8, format: SaveFormat.JPEG, base64: true });
      setD(x => ({ ...x, img: 'data:image/jpeg;base64,' + out.base64 }));
      s.toast('Новое фото загружено');
    } catch { s.toast('Не удалось открыть фото'); }
  }
  async function save() {
    if (!d.name.trim() || !(+d.price > 0) || d.stock === '') { s.toast('Заполните название, цену и остаток'); return; }
    const data: any = { name: d.name.trim(), cat: d.cat, price: +d.price, whole: +d.whole || 0, stock: Math.max(0, +d.stock || 0), disc: Math.min(90, Math.max(0, +d.disc || 0)), desc: d.desc.trim(), img: d.img };
    if (base) {
      const was = s.isNew(base);
      if (neu && !was) data.created = Date.now();
      if (!neu && was) data.created = daysAgo(s.settings.newDays + 1);
    }
    setBusy(true);
    const ok = await s.saveProduct(base ? base.id : null, data);
    setBusy(false);
    if (ok) onClose();
  }
  const preview = base ? imgSource({ ...base, img: d.img }) : d.img ? { uri: d.img } : null;
  return (
    <Sheet visible={!!p} onClose={onClose} title={isNewP ? 'Новый товар' : 'Изменить товар'}>
      <Field label="Название" value={d.name} onChangeText={x => setD({ ...d, name: x })} />
      <T m size={14}>Категория</T>
      <Chips wrap>{CATS.map(c => <Chip key={c.id} title={c.n} on={d.cat === c.id} onPress={() => setD({ ...d, cat: c.id })} />)}</Chips>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field style={{ flex: 1 }} label="Цена" keyboardType="number-pad" value={d.price} onChangeText={x => setD({ ...d, price: num(x) })} />
        <Field style={{ flex: 1 }} label="Опт. цена" keyboardType="number-pad" placeholder={`от ${s.settings.th} шт`} value={d.whole} onChangeText={x => setD({ ...d, whole: num(x) })} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field style={{ flex: 1 }} label="Остаток, шт" keyboardType="number-pad" value={d.stock} onChangeText={x => setD({ ...d, stock: num(x) })} />
        <Field style={{ flex: 1 }} label="Скидка, %" keyboardType="number-pad" value={d.disc} onChangeText={x => setD({ ...d, disc: num(x) })} />
      </View>
      <Field label="Описание" multiline value={d.desc} onChangeText={x => setD({ ...d, desc: x })} />
      <T m size={14}>Фото</T>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: t.tile, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {preview ? <Image source={preview} style={{ width: '100%', height: '100%' }} /> : <Icon n="image" color={t.mute} />}
        </View>
        <Btn kind="ghost" icon="image" title={preview ? 'Заменить фото' : 'Выбрать фото'} style={{ flex: 1 }} onPress={pick} />
      </View>
      {!preview && <T mute size={13}>Без фото будет показан значок категории</T>}
      {!isNewP && <Check label="Показывать в новинках" value={neu} onChange={setNeu} />}
      <Btn title="Сохранить" loading={busy} onPress={save} />
      {base && <Btn kind="red" title={sure ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить товар'} onPress={() => { if (!sure) { setSure(true); return; } s.deleteProduct(base.id); onClose(); }} />}
      <Btn kind="ghost" title="Отмена" onPress={onClose} />
    </Sheet>
  );
}
