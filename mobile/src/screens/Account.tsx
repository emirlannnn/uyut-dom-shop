// Профиль, вход и регистрация покупателя, скрытый вход владельца, мои заказы
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, useWindowDimensions, View } from 'react-native';
import { SOFT, ACC, INK, useTheme } from '../theme';
import { colTx, plural, STAT, type Order } from '../data';
import { useShop } from '../store';
import { authMsg, fmtPh, normPh, SAFE } from '../util';
import { SmsSheet } from '../components/Sms';
import { askPermission, permission, type Perm } from '../notify';
import { Bar, Btn, card, Check, Empty, Field, Icon, OptRow, PwField, PwMatch, Screen, Seg, Sheet, T } from '../components/ui';
import { HomeLogo } from '../components/HomeLogo';
import { RateButtons, ReviewSheet, SmallBtn } from './Reviews';

export function Login() {
  const s = useShop();
  const [mode, setMode] = useState<'in' | 'reg' | 'own'>('in');
  const [ph, setPh] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [nm, setNm] = useState('');
  const [busy, setBusy] = useState(false);
  // fg: шаг «Забыли пароль?»; sms: для какого действия ждём код из SMS
  const [fg, setFg] = useState<null | 'wa' | 'ask' | 'newpw' | 'none'>(null), [fgPh, setFgPh] = useState(''), [fgCode, setFgCode] = useState('');
  const [sms, setSms] = useState<null | { kind: 'reg' | 'fg'; ph: string }>(null);
  const [np, setNp] = useState(''), [np2, setNp2] = useState('');
  const run = async (fn: () => Promise<any>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  // на iPhone новое окно нельзя открыть, пока закрывается предыдущее
  const later = (fn: () => void) => setTimeout(fn, 450);
  const onSmsCode = async (code: string) => {
    if (!sms) return;
    if (sms.kind === 'reg') { await s.registerSms(nm, sms.ph, pw, code); setSms(null); return; }
    setSms(null); setFgCode(code); setNp(''); setNp2('');
    later(() => setFg('newpw'));
  };
  // на «Забыли пароль?» с неизвестным номером сервис отвечает no_account — предлагаем регистрацию
  const onSmsError = (e: any) => { if (e && e.code === 'sms/no_account') { setSms(null); later(() => setFg('none')); return true; } return false; };
  const waForgot = () => Linking.openURL(s.waUrl('Здравствуйте! Не помню пароль от аккаунта на этот номер. Помогите восстановить вход'));
  const head = <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 10 }}><HomeLogo h={92} /></View>;
  const go = (m: 'in' | 'reg' | 'own') => { setMode(m); setPh(''); setPw(''); setPw2(''); };

  if (mode === 'own') return (
    <Screen>
      {head}
      <View style={{ gap: 14 }}>
        <T h size={26}>Вход для владельца</T>
        <Field label="Телефон владельца" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" />
        <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
        <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim(), true))} />
        <T mute size={14}>Аккаунт владельца один, создать второй нельзя.</T>
        <Pressable onPress={() => go('in')} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T style={{ textDecorationLine: 'underline' }}>Вход для покупателей</T></Pressable>
      </View>
    </Screen>
  );

  return (
    <Screen>
      {head}
      <Seg items={[['in', 'Вход'], ['reg', 'Регистрация']]} value={mode} onChange={k => go(k as any)} />
      {mode === 'reg' ? (
        <View style={{ gap: 14 }}>
          <T h size={26}>Создать аккаунт</T>
          <Field label="Имя" value={nm} onChangeText={setNm} autoComplete="name" />
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={pw2} onChangeText={setPw2} autoComplete="new-password" />
          <PwMatch a={pw} b={pw2} />
          {s.smsOn ? <>
            <Btn title="Получить код по SMS" loading={busy} onPress={() => { const p = s.regCheck(nm, ph, pw, pw2); if (p) setSms({ kind: 'reg', ph: p }); }} />
            <T mute size={14}>На этот номер придёт SMS с кодом подтверждения. По нему же можно будет восстановить пароль.</T>
          </> : <>
            <Btn title="Создать аккаунт" loading={busy} onPress={() => run(() => s.register(nm, ph, pw, pw2))} />
            <T mute size={14}>Входить вы будете по номеру телефона и паролю. По этому же номеру мы свяжемся с вами по заказу.</T>
          </>}
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T h size={26}>Вход в аккаунт</T>
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
          <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim()))} />
          <Pressable onPress={() => { setFgPh(ph); setFg(s.smsOn ? 'ask' : 'wa'); }} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T style={{ textDecorationLine: 'underline' }}>Забыли пароль?</T></Pressable>
          <Pressable onPress={() => go('own')} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T mute size={13}>Вход для владельца</T></Pressable>
          {!!s.waNum() && <Btn kind="ghost" icon="wa" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        </View>
      )}
      <SmsSheet phone={sms ? sms.ph : null} purpose={sms && sms.kind === 'fg' ? 'reset' : 'reg'} onCode={onSmsCode} onError={onSmsError} onCancel={() => setSms(null)} />
      <Sheet visible={!!fg} lock={fg === 'newpw'} onClose={() => setFg(null)}>
        {fg === 'wa' && <>
          <T h size={24}>Забыли пароль?</T>
          <T>Напишите нам в WhatsApp с того номера, на который зарегистрирован аккаунт. Так мы убедимся, что номер ваш.</T>
          <T>Мы удалим старый аккаунт, и вы сразу зарегистрируетесь с этим же номером и новым паролем.</T>
          <T mute size={14}>Адреса, избранное и история заказов начнутся заново. Уже оформленные заказы мы доставим.</T>
          {!!s.waNum() && <Btn icon="wa" title="Написать в WhatsApp" onPress={waForgot} />}
          <Btn kind="ghost" title="Закрыть" onPress={() => setFg(null)} />
        </>}
        {fg === 'ask' && <>
          <T h size={24}>Восстановить пароль</T>
          <T mute>Мы отправим SMS с кодом на номер, с которым вы регистрировались. После кода вы зададите новый пароль.</T>
          <Field label="Телефон" value={fgPh} onChangeText={setFgPh} keyboardType="phone-pad" placeholder="0555 123 456" />
          <Btn title="Получить код по SMS" onPress={() => { const p = normPh(fgPh); if (!/^996\d{9}$/.test(p)) { s.toast('Введите номер полностью'); return; } setFg(null); later(() => setSms({ kind: 'fg', ph: p })); }} />
          <Btn kind="ghost" title="Отмена" onPress={() => setFg(null)} />
        </>}
        {fg === 'newpw' && <>
          <T h size={24}>Новый пароль</T>
          <T mute>Номер {fmtPh(normPh(fgPh))} подтверждён. Придумайте новый пароль и введите его два раза.</T>
          <PwField value={np} onChangeText={setNp} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={np2} onChangeText={setNp2} autoComplete="new-password" />
          <PwMatch a={np} b={np2} />
          <Btn title="Сохранить пароль" loading={busy} onPress={() => {
            if (np.trim().length < 6) { s.toast('Пароль — минимум 6 символов'); return; }
            if (np.trim() !== np2.trim()) { s.toast('Пароли не совпадают'); return; }
            run(async () => {
              try { await s.resetSms(normPh(fgPh), fgCode, np); setFg(null); }
              catch (e: any) { s.toast(authMsg(e)); if (/code_expired|too_many_tries/.test(e && e.code)) setFg(null); }
            });
          }} />
          <Btn kind="ghost" title="Отмена" onPress={() => setFg(null)} />
        </>}
        {fg === 'none' && <>
          <T h size={22} style={{ textAlign: 'center' }}>Аккаунт не найден</T>
          <T mute style={{ textAlign: 'center' }}>С номером {fmtPh(normPh(fgPh))} никто не регистрировался. Создайте аккаунт — это займёт минуту.</T>
          <Btn title="Зарегистрироваться" onPress={() => { setFg(null); go('reg'); setPh(fgPh); }} />
        </>}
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
    <View style={{ backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 20, padding: 16, marginVertical: 14, gap: 9 }}>
      <T b>{owner ? 'Уведомления о новых заказах' : 'Уведомления о заказе'}</T>
      <T mute size={13}>{text}</T>
      {p === 'default' && <Btn title="Включить уведомления" icon="bell" onPress={() => askPermission().then(setP)} />}
    </View>
  );
}

const ST_BG: Record<string, [string, string]> = { new: [ACC, INK], work: [INK, '#fff'], ship: [INK, '#fff'], done: ['#DDF0E1', '#0F5E2C'] };
export function OrderCard({ o, children, admin }: { o: Order; children?: React.ReactNode; admin?: boolean }) {
  const s = useShop();
  const t = useTheme();
  const [bg, fg] = ST_BG[o.status] || [t.tile, t.ink];
  const date = new Date(o.date).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return (
    <View style={[card(t), { padding: 18, marginBottom: 12, gap: 9 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <T xb size={18}>Заказ №{o.num}</T>
        <View style={{ backgroundColor: bg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}><T m size={14} color={fg}>{STAT[o.status]}</T></View>
      </View>
      <T mute size={14}>{date}{admin ? ` · ${o.name}, ${fmtPh(o.contact || o.phone)}${(o as any).phoneOk === true ? ' (номер подтверждён)' : ''}` : ''}</T>
      <T mute size={14}>{[o.addr, o.shipName, o.payName, o.comment].filter(Boolean).join(' · ')}</T>
      <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line, paddingVertical: 10, gap: 4 }}>{o.items.map((i, n) => <T key={n}>{`${(admin && s.P(i.pid)?.name) || i.name} — ${i.qty} шт × ${s.money(i.unit)}${i.opt ? ' (опт)' : ''}`}{!!colTx(i) && <T mute>{'\n' + colTx(i)}</T>}</T>)}</View>
      {!!o.promo && <T mute size={14}>Промокод {o.promo}: −{s.money(o.disc || 0)}</T>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><T>Итого</T><T xb size={20}>{s.money(o.total)}</T></View>
      {!admin && <Steps status={o.status} />}
      {children}
    </View>
  );
}

// Шкала заказа для покупателя: где он сейчас
const STEPS: [string, string][] = [['new', 'Принят'], ['work', 'Собирается'], ['ship', 'В пути'], ['done', 'Доставлен']];
function Steps({ status }: { status: string }) {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const at = STEPS.findIndex(x => x[0] === status);
  if (at < 0 || status === 'done') return null;
  return (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
      {STEPS.map(([k, n], i) => (
        <View key={k} style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: i <= at ? INK : t.line }} />
          <T m size={width < 350 ? 10.5 : 12} color={i <= at ? t.ink : t.mute} numberOfLines={1}>{n}</T>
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
    <Screen><Bar title="Мои заказы" /><Empty icon="orders" title="Войдите, чтобы видеть заказы">
      <Btn title="Войти" style={{ alignSelf: 'stretch', marginHorizontal: 40 }} onPress={() => navigation.navigate('Tabs', { screen: 'Me' })} />
    </Empty></Screen>
  );
  const my = [...s.orders].sort((a, b) => b.date - a.date);
  const act = my.filter(o => !['done', 'cancel'].includes(o.status)), fin = my.filter(o => ['done', 'cancel'].includes(o.status));
  const a = f === 'active' ? act : fin;
  return (
    <Screen>
      <Bar title="Мои заказы" />
      <NotifCard />
      <Seg items={[['active', `Активные (${act.length})`], ['done', `Завершённые (${fin.length})`]]} value={f} onChange={k => setF(k as any)} />
      {f === 'done' && fin.some(o => o.status === 'done') && <OptRow icon="box" title="История покупок" sub="Купить снова и оценить товары" onPress={() => navigation.navigate('History')} />}
      {a.length ? a.map(o => <OrderCard key={o.id} o={o}>
        {o.status === 'done' && <RateButtons pids={o.items} onRate={setRate} />}
        <View style={{ flexDirection: 'row', marginTop: 6 }}>{f === 'active'
          ? !!s.waNum() && <SmallBtn icon="wa" title="Вопрос по заказу" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по заказу №' + o.num))} />
          : <SmallBtn icon="redo" title="Повторить заказ" onPress={() => { if (s.repeatOrder(o)) navigation.navigate('Tabs', { screen: 'Cart' }); }} />}</View>
      </OrderCard>) : <Empty icon="orders" title="Заказов нет" text={f === 'active' ? 'Оформите заказ, и он появится здесь.' : 'Здесь будут доставленные и отменённые заказы.'} />}
      <ReviewSheet pid={rate} onClose={() => setRate(null)} />
    </Screen>
  );
}

function MenuRow({ icon, title, note, onPress, chev = true }: { icon: string; title: string; note?: string; onPress: () => void; chev?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, borderBottomWidth: chev ? 1 : 0, borderColor: t.line }}>
      <Icon n={icon} /><T m size={16} style={{ flex: 1 }}>{title}</T>{!!note && <View style={{ backgroundColor: SOFT, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 2 }}><T b size={14}>{note}</T></View>}{chev && <Icon n="chev" color={t.mute} />}
    </Pressable>
  );
}

export function Profile({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  if (!s.session) return <Login />;
  const nAct = s.orders.filter(o => !['done', 'cancel'].includes(o.status)).length;
  const av = (c: React.ReactNode) => <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: SOFT, alignItems: 'center', justifyContent: 'center' }}>{c}</View>;
  const safeCard = s.safe !== 'ok' && (
    <View style={[card(t), { padding: 16, gap: 8, marginBottom: 14 }]}>
      <T b>Аккаунт владельца ещё не защищён</T>
      <T mute size={13}>{SAFEMSG[s.safe]}</T>
    </View>
  );
  if (s.owner) return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8, marginBottom: 18 }}>{av(<Icon n="chart" size={28} />)}<View><T h size={23}>Владелец</T><T mute size={14}>{s.settings.name}</T></View></View>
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
        {av(<T h size={25}>{(s.profile.name || '?')[0]}</T>)}
        <View style={{ flex: 1 }}><T h size={23}>{s.profile.name}</T><T mute size={16}>{fmtPh(s.session.phone)}</T></View>
      </View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="orders" title="Мои заказы" note={nAct ? `${nAct} ${plural(nAct, 'активный', 'активных', 'активных')}` : undefined} onPress={() => navigation.navigate('MyOrders')} />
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
