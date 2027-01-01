// Панель владельца: сводка, товары и остатки, заказы, настройки
import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { ACC, F, INK, OK, RED, WARN, useTheme } from '../theme';
import { CATS, COLORS, MAX_COL, STAT, colorsOf, initials, plural, MAX_PICB, MAX_PICS, type Order, type Pic, type Product, type Settings, type Status, type Supplier, SHIP, shipOf, TERMS, termOf, type TermKey, WA_DEF } from '../data';
import { nrm, useShop } from '../store';
import { daysAgo, fmtPh, normPh, okQty } from '../util';
import { Bar, Btn, card, Check, Chip, Chips, Empty, Field, Icon, Lbl, Photo, ProductImage, Screen, Sec, Seg, Sheet, SupLine, T } from '../components/ui';
import { BgCutter, type Cutter } from '../components/BgCutter';
import { ColorChips } from '../components/Colors';
import { NotifCard, OrderCard } from './Account';

// Следующий шаг заказа одной кнопкой
const NEXT: Partial<Record<Status, [Status, string]>> = { new: ['work', 'Начать сборку'], work: ['ship', 'Передать в доставку'], ship: ['done', 'Отметить доставленным'] };

export function Admin({ navigation, route }: any) {
  const s = useShop();
  const t = useTheme();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<string>(route?.params?.tab || 'sum');
  const [edit, setEdit] = useState<Product | 'new' | null>(null);
  const [aq, setAq] = useState('');
  const [of, setOf] = useState<string>('all');
  const [sad, setSad] = useState(false);
  useEffect(() => { if (route?.params?.tab) setTab(route.params.tab); }, [route?.params?.tab]);
  if (!s.owner) return <Screen><Bar noBack title="Панель владельца" /><Empty icon="chart" title="Только для владельца" /></Screen>;

  const seg = <Seg scroll items={[['sum', 'Сводка'], ['prod', 'Товары'], ['ord', 'Заказы', s.nNew || undefined], ['sup', 'Поставщики'], ['set', 'Настройки']]} value={tab} onChange={setTab} />;
  const row = (p: Product) => (
    <View key={p.id} style={{ flexDirection: 'row', gap: 13, paddingVertical: 14, borderBottomWidth: 1, borderColor: t.line }}>
      <View style={{ width: 68 }}><ProductImage p={p} radius={14} /></View>
      <View style={{ flex: 1 }}>
        <T b style={{ lineHeight: 20 }}>{p.name}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10, marginTop: 2 }}><T b size={16}>{s.money(s.retail(p))}</T>{!!p.disc && <T b size={14} color={RED}>−{p.disc}%</T>}{!!p.whole && <T mute size={14}>опт {s.money(p.whole)}</T>}</View>
        <CostLine p={p} />
        {colorsOf(p).length > 0 && <T mute size={13}>Цвета: {colorsOf(p).join(', ')}</T>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, marginTop: 7 }}><Stock n={p.stock} /><SupLine pid={p.id} /></View>
      </View>
      <EditBtn name={p.name} onPress={() => setEdit(p)} />
    </View>
  );

  let body: React.ReactNode;
  if (tab === 'prod') {
    const list = s.products.filter(p => nrm(p.name).includes(nrm(aq).trim())).sort((a, b) => a.stock - b.stock);
    body = <>
      <Btn icon="plus" title="Добавить товар" onPress={() => setEdit('new')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 27, height: 54, paddingHorizontal: 14, marginTop: 14, marginBottom: 4 }}>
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
        <OrderCard key={o.id} o={o} admin warn={<OrderWarn o={o} />}>
          {NEXT[o.status] && <Btn title={NEXT[o.status]![1]} onPress={() => s.setStatus(o, NEXT[o.status]![0])} />}
          <T m size={14} style={{ marginBottom: -6 }}>Статус</T>
          <Chips wrap>{(Object.keys(STAT) as Status[]).map(k => <Chip key={k} title={STAT[k]} on={o.status === k} onPress={() => s.setStatus(o, k)} />)}</Chips>
          {o.status === 'cancel' && <DeleteOrder o={o} />}
        </OrderCard>
      )) : <Empty title="Заказов нет" />}
    </>;
  } else if (tab === 'set') {
    body = <SettingsForm />;
  } else if (tab === 'sup') {
    body = <Suppliers onEditProduct={p => setEdit(p)} />;
  } else {
    const act = s.orders.filter(o => o.status !== 'cancel'), rev = act.reduce((a, o) => a + o.total, 0);
    const low = s.products.filter(p => p.stock < 10).sort((a, b) => a.stock - b.stock);
    const top = s.products.map(p => [p, s.sold(p.id)] as const).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top[0] ? top[0][1] : 1;
    const kpi = (v: string | number, l: string, go?: string, hot?: boolean, first?: boolean) => <Pressable disabled={!go} onPress={() => go && setTab(go)} style={[card(t), { flex: 1, padding: width < 350 ? 12 : 16 }, hot ? { backgroundColor: ACC, borderColor: ACC } : first && { backgroundColor: '#FFF7DE', borderColor: '#F3E9C9' }]}><T xb size={width < 350 ? 18 : 24} numberOfLines={1} adjustsFontSizeToFit>{v}</T><T mute={!hot} size={14}>{l}</T></Pressable>, nn = s.orders.filter(o => o.status === 'new').length;
    body = <>
      <View style={{ gap: 12, marginBottom: 8 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>{kpi(nn, plural(nn, 'новый заказ', 'новых заказа', 'новых заказов'), 'ord', nn > 0, true)}{kpi(act.length, plural(act.length, 'заказ', 'заказа', 'заказов') + ' всего', 'ord')}</View>
        <View style={{ flexDirection: 'row', gap: 12 }}>{kpi(s.money(rev), 'выручка')}{kpi(s.products.length, plural(s.products.length, 'товар', 'товара', 'товаров'), 'prod')}</View>
      </View>
      <ProfitCard />
      <NotifCard owner />
      <Sec title="Заканчиваются" more="Все товары" onMore={() => setTab('prod')} />
      {low.length ? low.map(row) : <T mute size={14}>Все товары в достатке.</T>}
      <Sec title="Лидеры продаж" />
      {top.length ? top.map(([p, q]) => (
        <View key={p.id} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T size={14} style={{ flex: 1 }}>{p.name}</T><T b size={14}>{q} шт</T></View>
          <View style={{ height: 10, marginTop: 5, backgroundColor: t.tile, borderRadius: 5 }}><View style={{ height: 10, borderRadius: 5, backgroundColor: t.ink, width: `${q / mx * 100}%` }} /></View>
        </View>
      )) : <T mute size={14}>Продаж пока нет.</T>}
    </>;
  }
  return (
    <Screen foot={tab === 'sum' ? <>
      <View><T mute size={13}>За эту неделю</T><T xb size={20}>{s.money(s.sadaka(0).sum)}</T></View>
      <Btn icon="heart" title="Садака 10%" style={{ flex: 1 }} onPress={() => setSad(true)} />
    </> : undefined}>
      <Bar noBack title="Панель владельца" />
      {seg}{body}
      <SadakaSheet visible={sad} onClose={() => setSad(false)} />
      <EditSheet p={edit} onClose={() => setEdit(null)} />
    </Screen>
  );
}

// Остаток на складе: мало — жёлтый, нет — красный
function Stock({ n }: { n: number }) {
  const t = useTheme(), [bg, fg] = n === 0 ? ['#FBE6E0', '#A82318'] : n < 10 ? ['#FFF0C2', '#6B4400'] : [t.tile, t.ink];
  return <View style={{ backgroundColor: bg, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 }}><T b size={13} color={fg}>{n === 0 ? 'Нет в наличии' : `${n} шт`}</T></View>;
}
function EditBtn({ name, onPress }: { name: string; onPress: () => void }) {
  const t = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={'Изменить: ' + name} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><Icon n="edit" size={20} /></Pressable>;
}

// ---- себестоимость и прибыль: видит только владелец
const markup = (price: number, cost: number) => (cost > 0 ? (price / cost - 1) * 100 : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;
const sign = (n: number) => (n < 0 ? RED : OK);
function CostLine({ p }: { p: Product }) {
  const s = useShop();
  const c = s.costOf(p.id);
  if (!c) return <T size={13} color={WARN}>Себестоимость не указана</T>;
  const a = s.retail(p) - c, w = s.wholeOf(p);
  return <>
    <T mute size={13}>Себестоимость: <T b size={13}>{s.money(c)}</T></T>
    <T mute size={13}>Прибыль: <T b size={13} color={sign(a)}>{s.money(a)}</T>{!!w && <>, опт <T b size={13} color={sign(w - c)}>{s.money(w - c)}</T></>}</T>
  </>;
}
function CalcBox({ title, rows, total, after, style }: { title?: string; rows: [string, string][]; total: number; after?: [string, string]; style?: any }) {
  const s = useShop();
  const t = useTheme();
  const line = (l: string, v: string, big?: boolean) => (
    <View key={l} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 8 }}>
      <T mute size={14}>{l}</T><T b={!big} xb={big} size={big ? 20 : 15} color={big ? sign(total) : undefined}>{v}</T>
    </View>
  );
  return (
    <View style={[card(t), { padding: 16, gap: 7 }, style]}>
      {!!title && <T b size={14}>{title}</T>}
      {rows.map(([l, v]) => line(l, v))}
      {line('Прибыль', s.money(total), true)}
      {after && line(after[0], after[1])}
    </View>
  );
}
// Мини-панель садака: 10% от прибыли за выбранную неделю
function SadakaSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useShop();
  const t = useTheme();
  const [n, setN] = useState(0);
  useEffect(() => { if (visible) setN(0); }, [visible]);
  const x = s.sadaka(n), end = new Date(x.b); end.setDate(end.getDate() - 1);
  const day = (d: Date) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const old = s.orders.some(o => o.date < +x.a);
  const arrow = (to: number, on: boolean, label: string, flip?: boolean) => (
    <Pressable disabled={!on} onPress={() => setN(to)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !on }}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.25, transform: [{ scaleX: flip ? -1 : 1 }] }}><Icon n="back" /></Pressable>
  );
  const line = (l: string, v: string, color?: string, big?: boolean) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 8 }}>
      <T mute size={14}>{l}</T><T b={!big} xb={big} size={big ? 20 : 15} color={color}>{v}</T>
    </View>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title="Садака">
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {arrow(n + 1, old, 'Предыдущая неделя')}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T b>{n === 0 ? 'Эта неделя' : n === 1 ? 'Прошлая неделя' : `${n} ${plural(n, 'неделю', 'недели', 'недель')} назад`}</T>
          <T mute size={14}>{day(x.a)} – {day(end)}</T>
        </View>
        {arrow(n - 1, n > 0, 'Следующая неделя', true)}
      </View>
      <View style={[card(t), { padding: 16, gap: 7 }]}>
        {line('Продано товаров на', s.money(x.rev))}
        {line('Себестоимость', s.money(x.cost))}
        {line('Прибыль', s.money(x.profit), sign(x.profit))}
        {line('Садака 10%', s.money(x.sum), undefined, true)}
      </View>
      <T mute size={13}>{n ? '' : 'Неделя ещё идёт, сумма обновляется с каждым заказом. '}{x.profit < 0 ? 'За неделю убыток, поэтому садака 0. ' : ''}Без доставки и отменённых заказов.{x.no ? ` Не посчитано: ${s.money(x.miss)} — у ${x.no} ${plural(x.no, 'товара', 'товаров', 'товаров')} не указана себестоимость.` : ''}</T>
      <Btn kind="ghost" title="Закрыть" onPress={onClose} />
    </Sheet>
  );
}
function ProfitCard() {
  const s = useShop();
  const x = s.profitSum();
  return <>
    <Sec title="Прибыль" />
    <CalcBox rows={[['Продано товаров на', s.money(x.rev)], ['Себестоимость', s.money(x.cost)]]} total={x.profit} />
    <T mute size={12} style={{ marginTop: 8 }}>Со скидками по промокодам, без доставки и отменённых заказов.{x.no ? ` Не посчитано: ${s.money(x.miss)} — у ${x.no} ${plural(x.no, 'товара', 'товаров', 'товаров')} не указана себестоимость.` : ''}</T>
  </>;
}

// Удаление в два нажатия, как у товара и поставщика
function DeleteOrder({ o }: { o: Order }) {
  const s = useShop();
  const [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  return <Btn kind="red" disabled={busy} title={sure ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить заказ'} onPress={async () => {
    if (!sure) { setSure(true); return; }
    setBusy(true); await s.deleteOrder(o); setBusy(false); setSure(false);
  }} />;
}

function OrderWarn({ o }: { o: Order }) {
  const s = useShop();
  const t = useTheme();
  const w: string[] = [], sum = (o.items || []).reduce((a, i) => a + i.unit * i.qty, 0);
  if (Math.abs(sum - o.goods) > 1) w.push(`сумма товаров не сходится (${s.money(sum)} вместо ${s.money(o.goods)})`);
  const low = (o.items || []).filter(i => { const p = s.P(i.pid); return p && i.unit < s.unitFor(p, i.qty) - 1; });
  if (low.length) w.push('цена ниже текущей: ' + low.map(i => i.name).join(', '));
  if ((o.items || []).some(i => !okQty(i.qty))) w.push('странное количество товара');
  if ((o.items || []).some(i => i.colors?.length && i.colors.reduce((a, c) => a + c.q, 0) !== i.qty)) w.push('количество по цветам не сходится');
  if (!['done', 'cancel'].includes(o.status)) { const no = (o.items || []).filter(i => !s.P(i.pid)); if (no.length) w.push('таких товаров нет в магазине: ' + no.map(i => i.name).join(', ')); }
  if (!o.promo && (o.disc || 0) > 0) w.push('скидка ' + s.money(o.disc) + ' без промокода');
  if (o.promo) { const pr = s.promos.find(x => x.code === o.promo); if (!pr) w.push('промокода ' + o.promo + ' нет в настройках'); else if ((o.disc || 0) > Math.round(o.goods * pr.pct / 100) + 1) w.push('скидка больше, чем даёт промокод'); }
  if (o.total !== o.goods - (o.disc || 0) + (o.ship || 0)) w.push('итог не равен товары − скидка + доставка');
  if (!w.length) return null;
  return <View style={{ backgroundColor: t.warnBg, borderRadius: 14, padding: 12 }}><T size={13} color={t.warnInk}><T b size={13} color={t.warnInk}>Проверьте заказ:</T> {w.join('; ')}. Возможно, цены изменили после заказа или заказ подделан.</T></View>;
}

function SettingsForm() {
  const s = useShop();
  const [v, setV] = useState<Settings>(s.settings);
  // Пока поле правят, в нём то, что набрано, в том числе пусто; стандартный текст подставится при сохранении
  const terms0 = (x: Settings) => Object.fromEntries((Object.keys(TERMS) as TermKey[]).map(k => [k, termOf(x, k)])) as Record<TermKey, string>;
  const price0 = (x: Settings) => ({ std: String(shipOf(x, 'std').p), exp: String(shipOf(x, 'exp').p) });
  const [tm, setTm] = useState(() => terms0(s.settings)), [pr, setPr] = useState(() => price0(s.settings));
  useEffect(() => { setV(s.settings); setTm(terms0(s.settings)); setPr(price0(s.settings)); }, [s.settings]);
  const tf = (k: TermKey, label: string, half?: boolean) => <Field style={half ? { flex: 1 } : undefined} label={label} maxLength={80} placeholder={TERMS[k]} value={tm[k]} onChangeText={x => setTm({ ...tm, [k]: x })} />;
  const pf = (k: 'std' | 'exp', label: string) => <Field style={{ flex: 1, opacity: s.shipOk ? 1 : 0.5 }} editable={s.shipOk} label={`${label}, ${v.cur}`} keyboardType="number-pad" maxLength={6} value={pr[k]} onChangeText={x => setPr({ ...pr, [k]: n(x) })} />;
  const n = (x: string) => x.replace(/\D/g, '');
  return (
    <View style={{ gap: 14 }}>
      <Field label="Название магазина" value={v.name} onChangeText={x => setV({ ...v, name: x })} />
      <Field label="Валюта" value={v.cur} onChangeText={x => setV({ ...v, cur: x })} />
      <Field label="Новинка (дней)" keyboardType="number-pad" value={String(v.newDays)} onChangeText={x => setV({ ...v, newDays: +n(x) as any })} />
      <T h size={22} style={{ marginTop: 10 }}>Доставка и оплата</T>
      <T mute size={14} style={{ marginTop: -8, lineHeight: 20 }}>Этот блок покупатель видит внизу главной. Цены и сроки сразу меняются и при оформлении заказа. Пустое поле вернёт стандартный текст.</T>
      <Lbl>Доставка</Lbl>
      {tf('dT', 'Заголовок')}
      <View style={{ flexDirection: 'row', gap: 12 }}>{tf('dD', 'Срок', true)}{pf('std', 'Цена')}</View>
      <View style={{ flexDirection: 'row', gap: 12 }}>{tf('eD', 'Срок экспресса', true)}{pf('exp', 'Цена экспресса')}</View>
      {!s.shipOk && <T mute size={14} style={{ lineHeight: 20 }}>Цены доставки пока закрыты: база принимает только 150 и 350. Чтобы менять цены, вставьте в Firebase → Firestore → Правила новые правила, затем откройте приложение заново. Тексты и сроки можно менять уже сейчас.</T>}
      <Lbl>Самовывоз</Lbl>
      {tf('pT', 'Заголовок')}{tf('pX', 'Текст')}
      <Lbl>Оплата</Lbl>
      {tf('oT', 'Заголовок')}{tf('oX', 'Текст')}
      <Lbl>Опт</Lbl>
      <Field label="Опт от (шт)" keyboardType="number-pad" value={String(v.th)} onChangeText={x => setV({ ...v, th: +n(x) as any })} />
      {tf('wX', 'Текст')}
      <T h size={22} style={{ marginTop: 10 }}>Остальное</T>
      <Field label="Адрес сервиса подтверждения номера" keyboardType="url" autoCapitalize="none" placeholder="Пусто — регистрация без подтверждения" value={v.smsApi || ''} onChangeText={x => setV({ ...v, smsApi: x.trim() })} />
      <T mute size={13} style={{ marginTop: -8 }}>Адрес вида https://uigo-sms.….workers.dev, когда сервис развернут (папка sms-worker). С ним при регистрации и в «Забыли пароль?» покупатель подтверждает номер через Telegram, WhatsApp или SMS — что включено в сервисе.</T>
      <Field label="WhatsApp для поддержки (номер, например 0700 123 456)" keyboardType="phone-pad" placeholder="Пусто — кнопка поддержки скрыта" value={v.wa ?? WA_DEF} onChangeText={x => setV({ ...v, wa: x })} />
      {!!s.waNum() && <Pressable onPress={() => Linking.openURL(s.waUrl(''))}><T size={13} style={{ textDecorationLine: 'underline' }}>Ссылка: {s.waUrl('')}</T></Pressable>}
      <Field label="Промокоды (по одному в строке: КОД процент описание)" multiline value={v.promos} onChangeText={x => setV({ ...v, promos: x })} />
      <Btn title="Сохранить" onPress={() => {
        if (!v.name.trim() || !v.cur.trim()) { s.toast('Заполните название и валюту'); return; }
        const terms: Settings['terms'] = {};
        (Object.keys(TERMS) as TermKey[]).forEach(k => { const x = tm[k].trim(); if (x && x !== TERMS[k]) terms[k] = x; });
        const p = (x: string) => Math.min(100000, +x || 0);
        s.saveSettings({ ...v, terms, ...(s.shipOk ? { shipP: { [SHIP[1].n]: p(pr.std), [SHIP[2].n]: p(pr.exp) } } : {}), wa: (v.wa ?? WA_DEF).trim(), name: v.name.trim(), cur: v.cur.trim(), th: Math.max(2, +v.th || 10), newDays: Math.max(1, +v.newDays || 14) });
      }} />
    </View>
  );
}

function EditSheet({ p, onClose }: { p: Product | 'new' | null; onClose: () => void }) {
  const s = useShop();
  const t = useTheme();
  const isNewP = p === 'new';
  const base = p && p !== 'new' ? p : null;
  const [d, setD] = useState({ name: '', cat: 'kitchen', price: '', whole: '', stock: '', disc: '0', desc: '' });
  const [neu, setNeu] = useState(false), [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  const [sup, setSup] = useState('');
  const [cols, setCols] = useState<string[]>([]), [own, setOwn] = useState('');
  // m — проценты наценки; by помнит, что владелец ввёл сам: процент (m) или цену (p)
  const [c, setC] = useState({ cost: '', price: '', whole: '' });
  const [cost0, setCost0] = useState(''), [sup0, setSup0] = useState('');
  const [by, setBy] = useState<{ price: 'm' | 'p'; whole: 'm' | 'p' }>({ price: 'p', whole: 'p' });
  useEffect(() => {
    if (!p) return;
    setSure(false);
    setCols(colorsOf(base)); setOwn('');
    const s0 = base ? (s.supOf(base.id)?.id || '') : ''; setSup(s0); setSup0(s0);
    const c0 = base ? s.costOf(base.id) : 0;
    const m0 = (v: number) => (c0 && v > 0 ? String(r1(markup(v, c0))) : '');
    setCost0(c0 ? String(c0) : ''); setBy({ price: 'p', whole: 'p' });
    setC({ cost: c0 ? String(c0) : '', price: base ? m0(base.price) : '', whole: base ? m0(base.whole) : '' });
    if (base) { setD({ name: base.name, cat: base.cat, price: String(base.price), whole: base.whole ? String(base.whole) : '', stock: String(base.stock), disc: String(base.disc || 0), desc: base.desc || '' }); setNeu(s.isNew(base)); }
    else setD({ name: '', cat: 'kitchen', price: '', whole: '', stock: '', disc: '0', desc: '' });
  }, [p]);
  const num = (x: string) => x.replace(/\D/g, '');
  const dec = (x: string) => x.replace(',', '.').replace(/[^\d.-]/g, '');
  type K = 'price' | 'whole';
  const priceBy = (cost: string, m: string) => String(Math.max(0, Math.round(+cost * (1 + (+m || 0) / 100))));
  const mBy = (cost: string, v: string) => (+cost > 0 && +v > 0 ? String(r1(markup(+v, +cost))) : '');
  function setPrice(k: K, v: string) { setBy(b => ({ ...b, [k]: 'p' })); setD(x => ({ ...x, [k]: v })); setC(x => ({ ...x, [k]: mBy(x.cost, v) })); }
  function setM(k: K, m: string) {
    setBy(b => ({ ...b, [k]: m === '' ? 'p' : 'm' })); setC(x => ({ ...x, [k]: m }));
    if (m !== '' && +c.cost > 0) setD(x => ({ ...x, [k]: priceBy(c.cost, m) }));
  }
  function setCost(v: string) {
    const nc = { ...c, cost: v }, nd = { ...d };
    (['price', 'whole'] as K[]).forEach(k => { if (by[k] === 'm') { if (+v > 0) nd[k] = priceBy(v, c[k]); } else nc[k] = mBy(v, d[k]); });
    setC(nc); setD(nd);
  }
  // Фото: фон убираем сами и сразу показываем результат, исходное фото можно вернуть. Первое фото — главное.
  // more: 'load' и 'err', пока не получены остальные фото товара: тогда их не трогаем, чтобы случайно не стереть.
  const cutter = useRef<Cutter>(null), run = useRef(0), key = useRef(0);
  type Ph = { orig: string; now: 'orig' | 'cut' | 'cut2'; cut?: string; cut2?: string; plain?: boolean };
  type Shot = Pic & { k: number; ph?: Ph };
  const [photos, setPhotos] = useState<Shot[]>([]), [sel, setSel] = useState(0);
  const [cutting, setCutting] = useState(''), [more, setMore] = useState<'ok' | 'load' | 'err'>('ok');
  const upd = (k: number, v: Partial<Shot>) => setPhotos(a => a.map(x => (x.k === k ? { ...x, ...v } : x)));
  async function loadMore(b: Product) {
    const id = run.current; setMore('load');
    try { const a = await s.loadPics(b); if (id !== run.current) return; setPhotos(x => [...x, ...a.map(y => ({ ...y, k: ++key.current }))]); setMore('ok'); }
    catch { if (id === run.current) setMore('err'); }
  }
  useEffect(() => {
    run.current++; setCutting(''); setSel(0); setMore('ok');
    setPhotos(base && base.img ? [{ img: base.img, c: base.imgColor || '', k: ++key.current }] : []);
    if (base && base.pics) loadMore(base);
  }, [p]);
  async function cut(k: number, h: Ph, how: 'cut' | 'cut2', note = '') {
    const id = run.current;
    let n: Ph = h;
    if (!h[how]) {
      upd(k, { ph: h }); setCutting(note + 'Убираю фон… В первый раз это может занять до минуты');
      try {
        const r = await cutter.current!.cut(h.orig, how === 'cut2' ? 'plain' : 'auto');
        if (id !== run.current) return;
        if (r.url) n = { ...h, [how]: r.url, ...(how === 'cut' ? { plain: r.plain } : null) };
        else s.toast('Товар не отделился от фона, оставил исходное фото');
      } catch { if (id !== run.current) return; s.toast('Не удалось убрать фон. Проверьте интернет и попробуйте ещё раз'); }
      setCutting('');
    }
    const url = n[how];
    upd(k, url ? { ph: { ...n, now: how }, img: url } : { ph: n });
  }
  async function pick() {
    const id = run.current, had = photos.length, free = MAX_PICS - had;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsMultipleSelection: true, orderedSelection: true, selectionLimit: free });
    if (r.canceled || id !== run.current) return;
    // на старых телефонах selectionLimit не действует
    const as = r.assets.slice(0, free), m = 600;
    let n = had;
    for (let i = 0; i < as.length; i++) {
      const a = as[i], note = as.length > 1 ? `Фото ${i + 1} из ${as.length}. ` : '';
      let orig = '';
      setCutting(note + 'Открываю фото…');
      try {
        const ctx = ImageManipulator.manipulate(a.uri);
        if (a.width && a.height && Math.max(a.width, a.height) > m) ctx.resize(a.width >= a.height ? { width: m } : { height: m });
        const img = await ctx.renderAsync();
        // у JPEG нет прозрачности: фон PNG и WebP стал бы чёрным, поэтому их сохраняем в WebP
        const alpha = /png|webp/i.test(a.mimeType || a.fileName || a.uri);
        const out = await img.saveAsync({ compress: 0.8, format: alpha ? SaveFormat.WEBP : SaveFormat.JPEG, base64: true });
        orig = `data:image/${alpha ? 'webp' : 'jpeg'};base64,` + out.base64;
      } catch { if (id !== run.current) return; setCutting(''); s.toast('Не удалось открыть фото'); continue; }
      if (id !== run.current) return;
      const k = ++key.current, ph: Ph = { orig, now: 'orig' };
      setPhotos(x => [...x, { img: orig, c: '', k, ph }]); setSel(n++);
      await cut(k, ph, 'cut', note);
      if (id !== run.current) return;
    }
    if (r.assets.length > free) s.toast(`У товара может быть до ${MAX_PICS} фото, остальные не добавлены`);
  }
  // Свой цвет из поля ввода: «|» занят под ключ корзины, регистр не важен
  function withOwn() {
    let x = own.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim(); if (!x) return cols;
    x = x[0].toUpperCase() + x.slice(1);
    const low = (v: string) => v.toLowerCase().replace(/ё/g, 'е');
    x = [...COLORS.map(v => v[0]), ...cols].find(v => low(v) === low(x)) || x;
    return cols.includes(x) || cols.length >= MAX_COL ? cols : [...cols, x];
  }
  async function save() {
    if (cutting) { s.toast('Подождите, фото ещё обрабатывается'); return; }
    if (!d.name.trim() || !(+d.price > 0) || d.stock === '') { s.toast('Заполните название, цену и остаток'); return; }
    const data: any = { name: d.name.trim(), cat: d.cat, price: +d.price, whole: +d.whole || 0, stock: Math.max(0, +d.stock || 0), disc: Math.min(90, Math.max(0, +d.disc || 0)), desc: d.desc.trim(), colors: withOwn() };
    const [m0, ...pics] = photos.map(x => ({ img: x.img, c: data.colors.includes(x.c) ? x.c : '' }));
    data.img = m0 ? m0.img : ''; data.imgColor = m0 ? m0.c : '';
    if (more === 'ok' && JSON.stringify(pics).length > MAX_PICB) { s.toast('Фото занимают слишком много места. Удалите одно или два'); return; }
    if (base) {
      const was = s.isNew(base);
      if (neu && !was) data.created = Date.now();
      if (!neu && was) data.created = daysAgo(s.settings.newDays + 1);
    }
    setBusy(true);
    const ok = await s.saveProduct(base, data, { sup: sup !== sup0 ? sup : undefined, cost: c.cost !== cost0 ? Math.max(0, +c.cost || 0) : undefined, cost0: +cost0 || 0, pics: more === 'ok' ? pics : undefined });
    setBusy(false);
    if (ok) onClose();
  }
  const cur = photos[sel], ph = cur && cur.ph, curC = cur && cols.includes(cur.c) ? cur.c : '';
  return (
    <Sheet visible={!!p} onClose={onClose} title={isNewP ? 'Новый товар' : 'Изменить товар'}>
      <Field label="Название" value={d.name} onChangeText={x => setD({ ...d, name: x })} />
      <T m size={14}>Категория</T>
      <Chips wrap>{CATS.map(c => <Chip key={c.id} title={c.n} on={d.cat === c.id} onPress={() => setD({ ...d, cat: c.id })} />)}</Chips>
      <Field label="Себестоимость за 1 шт" keyboardType="decimal-pad" placeholder="Сколько вы платите за товар" value={c.cost} onChangeText={x => setCost(dec(x))} />
      <T mute size={12}>Видите только вы. Введите процент наценки, и цена посчитается сама. Или введите цену, и посчитается процент.</T>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field style={{ flex: 1 }} label="Наценка розница, %" keyboardType="decimal-pad" placeholder="Например, 50" value={c.price} onChangeText={x => setM('price', dec(x))} />
        <Field style={{ flex: 1 }} label="Розничная цена" keyboardType="number-pad" value={d.price} onChangeText={x => setPrice('price', num(x))} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field style={{ flex: 1 }} label="Наценка опт, %" keyboardType="decimal-pad" placeholder="Например, 25" value={c.whole} onChangeText={x => setM('whole', dec(x))} />
        <Field style={{ flex: 1 }} label="Оптовая цена" keyboardType="number-pad" placeholder={`от ${s.settings.th} шт`} value={d.whole} onChangeText={x => setPrice('whole', num(x))} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field style={{ flex: 1 }} label="Остаток, шт" keyboardType="number-pad" value={d.stock} onChangeText={x => setD({ ...d, stock: num(x) })} />
        <Field style={{ flex: 1 }} label="Скидка, %" keyboardType="number-pad" value={d.disc} onChangeText={x => setD({ ...d, disc: num(x) })} />
      </View>
      {+c.cost > 0 && (+d.price > 0 || +d.whole > 0) && (() => {
        const cost = +c.cost, disc = Math.min(90, +d.disc || 0), rp = Math.round(+d.price * (1 - disc / 100)), w = +d.whole > 0 ? Math.min(+d.whole, rp) : 0;
        const box = (title: string, v: number) => <CalcBox style={{ flex: 1 }} title={title} rows={[['Цена', s.money(v)], ['Себестоимость', s.money(cost)]]} total={v - cost} after={['Наценка', r1(markup(v, cost)).toLocaleString('ru-RU') + '%']} />;
        return <>
          <T h size={20}>Прибыль с 1 шт</T>
          <View style={{ flexDirection: 'row', gap: 12 }}>{+d.price > 0 && box('Розница' + (disc ? ` (−${disc}%)` : ''), rp)}{!!w && box('Опт', w)}</View>
          {((+d.price > 0 && rp < cost) || (!!w && w < cost)) && <T size={13} color={RED}>Цена ниже себестоимости: вы продаёте в убыток.</T>}
        </>;
      })()}
      <T m size={14}>Поставщик</T>
      <Chips wrap>
        <Chip title="Свой товар" on={!sup} onPress={() => setSup('')} />
        {[...s.sups].sort((a, b) => a.name.localeCompare(b.name, 'ru')).map(x => <Chip key={x.id} title={x.name} on={sup === x.id} onPress={() => setSup(x.id)} />)}
      </Chips>
      {!s.sups.length && <T mute size={12}>Поставщиков можно добавить в панели: «Поставщики».</T>}
      <T m size={14}>Цвета, если товар бывает разных цветов</T>
      <T mute size={12}>Отметьте, какие есть в наличии. Ничего не отмечено — товар продаётся без выбора цвета. Остаток общий на все цвета.</T>
      <ColorChips colors={[...COLORS.map(x => x[0]), ...cols.filter(x => !COLORS.some(v => v[0] === x))]} on={cols}
        onPress={x => setCols(cols.includes(x) ? cols.filter(v => v !== x) : cols.length >= MAX_COL ? cols : [...cols, x])} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Field style={{ flex: 1 }} placeholder="Другой цвет, например мятный" accessibilityLabel="Другой цвет" maxLength={30} value={own} onChangeText={setOwn} onSubmitEditing={() => { setCols(withOwn()); setOwn(''); }} />
        <Btn kind="ghost" title="Добавить" onPress={() => { setCols(withOwn()); setOwn(''); }} />
      </View>
      <Field label="Описание" multiline value={d.desc} onChangeText={x => setD({ ...d, desc: x })} />
      <T m size={14}>Фото</T>
      <T mute size={12}>До {MAX_PICS} штук, можно выбрать сразу несколько. Главное фото видно в каталоге. Если отметить цвет на фото, покупатель увидит его, когда выберет этот цвет.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {photos.map((x, i) => (
          <Pressable key={x.k} onPress={() => setSel(i)} accessibilityRole="button" accessibilityLabel={`Фото ${i + 1}${cols.includes(x.c) ? ', ' + x.c : ''}`} accessibilityState={{ selected: i === sel }} style={{ width: 72, alignItems: 'center', gap: 4 }}>
            <View style={{ width: 72, height: 72, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: i === sel ? t.ink : 'transparent' }}><Photo uri={x.img} /></View>
            <T m size={12} numberOfLines={1}>{i ? (cols.includes(x.c) ? x.c : ' ') : 'Главное'}</T>
          </Pressable>
        ))}
        {photos.length < MAX_PICS && more === 'ok' && !cutting && (
          <Pressable onPress={pick} accessibilityRole="button" accessibilityLabel="Добавить фото" style={{ width: 72, alignItems: 'center', gap: 4 }}>
            <View style={{ width: 72, height: 72, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: t.edge, alignItems: 'center', justifyContent: 'center' }}><Icon n="plus" size={24} /></View>
            <T m size={12}>Добавить</T>
          </Pressable>
        )}
      </View>
      {more === 'load' && <T mute size={13}>Загружаю остальные фото…</T>}
      {more === 'err' && <><T mute size={13}>Остальные фото не загрузились.</T><Btn kind="ghost" title="Повторить" onPress={() => base && loadMore(base)} /></>}
      {!cur && !!cutting && <T mute size={13}>{cutting}</T>}
      {cur && <>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 120, height: 120, borderRadius: 14, overflow: 'hidden', opacity: cutting ? 0.4 : 1 }}><Photo uri={cur.img} /></View>
          <View style={{ flex: 1, gap: 8 }}>
            {cutting ? <T mute size={13}>{cutting}</T>
              : ph ? <>
                <Chip title="Без фона" on={ph.now === 'cut'} onPress={() => cut(cur.k, ph, 'cut')} />
                {ph.plain && <Chip title="Другой способ" on={ph.now === 'cut2'} onPress={() => cut(cur.k, ph, 'cut2')} />}
                <Chip title="Исходное фото" on={ph.now === 'orig'} onPress={() => upd(cur.k, { ph: { ...ph, now: 'orig' }, img: ph.orig })} />
              </>
                : cur.img.slice(0, 40).includes('cut=1') ? <T mute size={13}>Фон уже убран</T>
                  : <Chip title="Убрать фон" on={false} onPress={() => cut(cur.k, { orig: cur.img, now: 'orig' }, 'cut')} />}
          </View>
        </View>
        {cols.length > 0 && <>
          <T mute size={12}>Какой цвет на этом фото</T>
          <Chips wrap>
            <Chip title="Не указан" on={!curC} onPress={() => upd(cur.k, { c: '' })} />
            {cols.map(x => <Chip key={x} title={x} on={curC === x} onPress={() => upd(cur.k, { c: x })} />)}
          </Chips>
        </>}
        {!cutting && <Chips wrap>
          {sel > 0 && <Chip title="Сделать главным" onPress={() => { setPhotos([cur, ...photos.filter(x => x !== cur)]); setSel(0); }} />}
          <Chip title="Удалить фото" onPress={() => { setPhotos(photos.filter(x => x !== cur)); setSel(Math.max(0, Math.min(sel, photos.length - 2))); }} />
        </Chips>}
      </>}
      {!!p && <BgCutter ref={cutter} />}
      {!cur && !cutting && more === 'ok' && <T mute size={13}>Без фото будет показан значок категории</T>}
      {!isNewP && <Check label="Показывать в новинках" value={neu} onChange={setNeu} />}
      <Btn title="Сохранить" loading={busy} onPress={save} />
      {base && <Btn kind="red" title={sure ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить товар'} onPress={() => { if (!sure) { setSure(true); return; } s.deleteProduct(base.id); onClose(); }} />}
      <Btn kind="ghost" title="Отмена" onPress={onClose} />
    </Sheet>
  );
}

// ---- поставщики: видит только владелец
function Suppliers({ onEditProduct }: { onEditProduct: (p: Product) => void }) {
  const s = useShop();
  const t = useTheme();
  const [open, setOpen] = useState<Supplier | null>(null);
  const [form, setForm] = useState<Supplier | 'new' | null>(null);
  const a = [...s.sups].sort((x, y) => x.name.localeCompare(y.name, 'ru'));
  const fromS = s.products.filter(p => s.supOf(p.id)).length;
  const cur = open ? s.sups.find(x => x.id === open.id) || null : null;
  return (
    <>
      <Btn icon="plus" title="Добавить поставщика" onPress={() => setForm('new')} />
      <T mute size={13} style={{ marginTop: 10, marginBottom: 4 }}>Этот раздел видите только вы, покупатели поставщиков не видят.</T>
      {a.length ? <>
        <View style={{ flexDirection: 'row', gap: 12, marginVertical: 10 }}>
          <View style={[card(t), { flex: 1, padding: 16 }]}><T xb size={24}>{a.length}</T><T mute size={13}>{plural(a.length, 'поставщик', 'поставщика', 'поставщиков')}</T></View>
          <View style={[card(t), { flex: 1, padding: 16 }]}><T xb size={24}>{fromS}</T><T mute size={13}>{plural(fromS, 'товар', 'товара', 'товаров')} от них</T></View>
        </View>
        {a.map(x => {
          const n = (x.pids || []).filter(s.P).length;
          return (
            <Pressable key={x.id} onPress={() => setOpen(x)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
              <Av name={x.name} />
              <View style={{ flex: 1 }}>
                <T b>{x.name}</T>
                <T mute size={13}>{[x.person, x.phone && fmtPh(normPh(x.phone))].filter(Boolean).join(', ') || 'Контакты не указаны'}</T>
                <T mute size={12}>{n ? n + ' ' + plural(n, 'товар', 'товара', 'товаров') : 'Товары не привязаны'}</T>
              </View>
              <Icon n="chev" color={t.mute} />
            </Pressable>
          );
        })}
      </> : <Empty icon="truck" title="Поставщиков пока нет" text="Добавьте фирму или человека, у которого берёте товары." />}
      <Sheet visible={!!cur} onClose={() => setOpen(null)}>
        {cur && <SupInfo x={cur} onEdit={() => { setOpen(null); setForm(cur); }} onEditProduct={p => { setOpen(null); onEditProduct(p); }} onClose={() => setOpen(null)} />}
      </Sheet>
      <SupForm x={form} onClose={() => setForm(null)} />
    </>
  );
}
function Av({ name }: { name: string }) {
  return <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}><T h size={17} color="#fff">{initials(name)}</T></View>;
}
function SupInfo({ x, onEdit, onEditProduct, onClose }: { x: Supplier; onEdit: () => void; onEditProduct: (p: Product) => void; onClose: () => void }) {
  const s = useShop();
  const t = useTheme();
  const ps = (x.pids || []).map(s.P).filter(Boolean) as Product[], d = normPh(x.phone);
  const row = (l: string, v: React.ReactNode) => <View style={{ flexDirection: 'row', gap: 8 }}><T mute size={14} style={{ width: 100 }}>{l}</T><View style={{ flex: 1 }}>{v}</View></View>;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Av name={x.name} /><T b size={20} style={{ flex: 1 }}>{x.name}</T></View>
      <View style={{ gap: 8 }}>
        {!!x.person && row('Контакт', <T b size={14}>{x.person}</T>)}
        {!!x.phone && row('Телефон', <T b size={14}>{fmtPh(d)}</T>)}
        {!!x.addr && row('Адрес', <T b size={14}>{x.addr}</T>)}
        {!!x.note && row('Заметки', <T size={14}>{x.note}</T>)}
      </View>
      {!!x.phone && <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn kind="ghost" icon="phone" title="Позвонить" style={{ flex: 1 }} onPress={() => Linking.openURL('tel:+' + d)} />
        <Btn kind="ghost" icon="wa" title="WhatsApp" style={{ flex: 1 }} onPress={() => Linking.openURL('https://wa.me/' + d)} />
      </View>}
      <T h size={20}>Товары от поставщика ({ps.length})</T>
      {ps.length ? ps.map(p => (
        <View key={p.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: t.line }}>
          <View style={{ width: 52 }}><ProductImage p={p} radius={14} /></View>
          <View style={{ flex: 1 }}><T b size={14}>{p.name}</T><View style={{ flexDirection: 'row', marginTop: 4 }}><Stock n={p.stock} /></View></View>
          <EditBtn name={p.name} onPress={() => onEditProduct(p)} />
        </View>
      )) : <T mute size={14}>Пока ни один товар не привязан. Нажмите «Изменить», чтобы выбрать товары.</T>}
      <Btn icon="edit" title="Изменить" onPress={onEdit} />
      <Btn kind="ghost" title="Закрыть" onPress={onClose} />
    </>
  );
}
function SupForm({ x, onClose }: { x: Supplier | 'new' | null; onClose: () => void }) {
  const s = useShop();
  const t = useTheme();
  const base = x && x !== 'new' ? x : null;
  const [d, setD] = useState({ name: '', person: '', phone: '', addr: '', note: '' });
  const [pids, setPids] = useState<string[]>([]);
  const [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!x) return;
    setSure(false);
    setD(base ? { name: base.name, person: base.person || '', phone: base.phone || '', addr: base.addr || '', note: base.note || '' } : { name: '', person: '', phone: '', addr: '', note: '' });
    setPids(base ? [...(base.pids || [])] : []);
  }, [x]);
  const prods = [...s.products].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return (
    <Sheet visible={!!x} onClose={onClose} title={base ? 'Изменить поставщика' : 'Новый поставщик'}>
      <Field label="Имя или фирма" value={d.name} onChangeText={v => setD({ ...d, name: v })} placeholder="Например, ОсОО «Кухня Плюс»" />
      <Field label="Контактное лицо" value={d.person} onChangeText={v => setD({ ...d, person: v })} placeholder="Имя менеджера" />
      <Field label="Телефон" value={d.phone} onChangeText={v => setD({ ...d, phone: v })} keyboardType="phone-pad" placeholder="0700 123 456" />
      <Field label="Адрес" value={d.addr} onChangeText={v => setD({ ...d, addr: v })} placeholder="Город, рынок, склад" />
      <Field label="Заметки" multiline value={d.note} onChangeText={v => setD({ ...d, note: v })} placeholder="Условия, сроки, оплата" />
      <T h size={20}>Какие товары берём у него</T>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 260, borderWidth: 1, borderColor: t.line, borderRadius: 14 }} contentContainerStyle={{ paddingHorizontal: 12 }}>
        {prods.length ? prods.map(p => {
          const o = s.supOf(p.id), on = pids.includes(p.id);
          return (
            <View key={p.id} style={{ borderBottomWidth: 1, borderColor: t.line }}>
              <Check label={p.name + (o && !on && (!base || o.id !== base.id) ? `\nсейчас: ${o.name}` : '')} value={on} onChange={v => setPids(v ? [...pids, p.id] : pids.filter(z => z !== p.id))} />
            </View>
          );
        }) : <T mute style={{ padding: 8 }}>Товаров пока нет.</T>}
      </ScrollView>
      <Btn title="Сохранить" loading={busy} onPress={async () => {
        if (!d.name.trim()) { s.toast('Введите имя или фирму'); return; }
        setBusy(true);
        const ok = await s.saveSupplier(base ? base.id : null, { name: d.name.trim(), person: d.person.trim(), phone: d.phone.trim(), addr: d.addr.trim(), note: d.note.trim() }, pids);
        setBusy(false); if (ok) onClose();
      }} />
      {base && <Btn kind="red" title={sure ? 'Нажмите ещё раз, чтобы удалить' : 'Удалить поставщика'} onPress={() => { if (!sure) { setSure(true); return; } s.deleteSupplier(base.id); onClose(); }} />}
      <Btn kind="ghost" title="Отмена" onPress={onClose} />
    </Sheet>
  );
}
