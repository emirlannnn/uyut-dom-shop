// Корзина, оформление заказа, адреса и промокод
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ACC, INK, OK, RED, useTheme } from '../theme';
import { colorsOf, colTx, DISTR, PAY, plural, SHIP, shipOf, STREETS, stFind } from '../data';
import { useShop } from '../store';
import { fmtPh } from '../util';
import {
  Bar, Btn, card, Chip, Chips, Empty, Field, Icon, IconBtn, Lbl, OptCard, OptLine, OptRow, ProductImage, Qty, Screen, Sheet, T,
} from '../components/ui';
import { Offer } from '../components/ProductCard';
import { ColorChips, ColorName } from '../components/Colors';

export function Cart({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const head = <Bar noBack title="Корзина" right={<IconBtn n="search" label="Поиск" onPress={() => navigation.navigate('Search')} />} />;
  if (!s.lines.length) return (
    <Screen>{head}<Empty icon="cart" title="Корзина пуста" text="Выберите товары в каталоге.">
      <Btn title="В каталог" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Cats')} />
    </Empty><Offer /></Screen>
  );
  let tot = 0;
  const rows = s.lines.map(({ k, p, col, pick, q }) => {
    const id = p.id;
    if (q <= 0) return (
      <View key={k} style={{ flexDirection: 'row', gap: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: t.line, borderRadius: 20 }}>
        <Pressable onPress={() => navigation.navigate('Product', { id })} style={{ width: 92 }}><ProductImage p={p} color={pick ? '' : col} radius={14} /></Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <T b size={16} onPress={() => navigation.navigate('Product', { id })} style={{ flex: 1, lineHeight: 21 }}>{p.name}</T>
            <View style={{ marginTop: -8, marginRight: -8 }}><IconBtn n="trash" label="Удалить" color={t.mute} onPress={() => s.removeFromCart(k)} /></View>
          </View>
          {pick && p.stock > 0 ? <>
            <T m size={14} color={RED} style={{ marginBottom: 6 }}>{col ? `Цвета «${col}» больше нет, выберите другой` : 'Выберите цвет'}</T>
            <ColorChips colors={colorsOf(p)} onPress={c => s.pickColor(k, c)} />
          </> : <>
            {!!col && <ColorName n={col} />}
            <T m size={14} color={RED}>Закончился, в заказ не попадёт</T>
          </>}
        </View>
      </View>
    );
    const all = s.inCart(id), u = s.unitFor(p, all), opt = all >= s.settings.th && !!p.whole && u < s.retail(p), left = s.settings.th - all;
    tot += u * q;
    return (
      <View key={k} style={{ flexDirection: 'row', gap: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: t.line, borderRadius: 20 }}>
        <Pressable onPress={() => navigation.navigate('Product', { id })} style={{ width: 92 }}><ProductImage p={p} color={pick ? '' : col} radius={14} /></Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <T b size={16} onPress={() => navigation.navigate('Product', { id })} style={{ flex: 1, lineHeight: 21 }}>{p.name}</T>
            <View style={{ marginTop: -8, marginRight: -8 }}><IconBtn n="trash" label="Удалить" color={t.mute} onPress={() => s.removeFromCart(k)} /></View>
          </View>
          {!!col && <ColorName n={col} />}
          <T mute size={14}>{s.money(u)} за шт{opt ? <T b size={14} color={OK}>  оптовая цена</T> : null}</T>
          {!opt && s.availableWholesale(p) && left > 0 && <View style={{ borderLeftWidth: 3, borderColor: ACC, paddingLeft: 10, marginTop: 8 }}><T size={14}>Добавьте ещё {left} шт, и каждая будет по {s.money(s.wholeOf(p))}</T></View>}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
            <T xb size={18}>{s.money(u * q)}</T>
            <View style={{ marginLeft: 'auto' }}><Qty small value={q} onChange={n => (n <= 0 ? s.removeFromCart(k) : s.setCart(k, n))} /></View>
          </View>
        </View>
      </View>
    );
  });
  const cnt = s.lines.reduce((a, l) => a + Math.max(0, l.q), 0);
  return (
    <Screen foot={<>
      <View><T mute size={13}>{cnt} {plural(cnt, 'товар', 'товара', 'товаров')}</T><T xb size={22}>{s.money(tot)}</T></View>
      <Btn kind="buy" style={{ flex: 1 }} title="Оформить заказ" disabled={tot <= 0 && !s.lines.some(l => l.pick && l.p.stock > 0)} onPress={() => {
        if (s.needColor()) return;
        if (!s.session) { s.toCart.current = true; s.toast('Войдите, чтобы оформить заказ'); navigation.navigate('Me'); return; }
        if (s.owner) { s.toast('Владелец не оформляет заказы. Войдите как покупатель.'); return; }
        navigation.navigate('Checkout');
      }} />
    </>}>
      {head}{rows}
      <View style={{ flexDirection: 'row', gap: 12, padding: 14, marginBottom: 12, borderRadius: 20, backgroundColor: t.tile }}><Icon n="truck" size={22} /><T mute size={14} style={{ flex: 1, lineHeight: 20 }}>{s.term('dT')}: {s.shipM('std')}, самовывоз бесплатно. Способ и адрес выберете на следующем шаге.</T></View>
    </Screen>
  );
}

// Оформление на одном экране: доставка, адрес, оплата, промокод и итог
export function CheckoutScreen({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const k = s.calc();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const ad = s.addrs.find(x => x.id === s.ck.addr) || s.addrs[0], pick = k.sh.id === 'pick';
  const n = k.items.reduce((a, i) => a + i.qty, 0);
  const sumRow = (l: string, v: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T mute>{l}</T><T b>{v}</T></View>;
  const chev = <Icon n="chev" color={t.mute} />;
  const finish = () => { setDone(null); navigation.popToTop(); navigation.navigate('MyOrders'); };
  const order = async () => { setBusy(true); try { const num = await s.placeOrder(); if (num) setDone(num); } finally { setBusy(false); } };
  return (
    <Screen foot={done ? undefined : <>
      <View><T mute size={12}>К оплате</T><T xb size={22}>{s.money(k.total)}</T></View>
      {pick || ad ? <Btn kind="buy" style={{ flex: 1 }} title="Заказать" loading={busy} disabled={!k.items.length} onPress={order} />
        : <Btn kind="buy" style={{ flex: 1 }} title="Указать адрес" onPress={() => navigation.navigate('Addr', { ck: true })} />}
    </>}>
      <Bar title="Оформление" />
      {!done && <>
        <Lbl style={{ marginTop: 4 }}>Как получить</Lbl>
        <OptCard>{SHIP.map(y => shipOf(s.settings, y.id)).map((x, i) => <OptLine key={x.id} title={x.n} sub={x.d} radio={k.sh.id === x.id} last={i === SHIP.length - 1}
          right={<T b>{x.p ? s.money(x.p) : 'Бесплатно'}</T>} onPress={() => s.setCk({ ...s.ck, ship: x.id })} />)}</OptCard>
        {!pick && <><Lbl>Куда привезти</Lbl>
          <OptCard><OptLine last icon="pin" title={ad ? ad.name : 'Добавить адрес'} sub={ad ? ad.text : 'Улица, дом, квартира'} right={chev} onPress={() => navigation.navigate('Addr', { ck: true })} /></OptCard></>}
        <Lbl>Оплата</Lbl>
        <OptCard>{PAY.map((x, i) => <OptLine key={x.id} title={x.n} radio={s.ck.pay === x.id} last={i === PAY.length - 1} onPress={() => s.setCk({ ...s.ck, pay: x.id })} />)}</OptCard>
        <Lbl>Заказ, {n} шт</Lbl>
        <OptCard>
          {k.items.map(i => (
            <View key={i.pid} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
              <View style={{ width: 56 }}><ProductImage p={s.P(i.pid)!} color={i.colors?.[0]?.n} radius={14} /></View>
              <View style={{ flex: 1 }}><T>{i.name}</T><T mute size={14}>{i.qty} шт × {s.money(i.unit)}{i.opt ? ', опт' : ''}</T>{!!colTx(i) && <T mute size={14}>{colTx(i)}</T>}</View>
              <T b>{s.money(i.qty * i.unit)}</T>
            </View>
          ))}
          <OptLine last icon="tag" title={k.pr ? `Промокод ${k.pr.code}` : 'Есть промокод?'} sub={k.pr ? `Скидка ${k.pr.pct}%` : undefined} right={chev} onPress={() => navigation.navigate('Promo')} />
        </OptCard>
        <View style={[card(t), { padding: 16, gap: 10, marginVertical: 14 }]}>
          {sumRow('Товары', s.money(k.goods))}
          {!!k.disc && sumRow('Скидка по промокоду', '−' + s.money(k.disc))}
          {sumRow(pick ? 'Самовывоз' : 'Доставка', k.ship ? s.money(k.ship) : 'Бесплатно')}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: 1, borderColor: t.line, paddingTop: 10 }}><T m>Итого</T><T xb size={24}>{s.money(k.total)}</T></View>
        </View>
      </>}
      <Sheet visible={!!done} onClose={finish}>
        <View style={{ alignItems: 'center', gap: 10, padding: 10 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: OK, alignItems: 'center', justifyContent: 'center' }}><Icon n="ok" size={38} sw={2.6} color="#fff" /></View>
          <T h size={25} style={{ textAlign: 'center' }}>Заказ №{done} оформлен</T>
          <T mute style={{ textAlign: 'center' }}>Мы свяжемся с вами по номеру {s.session ? fmtPh(s.session.phone) : ''}.</T>
        </View>
        <Btn title="Понятно" onPress={finish} />
      </Sheet>
    </Screen>
  );
}

export function AddrScreen({ navigation, route }: any) {
  const s = useShop();
  const t = useTheme();
  const ck = !!route?.params?.ck; // открыли из оформления: выбрали адрес и сразу вернулись
  const [add, setAdd] = useState(false);
  const [n, setN] = useState(s.addrs.length ? '' : 'Дом'), [d, setD] = useState(''), [st, setSt] = useState(''), [h, setH] = useState(''), [ap, setAp] = useState(''), [c, setC] = useState(''), [sure, setSure] = useState(false);
  const sel = s.ck.addr || (s.addrs[0] && s.addrs[0].id);
  const sug = st.trim() ? stFind(st).filter(x => x !== st) : [];
  return (
    <Screen>
      <Bar title={ck ? 'Адрес доставки' : 'Мои адреса'} />
      {s.addrs.length > 0 && <OptCard>{s.addrs.map((x, i) => (
        <OptLine key={x.id} icon={ck ? undefined : 'pin'} radio={ck ? sel === x.id : undefined} title={x.name} sub={x.text} last={i === s.addrs.length - 1}
          onPress={ck ? () => { s.setCk({ ...s.ck, addr: x.id }); navigation.goBack(); } : undefined}
          right={<IconBtn n="trash" label="Удалить адрес" onPress={() => s.delAddr(x.id)} />} />
      ))}</OptCard>}
      {s.addrs.length > 0 && !add ? <Btn kind="ghost" icon="plus" title="Добавить адрес" style={{ marginTop: 14 }} onPress={() => setAdd(true)} /> : <View style={{ gap: 14, marginTop: 12 }}>
        {s.addrs.length > 0 && <T h size={20}>Новый адрес</T>}
        <T mute size={14}>Доставляем по Бишкеку. Начните вводить улицу или микрорайон и выберите из списка.</T>
        <View>
          <Field label="Улица или микрорайон" placeholder="Например, Киевская или Джал" value={st} onChangeText={x => { setSt(x); setSure(false); }} autoCorrect={false} autoCapitalize="words" />
          {sug.map(x => (
            <Pressable key={x} onPress={() => { setSt(x); setSure(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 12, borderBottomWidth: 1, borderColor: t.line }}>
              <Icon n="pin" size={20} /><T m>{x}</T>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Дом" placeholder="120" value={h} onChangeText={setH} />
          <Field style={{ flex: 1 }} label="Квартира, офис" value={ap} onChangeText={setAp} />
        </View>
        <View style={{ gap: 6 }}>
          <T m size={14}>Район</T>
          <Chips wrap>{['', ...DISTR].map(x => <Chip key={x || '-'} title={x || 'Не знаю'} on={d === x} onPress={() => setD(x)} />)}</Chips>
        </View>
        <Field label="Комментарий курьеру" placeholder="Подъезд, этаж, ориентир" value={c} onChangeText={setC} />
        <Field label="Как назвать адрес" placeholder="Дом, работа" value={n} onChangeText={setN} />
        <Btn title="Сохранить адрес" onPress={() => {
          const street = st.trim(), house = h.trim(), apt = ap.trim(), note = c.trim();
          if (!n.trim() || !street || !house) { s.toast('Заполните улицу, дом и название'); return; }
          if (!STREETS.some(x => x.toLowerCase() === street.toLowerCase()) && !sure) { setSure(true); s.toast('Такой улицы нет в списке Бишкека. Проверьте и нажмите ещё раз'); return; }
          const text = 'г. Бишкек' + (d ? ', ' + d + ' р-н' : '') + ', ' + street + ', д. ' + house + (apt ? ', кв. ' + apt : '') + (note ? ' (' + note + ')' : '');
          s.addAddr(n.trim(), text, { city: 'Бишкек', district: d, street, house, apt, note });
          if (ck) { navigation.goBack(); return; }
          setN(''); setD(''); setSt(''); setH(''); setAp(''); setC(''); setSure(false); setAdd(false);
        }} />
      </View>}
    </Screen>
  );
}

export function PromoScreen({ navigation }: any) {
  const s = useShop();
  const [c, setC] = useState(s.ck.promo);
  const apply = () => {
    const code = c.trim().toUpperCase();
    if (code && !s.availablePromos.some(x => x.code === code)) { s.toast('Такого промокода нет'); return; }
    s.setCk({ ...s.ck, promo: code }); navigation.goBack(); if (code) s.toast('Промокод применён');
  };
  return (
    <Screen foot={<Btn style={{ flex: 1 }} title="Применить" onPress={apply} />}>
      <Bar title="Промокод" />
      {s.availablePromos.length ? s.availablePromos.map(x => <OptRow key={x.code} icon="tag" title={`${x.code}, −${x.pct}%`} sub={x.d} radio={c.toUpperCase() === x.code} onPress={() => setC(x.code)} />)
        : <T mute>Сейчас промокодов нет.</T>}
      <Field label="Ввести вручную" value={c} onChangeText={setC} placeholder="Например, ДОМ10" autoCapitalize="characters" onSubmitEditing={apply} style={{ marginTop: 8 }} />
      {!!s.ck.promo && <Btn kind="ghost" title="Убрать промокод" style={{ marginTop: 12 }} onPress={() => { setC(''); s.setCk({ ...s.ck, promo: '' }); }} />}
    </Screen>
  );
}
