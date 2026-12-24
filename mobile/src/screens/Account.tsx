// Профиль, вход и регистрация покупателя, скрытый вход владельца, мои заказы
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { NAVY, ACC, RED, WARN, useTheme } from '../theme';
import { colTx, STAT, type Order } from '../data';
import { useShop } from '../store';
import { fmtPh, SAFE } from '../util';
import { askPermission, permission, type Perm } from '../notify';
import { Bar, Btn, card, Check, Empty, Field, Icon, OptRow, PwField, PwMatch, Screen, Seg, Sheet, T } from '../components/ui';
import { HomeLogo } from '../components/HomeLogo';
import { RateButtons, ReviewSheet, SmallBtn } from './Reviews';

export function Login() {
  const s = useShop();
  const [mode, setMode] = useState<'in' | 'reg' | 'own'>('in');
  const [ph, setPh] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [nm, setNm] = useState('');
  const [busy, setBusy] = useState(false);
  const [fg, setFg] = useState(false);
  const run = async (fn: () => Promise<any>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  const head = <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 10 }}><HomeLogo h={92} /></View>;
  const go = (m: 'in' | 'reg' | 'own') => { setMode(m); setPh(''); setPw(''); setPw2(''); };

  if (mode === 'own') return (
    <Screen>
      {head}
      <View style={{ gap: 14 }}>
        <T xb size={26}>Вход для владельца</T>
        <Field label="Телефон владельца" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" />
        <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
        <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim(), true))} />
        <T mute size={14}>Аккаунт владельца один, создать второй нельзя.</T>
        <Pressable onPress={() => go('in')} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>← Вход для покупателей</T></Pressable>
      </View>
    </Screen>
  );

  return (
    <Screen>
      {head}
      <Seg items={[['in', 'Вход'], ['reg', 'Регистрация']]} value={mode} onChange={k => go(k as any)} />
      {mode === 'reg' ? (
        <View style={{ gap: 14 }}>
          <T xb size={26}>Создать аккаунт</T>
          <Field label="Имя" value={nm} onChangeText={setNm} autoComplete="name" />
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={pw2} onChangeText={setPw2} autoComplete="new-password" />
          <PwMatch a={pw} b={pw2} />
          <Btn title="Создать аккаунт" loading={busy} onPress={() => run(() => s.register(nm, ph, pw, pw2))} />
          <T mute size={14}>Входить вы будете по номеру телефона и паролю. По этому же номеру мы свяжемся с вами по заказу.</T>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T xb size={26}>Вход в аккаунт</T>
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
          <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim()))} />
          <Pressable onPress={() => setFg(true)} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>Забыли пароль?</T></Pressable>
          <Pressable onPress={() => go('own')} style={{ alignSelf: 'center', paddingVertical: 2, opacity: 0.7 }}><T mute size={12}>Вход для владельца</T></Pressable>
          {!!s.waNum() && <Btn kind="ghost" icon="wa" title="Написать в поддержку в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        </View>
      )}
      <Sheet visible={fg} onClose={() => setFg(false)}>
        <T xb size={24}>Забыли пароль?</T>
        <T>Напишите нам в WhatsApp с того номера, на который зарегистрирован аккаунт. Так мы убедимся, что номер ваш.</T>
        <T>Мы удалим старый аккаунт, и вы сразу зарегистрируетесь с этим же номером и новым паролем.</T>
        <T mute size={14}>Адреса, избранное и история заказов начнутся заново. Уже оформленные заказы мы доставим.</T>
        {!!s.waNum() && <Btn icon="wa" title="Написать в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Не помню пароль от аккаунта на этот номер. Помогите восстановить вход'))} />}
        <Btn kind="ghost" title="Закрыть" onPress={() => setFg(false)} />
      </Sheet>
    </Screen>
  );
}

// Владельцу: что ещё сделать, чтобы его аккаунт ушёл с чужого домена
const SAFEMSG = {
  '': 'Выйдите и войдите снова, чтобы закончить защиту.',
  rules: 'Сначала вставьте в Firebase новые правила базы. Затем выйдите и войдите снова.',
  toggle: 'В Firebase откройте Authentication → Settings → User actions и снимите галочку «Email enumeration protection». Затем выйдите и войдите снова.',
  busy: 'На ваш номер зарегистрирован второй аккаунт. В Firebase → Authentication удалите тот, чей адрес заканчивается на ' + SAFE + ', затем выйдите и войдите снова.',
};

export function NotifCard({ owner }: { owner?: boolean }) {
  const t = useTheme();
  const [p, setP] = useState<Perm>('default');
  useEffect(() => { permission().then(setP); }, []);
  if (!owner && p === 'granted') return null;
  const text = owner
    ? p === 'granted' ? 'Включены. Новый заказ придёт со звуком и уведомлением, а раз в час — напоминание о незавершённых заказах.'
      : p === 'denied' ? 'Запрещены. Разрешите уведомления для UiGo в настройках телефона. Звук и счётчик работают и так.'
        : p === 'none' ? 'Здесь уведомления недоступны. Звук и счётчик работают.' : 'Включите, чтобы новый заказ приходил уведомлением, а раз в час — напоминание о незавершённых заказах.'
    : p === 'denied' ? 'Запрещены. Разрешите уведомления для UiGo в настройках телефона.'
      : p === 'none' ? 'Здесь уведомления недоступны.' : 'Включите, чтобы узнавать, когда заказ собирают, отправляют и доставляют.';
  return (
    <View style={{ backgroundColor: t.tile, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, marginVertical: 14, gap: 8 }}>
      <T b>{owner ? 'Уведомления о новых заказах' : 'Уведомления о заказе'}</T>
      <T mute size={13}>{text}</T>
      {p === 'default' && <Btn title="Включить уведомления" icon="bell" onPress={() => askPermission().then(setP)} />}
    </View>
  );
}

const ST_BG: Record<string, [string, string]> = { new: [RED, '#fff'], work: [WARN, '#fff'], ship: [NAVY, ACC], done: ['#1f9d55', '#fff'] };
export function OrderCard({ o, children, admin }: { o: Order; children?: React.ReactNode; admin?: boolean }) {
  const s = useShop();
  const t = useTheme();
  const [bg, fg] = ST_BG[o.status] || [t.tile, t.ink];
  const date = new Date(o.date).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return (
    <View style={[card(t), { padding: 16, marginBottom: 10, gap: 6 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <T xb>Заказ №{o.num}</T>
        <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3 }}><T b size={12} color={fg}>{STAT[o.status]}</T></View>
      </View>
      <T mute size={14}>{date}{admin ? ` · ${o.name}, ${fmtPh(o.contact || o.phone)}${(o as any).phoneOk === true ? ' (номер подтверждён)' : ''}` : ''}</T>
      <T mute size={14}>{[o.addr, o.shipName, o.payName, o.comment].filter(Boolean).join(' · ')}</T>
      {o.items.map((i, n) => <T key={n} size={14}>{`${(admin && s.P(i.pid)?.name) || i.name} — ${i.qty} шт × ${s.money(i.unit)}${i.opt ? ' (опт)' : ''}`}{!!colTx(i) && <T b size={14}>{'\n' + colTx(i)}</T>}</T>)}
      {!!o.promo && <T mute size={14}>Промокод {o.promo}: −{s.money(o.disc || 0)}</T>}
      <T xb>Итого: {s.money(o.total)}</T>
      {!admin && <Steps status={o.status} />}
      {children}
    </View>
  );
}

// Шкала заказа для покупателя: где он сейчас
const STEPS: [string, string][] = [['new', 'Принят'], ['work', 'Собирается'], ['ship', 'В пути'], ['done', 'Доставлен']];
function Steps({ status }: { status: string }) {
  const t = useTheme();
  const at = STEPS.findIndex(x => x[0] === status);
  if (at < 0 || status === 'done') return null;
  return (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
      {STEPS.map(([k, n], i) => (
        <View key={k} style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 5, borderRadius: 3, backgroundColor: i <= at ? RED : t.tile }} />
          <T m size={11} color={i <= at ? t.ink : t.mute} numberOfLines={1} style={{ textAlign: 'center' }}>{n}</T>
        </View>
      ))}
    </View>
  );
}

export function Orders({ navigation }: any) {
  const s = useShop();
  const [f, setF] = useState<'active' | 'done'>('active');
  const [rate, setRate] = useState<string | null>(null);
  if (!s.session || s.owner) return (
    <Screen><Bar noBack title="Мои заказы" /><Empty icon="orders" title="Войдите, чтобы видеть заказы">
      <Btn title="Войти" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Me')} />
    </Empty></Screen>
  );
  const my = [...s.orders].sort((a, b) => b.date - a.date);
  const act = my.filter(o => !['done', 'cancel'].includes(o.status)), fin = my.filter(o => ['done', 'cancel'].includes(o.status));
  const a = f === 'active' ? act : fin;
  return (
    <Screen>
      <Bar noBack title="Мои заказы" />
      <NotifCard />
      <Seg items={[['active', `Активные (${act.length})`], ['done', `Завершённые (${fin.length})`]]} value={f} onChange={k => setF(k as any)} />
      {f === 'done' && fin.some(o => o.status === 'done') && <OptRow icon="box" title="История покупок" sub="Купить снова и оценить товары" onPress={() => navigation.navigate('History')} />}
      {a.length ? a.map(o => <OrderCard key={o.id} o={o}>
        {o.status === 'done' && <RateButtons pids={o.items} onRate={setRate} />}
        <View style={{ flexDirection: 'row', marginTop: 6 }}>{f === 'active'
          ? !!s.waNum() && <SmallBtn icon="wa" title="Вопрос по заказу" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по заказу №' + o.num))} />
          : <SmallBtn icon="redo" title="Повторить заказ" onPress={() => { if (s.repeatOrder(o)) navigation.navigate('Cart'); }} />}</View>
      </OrderCard>) : <Empty icon="orders" title="Заказов нет" text={f === 'active' ? 'Оформите заказ, и он появится здесь.' : 'Здесь будут доставленные и отменённые заказы.'} />}
      <ReviewSheet pid={rate} onClose={() => setRate(null)} />
    </Screen>
  );
}

function MenuRow({ icon, title, onPress, chev = true }: { icon: string; title: string; onPress: () => void; chev?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderBottomWidth: chev ? 1 : 0, borderColor: t.line }}>
      <Icon n={icon} color={icon === 'wa' ? undefined : RED} /><T m style={{ flex: 1 }}>{title}</T>{chev && <Icon n="chev" color={t.mute} />}
    </Pressable>
  );
}

export function Profile({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  if (!s.session) return <Login />;
  const av = (c: React.ReactNode) => <View style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }}>{c}</View>;
  const safeCard = s.safe !== 'ok' && (
    <View style={[card(t), { padding: 16, gap: 8, marginBottom: 14 }]}>
      <T b>Аккаунт владельца ещё не защищён</T>
      <T mute size={13}>{SAFEMSG[s.safe]}</T>
    </View>
  );
  if (s.owner) return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8, marginBottom: 18 }}>{av(<Icon n="chart" color={ACC} size={26} />)}<View><T b size={20}>Владелец</T><T mute size={14}>{s.settings.name}</T></View></View>
      {safeCard}
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="chart" title="Панель владельца" onPress={() => navigation.navigate('Adm')} />
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
    </Screen>
  );
  return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8, marginBottom: 18 }}>
        {av(<T xb size={24} color={ACC}>{(s.profile.name || '?')[0]}</T>)}
        <View style={{ flex: 1 }}><T b size={20}>{s.profile.name}</T><T mute size={14}>{fmtPh(s.session.phone)}</T></View>
      </View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="orders" title="Мои заказы" onPress={() => navigation.navigate('Orders')} />
        <MenuRow icon="box" title="История покупок" onPress={() => navigation.navigate('History')} />
        <MenuRow icon="heart" title="Избранное" onPress={() => navigation.navigate('Favs')} />
        <MenuRow icon="pin" title="Мои адреса" onPress={() => navigation.navigate('Addr')} />
        {!!s.waNum() && <MenuRow icon="wa" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
      <NotifCard />
    </Screen>
  );
}
