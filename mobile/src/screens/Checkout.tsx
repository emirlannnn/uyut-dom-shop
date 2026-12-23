// Корзина и оформление заказа по шагам: адрес, доставка, промокод, оплата
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { OK, RED, WARN, useTheme } from '../theme';
import { DISTR, PAY, SHIP, STREETS, stFind } from '../data';
import { useShop } from '../store';
import { fmtPh } from '../util';
import {
  Bar, Btn, card, Empty, Field, Hr, Icon, IconBtn, Lbl, OptRow, ProductImage, Qty, Screen, Sheet, T,
} from '../components/ui';

export function Cart({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [ask, setAsk] = useState<string | null>(null);
  const ids = Object.keys(s.cart).filter(s.P);
  const head = <Bar noBack title="Корзина" right={<IconBtn n="search" label="Поиск" onPress={() => navigation.navigate('Search')} />} />;
  if (!ids.length) return (
    <Screen>{head}<Empty icon="cart" title="Корзина пуста" text="Добавьте товары с главной или из поиска.">
      <Btn title="За покупками" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Home')} />
    </Empty></Screen>
  );
  let tot = 0;
  const rows = ids.map(id => {
    const p = s.P(id)!, q = Math.min(s.cart[id], Math.max(0, p.stock));
    if (q <= 0) return (
      <View key={id} style={[card(t), { flexDirection: 'row', gap: 14, padding: 14, marginBottom: 14, alignItems: 'center' }]}>
        <Pressable onPress={() => navigation.navigate('Product', { id })} style={{ width: 96 }}><ProductImage p={p} radius={16} /></Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <T b style={{ flex: 1, lineHeight: 20 }}>{p.name}</T>
            <IconBtn n="trash" size={32} label="Удалить" onPress={() => setAsk(id)} />
          </View>
          <T size={12} color={RED}>Нет в наличии — в заказ не попадёт</T>
        </View>
      </View>
    );
    const u = s.unitFor(p, q), opt = q >= s.settings.th && !!p.whole && u < s.retail(p), left = s.settings.th - q;
    tot += u * q;
    return (
      <View key={id} style={[card(t), { flexDirection: 'row', gap: 14, padding: 14, marginBottom: 14, alignItems: 'center' }]}>
        <Pressable onPress={() => navigation.navigate('Product', { id })} style={{ width: 96 }}><ProductImage p={p} radius={16} /></Pressable>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <T b style={{ flex: 1, lineHeight: 20 }}>{p.name}</T>
            <IconBtn n="trash" size={32} label="Удалить" onPress={() => setAsk(id)} />
          </View>
          <T mute size={12}>{s.money(u)} за шт{opt ? <T b size={12} color={OK}> · опт</T> : null}</T>
          {!opt && !!p.whole && left > 0 && left <= 5 && <T m size={12} color={WARN}>Ещё {left} шт до оптовой цены</T>}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
            <T xb size={16}>{s.money(u * q)}</T>
            <Qty small value={q} onChange={n => (n <= 0 ? setAsk(id) : s.setCart(id, n))} />
          </View>
        </View>
      </View>
    );
  });
  const ap = ask ? s.P(ask) : null;
  return (
    <Screen foot={<>
      <View><T mute size={12}>Итого</T><T xb size={22}>{s.money(tot)}</T></View>
      <Btn style={{ flex: 1 }} title="Оформить" disabled={tot <= 0} onPress={() => {
        if (!s.session) { s.toast('Войдите, чтобы оформить заказ'); navigation.navigate('Me'); return; }
        if (s.owner) { s.toast('Владелец не оформляет заказы. Войдите как покупатель.'); return; }
        navigation.navigate('Checkout');
      }} />
    </>}>
      {head}{rows}
      <Sheet visible={!!ap} onClose={() => setAsk(null)} title="Удалить из корзины?">
        {ap && <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 96 }}><ProductImage p={ap} radius={16} /></View>
          <View style={{ flex: 1 }}><T b>{ap.name}</T><T mute size={12}>{s.cart[ap.id]} шт</T><T xb>{s.money(s.unitFor(ap, s.cart[ap.id] || 0) * (s.cart[ap.id] || 0))}</T></View>
        </View>}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Btn kind="ghost" title="Отмена" style={{ flex: 1 }} onPress={() => setAsk(null)} />
          <Btn title="Да, удалить" style={{ flex: 1 }} onPress={() => { if (ask) s.removeFromCart(ask); setAsk(null); }} />
        </View>
      </Sheet>
    </Screen>
  );
}

export function CheckoutScreen({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const k = s.calc();
  const ad = s.addrs.find(x => x.id === s.ck.addr) || s.addrs[0];
  const sumRow = (l: string, v: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T mute>{l}</T><T b>{v}</T></View>;
  return (
    <Screen foot={<Btn style={{ flex: 1 }} title="К оплате" icon="arrow" disabled={!k.items.length} onPress={() => {
      if (!ad) { s.toast('Добавьте адрес доставки'); navigation.navigate('Addr'); return; }
      navigation.navigate('Pay');
    }} />}>
      <Bar title="Оформление" />
      <Lbl style={{ marginTop: 4 }}>Адрес доставки</Lbl>
      <OptRow icon="pin" title={ad ? ad.name : 'Добавить адрес'} sub={ad ? ad.text : 'Куда привезти заказ'} right={<Icon n="edit" color={t.mute} />} onPress={() => navigation.navigate('Addr')} />
      <Hr />
      <Lbl style={{ marginTop: 0 }}>Состав заказа</Lbl>
      {k.items.map(i => {
        const p = s.P(i.pid)!;
        return (
          <View key={i.pid} style={[card(t), { flexDirection: 'row', gap: 14, padding: 14, marginBottom: 14, alignItems: 'center' }]}>
            <View style={{ width: 72 }}><ProductImage p={p} radius={16} /></View>
            <View style={{ flex: 1 }}><T b size={14}>{i.name}</T><T mute size={12}>{i.qty} шт × {s.money(i.unit)}{i.opt ? ' · опт' : ''}</T><T b>{s.money(i.qty * i.unit)}</T></View>
          </View>
        );
      })}
      <Hr />
      <Lbl style={{ marginTop: 0 }}>Доставка</Lbl>
      <OptRow icon="truck" title={k.sh.n} sub={`${k.sh.d} · ${k.sh.p ? s.money(k.sh.p) : 'бесплатно'}`} right={<Icon n="chev" color={t.mute} />} onPress={() => navigation.navigate('Ship')} />
      <Lbl>Промокод</Lbl>
      <OptRow icon="tag" title={k.pr ? `${k.pr.code} · −${k.pr.pct}%` : 'Ввести промокод'} sub={k.pr ? k.pr.d : 'Скидка на товары'} right={<Icon n="chev" color={t.mute} />} onPress={() => navigation.navigate('Promo')} />
      <View style={[card(t), { padding: 16, gap: 10, marginVertical: 14 }]}>
        {sumRow('Товары', s.money(k.goods))}
        {sumRow('Доставка', k.ship ? s.money(k.ship) : 'Бесплатно')}
        {!!k.disc && sumRow('Промокод', '−' + s.money(k.disc))}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: t.line, paddingTop: 10 }}><T xb size={17}>Итого</T><T xb size={17}>{s.money(k.total)}</T></View>
      </View>
    </Screen>
  );
}

export function AddrScreen({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [n, setN] = useState(''), [d, setD] = useState(''), [st, setSt] = useState(''), [h, setH] = useState(''), [ap, setAp] = useState(''), [c, setC] = useState(''), [sure, setSure] = useState(false);
  const sel = s.ck.addr || (s.addrs[0] && s.addrs[0].id);
  const sug = st.trim() ? stFind(st).filter(x => x !== st) : [];
  return (
    <Screen foot={<Btn style={{ flex: 1 }} title="Готово" disabled={!s.addrs.length} onPress={() => navigation.goBack()} />}>
      <Bar title="Адрес доставки" />
      {s.addrs.map(x => (
        <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flex: 1 }}><OptRow icon="pin" title={x.name} sub={x.text} radio={sel === x.id} onPress={() => s.setCk({ ...s.ck, addr: x.id })} /></View>
          <View style={{ marginBottom: 14 }}><IconBtn n="trash" label="Удалить адрес" onPress={() => s.delAddr(x.id)} /></View>
        </View>
      ))}
      <View style={{ gap: 14, marginTop: 8 }}>
        <T b size={16}>Новый адрес</T>
        <View style={{ backgroundColor: t.tile, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', gap: 8 }}>
          <Icon n="pin" size={18} /><T size={14} style={{ flex: 1 }}>Доставляем по Бишкеку. Начните вводить улицу или микрорайон и выберите из списка.</T>
        </View>
        <Field label="Название" placeholder="Дом, Работа, Офис" value={n} onChangeText={setN} />
        <View style={{ gap: 6 }}>
          <T m size={14}>Район</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['', ...DISTR].map(x => (
              <Pressable key={x || '-'} onPress={() => setD(x)} style={{ paddingHorizontal: 14, minHeight: 38, borderRadius: 999, justifyContent: 'center', backgroundColor: d === x ? t.btn : t.card, borderWidth: 1.5, borderColor: d === x ? t.btn : t.line }}>
                <T b size={14} color={d === x ? t.btnInk : t.ink}>{x || 'Не знаю'}</T>
              </Pressable>
            ))}
          </View>
        </View>
        <View>
          <Field label="Улица или микрорайон" placeholder="Например, Киевская или Джал" value={st} onChangeText={x => { setSt(x); setSure(false); }} autoCorrect={false} autoCapitalize="words" />
          {sug.map(x => (
            <Pressable key={x} onPress={() => { setSt(x); setSure(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 12, borderBottomWidth: 1, borderColor: t.line }}>
              <Icon n="pin" size={18} color={t.btn} /><T b>{x}</T>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Дом" placeholder="120" value={h} onChangeText={setH} />
          <Field style={{ flex: 1 }} label="Кв. / офис" placeholder="необязательно" value={ap} onChangeText={setAp} />
        </View>
        <Field label="Ориентир или комментарий" placeholder="Подъезд, этаж, рядом с…" value={c} onChangeText={setC} />
        <Btn kind="ghost" icon="plus" title="Добавить адрес" onPress={() => {
          const street = st.trim(), house = h.trim(), apt = ap.trim(), note = c.trim();
          if (!n.trim() || !street || !house) { s.toast('Заполните название, улицу и дом'); return; }
          if (!STREETS.some(x => x.toLowerCase() === street.toLowerCase()) && !sure) { setSure(true); s.toast('Такой улицы нет в списке Бишкека. Проверьте и нажмите ещё раз'); return; }
          const text = 'г. Бишкек' + (d ? ', ' + d + ' р-н' : '') + ', ' + street + ', д. ' + house + (apt ? ', кв. ' + apt : '') + (note ? ' (' + note + ')' : '');
          s.addAddr(n.trim(), text, { city: 'Бишкек', district: d, street, house, apt, note });
          setN(''); setD(''); setSt(''); setH(''); setAp(''); setC(''); setSure(false);
        }} />
      </View>
    </Screen>
  );
}

export function ShipScreen({ navigation }: any) {
  const s = useShop();
  return (
    <Screen foot={<Btn style={{ flex: 1 }} title="Применить" onPress={() => navigation.goBack()} />}>
      <Bar title="Способ доставки" />
      {SHIP.map(x => <OptRow key={x.id} icon={x.id === 'pick' ? 'box' : 'truck'} title={x.n} sub={x.d} radio={s.ck.ship === x.id}
        right={<T b>{x.p ? s.money(x.p) : 'Бесплатно'}</T>} onPress={() => s.setCk({ ...s.ck, ship: x.id })} />)}
    </Screen>
  );
}

export function PromoScreen({ navigation }: any) {
  const s = useShop();
  const [c, setC] = useState(s.ck.promo);
  const apply = () => {
    const code = c.trim().toUpperCase();
    if (code && !s.promos.some(x => x.code === code)) { s.toast('Такого промокода нет'); return; }
    s.setCk({ ...s.ck, promo: code }); navigation.goBack(); if (code) s.toast('Промокод применён');
  };
  return (
    <Screen foot={<Btn style={{ flex: 1 }} title="Применить" onPress={apply} />}>
      <Bar title="Промокод" />
      {s.promos.length ? s.promos.map(x => <OptRow key={x.code} icon="tag" title={`${x.code} · −${x.pct}%`} sub={x.d} radio={c.toUpperCase() === x.code} onPress={() => setC(x.code)} />)
        : <T mute>Сейчас промокодов нет.</T>}
      <Field label="Ввести вручную" value={c} onChangeText={setC} placeholder="Например, ДОМ10" autoCapitalize="characters" onSubmitEditing={apply} style={{ marginTop: 8 }} />
      {!!s.ck.promo && <Btn kind="ghost" title="Убрать промокод" style={{ marginTop: 12 }} onPress={() => { setC(''); s.setCk({ ...s.ck, promo: '' }); }} />}
    </Screen>
  );
}

export function PayScreen({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const k = s.calc();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  return (
    <Screen foot={<Btn style={{ flex: 1 }} title="Подтвердить заказ" loading={busy} onPress={async () => {
      setBusy(true);
      const num = await s.placeOrder();
      setBusy(false);
      if (num) setDone(num);
    }} />}>
      <Bar title="Способ оплаты" />
      <T mute style={{ marginBottom: 14 }}>Выберите, как удобнее оплатить заказ.</T>
      {PAY.map(x => <OptRow key={x.id} icon="wallet" title={x.n} radio={s.ck.pay === x.id} onPress={() => s.setCk({ ...s.ck, pay: x.id })} />)}
      {!done && <View style={[card(t), { padding: 16, flexDirection: 'row', justifyContent: 'space-between', marginVertical: 14 }]}><T xb size={17}>К оплате</T><T xb size={17}>{s.money(k.total)}</T></View>}
      <Sheet visible={!!done} onClose={() => { setDone(null); navigation.popToTop(); navigation.navigate('Tabs', { screen: 'Orders' }); }}>
        <View style={{ alignItems: 'center', gap: 10, padding: 10 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.btn, alignItems: 'center', justifyContent: 'center' }}><T xb size={28} color={t.btnInk}>✓</T></View>
          <T b size={20}>Заказ №{done} оформлен</T>
          <T mute style={{ textAlign: 'center' }}>Мы свяжемся с вами по телефону {s.session ? fmtPh(s.session.phone) : ''}.</T>
        </View>
        <Btn title="Хорошо" onPress={() => { setDone(null); navigation.popToTop(); navigation.navigate('Tabs', { screen: 'Orders' }); }} />
      </Sheet>
    </Screen>
  );
}
