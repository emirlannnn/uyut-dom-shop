// Профиль, вход и регистрация покупателя, скрытый вход владельца, мои заказы
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { NAVY, ACC, RED, WARN, useTheme } from '../theme';
import { googleAvailable, googleIdToken } from '../google';
import { STAT, type Order } from '../data';
import { useShop } from '../store';
import { FAKE, fmtPh, mask } from '../util';
import { askPermission, permission, type Perm } from '../notify';
import { Bar, Btn, card, Check, Empty, Field, Icon, Logo, OptRow, Screen, Seg, Sheet, T } from '../components/ui';
import { RateButtons, ReviewSheet } from './Reviews';

const GSVG = '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

function GoogleButton() {
  const s = useShop();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const tok = await googleIdToken(); if (tok) await s.googleSignIn(tok); }
    catch (e: any) {
      const c = String(e && e.code || '');
      if (!/cancel/i.test(c)) s.toast(/PLAY_SERVICES/.test(c) ? 'Обновите сервисы Google Play' : 'Не получилось войти через Google' + (c ? ' (' + c + ')' : ''));
    } finally { setBusy(false); }
  };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Line /><T mute size={13}>или</T><Line /></View>
      <Btn kind="outline" title="Войти через Google" loading={busy} onPress={go} left={<SvgXml xml={GSVG} width={20} height={20} />} />
    </>
  );
}
function Line() { const t = useTheme(); return <View style={{ flex: 1, height: 1, backgroundColor: t.line }} />; }

export function Login() {
  const s = useShop();
  const t = useTheme();
  const [mode, setMode] = useState<'in' | 'reg' | 'own'>('in');
  const [ph, setPh] = useState(''), [pw, setPw] = useState(''), [nm, setNm] = useState(''), [em, setEm] = useState('');
  const [first, setFirst] = useState(false), [busy, setBusy] = useState(false);
  const [fg, setFg] = useState<null | 'ask' | 'sent' | 'none'>(null), [fgPh, setFgPh] = useState(''), [fgTo, setFgTo] = useState('');
  const run = async (fn: () => Promise<any>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  const head = <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 10 }}><Logo h={84} /></View>;

  if (mode === 'own') return (
    <Screen>
      {head}
      <View style={{ gap: 14 }}>
        <T xb size={26}>Вход для владельца</T>
        <Field label="Телефон владельца" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" />
        <Field label="Пароль" value={pw} onChangeText={setPw} secureTextEntry autoComplete="current-password" />
        <Check label="Первый вход: создать пароль владельца" value={first} onChange={setFirst} />
        <Btn title="Войти" loading={busy} onPress={() => { if (pw.length < 6) { s.toast('Пароль — минимум 6 символов'); return; } run(() => s.ownerLogin(ph, pw, first)); }} />
        <T mute size={14}>Аккаунт владельца один. Войти сюда можно только с номером владельца.</T>
        <Pressable onPress={() => setMode('in')} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>← Вход для покупателей</T></Pressable>
      </View>
    </Screen>
  );

  return (
    <Screen>
      {head}
      <Seg items={[['in', 'Вход'], ['reg', 'Регистрация']]} value={mode} onChange={k => setMode(k as any)} />
      {mode === 'reg' ? (
        <View style={{ gap: 14 }}>
          <T xb size={26}>Создать аккаунт</T>
          <Field label="Имя" value={nm} onChangeText={setNm} autoComplete="name" />
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <Field label="Пароль" value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" />
          <Field label="Email — необязательно, нужен чтобы восстановить пароль" value={em} onChangeText={setEm} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <Btn title="Зарегистрироваться" loading={busy} onPress={() => { if (!nm.trim()) { s.toast('Введите имя'); return; } run(() => s.register(nm.trim(), ph, pw, em.trim())); }} />
          {googleAvailable() && <GoogleButton />}
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T xb size={26}>Вход в аккаунт</T>
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <Field label="Пароль" value={pw} onChangeText={setPw} secureTextEntry autoComplete="current-password" />
          <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw))} />
          <Pressable onPress={() => { setFgPh(ph); setFg('ask'); }} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>Забыли пароль?</T></Pressable>
          {googleAvailable() && <GoogleButton />}
          <Pressable onPress={() => setMode('own')} style={{ alignSelf: 'center', paddingVertical: 2, opacity: 0.7 }}><T mute size={12}>Вход для владельца</T></Pressable>
          {!!s.waNum() && <Btn kind="ghost" icon="chat" title="Написать в поддержку в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        </View>
      )}
      <Sheet visible={!!fg} onClose={() => setFg(null)}>
        {fg === 'ask' && <>
          <T xb size={24}>Восстановить пароль</T>
          <T mute>Если при регистрации вы указали email, мы пришлём на него ссылку для нового пароля.</T>
          <Field label="Телефон" value={fgPh} onChangeText={setFgPh} keyboardType="phone-pad" />
          <Btn title="Отправить ссылку" loading={busy} onPress={() => run(async () => { const r = await s.forgot(fgPh); if (r.ok) { setFgTo(r.to || ''); setFg('sent'); } else if (r.to === '') setFg('none'); })} />
          <Btn kind="ghost" title="Отмена" onPress={() => setFg(null)} />
        </>}
        {fg === 'sent' && <>
          <T b size={20} style={{ textAlign: 'center' }}>Письмо отправлено</T>
          <T mute style={{ textAlign: 'center' }}>Мы отправили ссылку на {mask(fgTo)}. Откройте письмо (проверьте и «Спам»), задайте новый пароль и войдите по телефону.</T>
          <Btn title="Хорошо" onPress={() => setFg(null)} />
        </>}
        {fg === 'none' && <>
          <T b size={20} style={{ textAlign: 'center' }}>Email не привязан</T>
          <T mute style={{ textAlign: 'center' }}>К этому номеру не привязан email, поэтому ссылку отправить некуда. Свяжитесь с магазином, чтобы восстановить доступ.</T>
          <Btn title="Понятно" onPress={() => setFg(null)} />
        </>}
      </Sheet>
    </Screen>
  );
}

// Шторка «Почти готово» после первого входа через Google
export function PhoneSheet() {
  const s = useShop();
  const [nm, setNm] = useState(''), [ph, setPh] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (s.phoneAsk) setNm(s.phoneAsk.name); }, [s.phoneAsk]);
  return (
    <Sheet visible={!!s.phoneAsk} onClose={() => {}} lock>
      <T xb size={24}>Почти готово</T>
      <T mute>Укажите имя и телефон, чтобы мы могли связаться с вами по заказу. Дальше можно входить через Google одной кнопкой.</T>
      <Field label="Имя" value={nm} onChangeText={setNm} />
      <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" placeholder="0555 123 456" />
      <Btn title="Продолжить" loading={busy} onPress={async () => { setBusy(true); await s.finishPhone(nm.trim(), ph); setBusy(false); }} />
      <Btn kind="ghost" title="Отмена" onPress={s.cancelPhone} />
    </Sheet>
  );
}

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
    <View style={{ backgroundColor: t.tile, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14, marginVertical: 14, gap: 8 }}>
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
    <View style={[card(t), { padding: 16, marginBottom: 14, gap: 6 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <T xb>Заказ №{o.num}</T>
        <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3 }}><T b size={12} color={fg}>{STAT[o.status]}</T></View>
      </View>
      <T mute size={14}>{date}{admin ? ` · ${o.name}, ${fmtPh(o.contact || o.phone)}` : ''}</T>
      <T mute size={14}>{[o.addr, o.shipName, o.payName, o.comment].filter(Boolean).join(' · ')}</T>
      <T size={14}>{o.items.map(i => `${i.name} — ${i.qty} шт × ${s.money(i.unit)}${i.opt ? ' (опт)' : ''}`).join('\n')}</T>
      {!!o.promo && <T mute size={14}>Промокод {o.promo}: −{s.money(o.disc || 0)}</T>}
      <T xb>Итого: {s.money(o.total)}</T>
      {children}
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
      {a.length ? a.map(o => <OrderCard key={o.id} o={o}>{o.status === 'done' && <RateButtons pids={o.items} onRate={setRate} />}</OrderCard>) : <Empty icon="orders" title="Заказов нет" text={f === 'active' ? 'Оформите заказ, и он появится здесь.' : 'Здесь будут доставленные и отменённые заказы.'} />}
      <ReviewSheet pid={rate} onClose={() => setRate(null)} />
    </Screen>
  );
}

function MenuRow({ icon, title, onPress, chev = true }: { icon: string; title: string; onPress: () => void; chev?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderBottomWidth: 1, borderColor: t.line }}>
      <Icon n={icon} /><T m style={{ flex: 1 }}>{title}</T>{chev && <Icon n="chev" color={t.mute} />}
    </Pressable>
  );
}

export function Profile({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [em, setEm] = useState<null | 'ask' | 'sent'>(null), [mail, setMail] = useState(''), [busy, setBusy] = useState(false);
  if (!s.session) return <Login />;
  const av = (c: React.ReactNode) => <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }}>{c}</View>;
  if (s.owner) return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 20 }}>{av(<Icon n="chart" color={ACC} size={30} />)}<T b size={20}>Владелец</T><T mute size={14}>{s.settings.name}</T></View>
      <MenuRow icon="chart" title="Панель владельца" onPress={() => navigation.navigate('Adm')} />
      <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
    </Screen>
  );
  const cur = s.currentEmail(), real = cur && !cur.endsWith(FAKE);
  return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ alignItems: 'center', gap: 6, marginTop: 12, marginBottom: 20 }}>
        {av(<T xb size={28} color={ACC}>{(s.profile.name || '?')[0]}</T>)}
        <T b size={20}>{s.profile.name}</T><T mute size={14}>{fmtPh(s.session.phone)}</T>
      </View>
      <MenuRow icon="orders" title="Мои заказы" onPress={() => navigation.navigate('Orders')} />
      <MenuRow icon="box" title="История покупок" onPress={() => navigation.navigate('History')} />
      <MenuRow icon="heart" title="Избранное" onPress={() => navigation.navigate('Favs')} />
      <MenuRow icon="pin" title="Мои адреса" onPress={() => navigation.navigate('Addr')} />
      {!!s.waNum() && <MenuRow icon="chat" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
      {!s.isGoogle() && <MenuRow icon="user" title="Email для восстановления" onPress={() => { setMail(real ? cur : ''); setEm('ask'); }} />}
      <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      <NotifCard />
      <Sheet visible={!!em} onClose={() => setEm(null)}>
        {em === 'ask' ? <>
          <T xb size={24}>Email для восстановления</T>
          <T mute>{real ? `Сейчас: ${cur}. ` : ''}Если забудете пароль, ссылка для нового придёт на этот email. Входить вы продолжите по телефону.</T>
          <Field label="Email" value={mail} onChangeText={setMail} keyboardType="email-address" autoCapitalize="none" />
          <Btn title="Сохранить" loading={busy} onPress={async () => { setBusy(true); const ok = await s.setRecoveryEmail(mail.trim()); setBusy(false); if (ok) setEm('sent'); }} />
          <Btn kind="ghost" title="Отмена" onPress={() => setEm(null)} />
        </> : <>
          <T b size={20} style={{ textAlign: 'center' }}>Подтвердите email</T>
          <T mute style={{ textAlign: 'center' }}>Мы отправили письмо на {mail}. Откройте ссылку в нём, и email будет привязан. Входите по телефону, как раньше.</T>
          <Btn title="Хорошо" onPress={() => setEm(null)} />
        </>}
      </Sheet>
    </Screen>
  );
}
