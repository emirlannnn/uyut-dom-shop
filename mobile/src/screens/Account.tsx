// Профиль, вход и регистрация покупателя, скрытый вход владельца, мои заказы
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { NAVY, ACC, RED, WARN, useTheme } from '../theme';
import { STAT, type Order } from '../data';
import { useShop } from '../store';
import { fmtPh } from '../util';
import { askPermission, permission, type Perm } from '../notify';
import { Bar, Btn, card, Check, Empty, Field, Icon, OptRow, PwField, PwMatch, Screen, Seg, Sheet, T } from '../components/ui';
import { HomeLogo } from '../components/HomeLogo';
import { RateButtons, ReviewSheet } from './Reviews';

export function Login() {
  const s = useShop();
  const [mode, setMode] = useState<'in' | 'reg' | 'own'>('in');
  const [ph, setPh] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [nm, setNm] = useState(''), [em, setEm] = useState('');
  const [first, setFirst] = useState(false), [busy, setBusy] = useState(false);
  const [fg, setFg] = useState<null | 'ask' | 'sent'>(null), [fgEm, setFgEm] = useState('');
  const run = async (fn: () => Promise<any>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  const head = <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 10 }}><HomeLogo h={92} /></View>;
  const go = (m: 'in' | 'reg' | 'own') => { setMode(m); setPh(''); setPw(''); setPw2(''); };

  if (mode === 'own') return (
    <Screen>
      {head}
      <View style={{ gap: 14 }}>
        <T xb size={26}>Вход для владельца</T>
        <Field label="Телефон владельца" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" />
        <PwField value={pw} onChangeText={setPw} autoComplete={first ? 'new-password' : 'current-password'} />
        {first && <><PwField label="Повторите пароль" value={pw2} onChangeText={setPw2} autoComplete="new-password" /><PwMatch a={pw} b={pw2} /></>}
        <Check label="Первый вход: создать пароль владельца" value={first} onChange={setFirst} />
        <Btn title="Войти" loading={busy} onPress={() => {
          if (pw.trim().length < 6) { s.toast('Пароль — минимум 6 символов'); return; }
          if (first && pw.trim() !== pw2.trim()) { s.toast('Пароли не совпадают'); return; }
          run(() => s.ownerLogin(ph, pw.trim(), first));
        }} />
        <T mute size={14}>Аккаунт владельца один. Войти сюда можно только с номером владельца.</T>
        <Pressable onPress={() => go('in')} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>← Вход для покупателей</T></Pressable>
      </View>
    </Screen>
  );

  if (s.needInfo) return (
    <Screen>
      {head}
      <View style={{ gap: 14 }}>
        <T xb size={26}>Почти готово</T>
        <T mute>Укажите имя и телефон, чтобы мы могли связаться с вами по заказу.</T>
        <Field label="Имя" value={nm} onChangeText={setNm} autoComplete="name" />
        <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
        <Btn title="Сохранить" loading={busy} onPress={() => run(() => s.saveInfo(nm, ph))} />
        <Btn kind="ghost" title="Выйти" onPress={s.logout} />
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
          <Field label="Email" value={em} onChangeText={setEm} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={pw2} onChangeText={setPw2} autoComplete="new-password" />
          <PwMatch a={pw} b={pw2} />
          <Btn title="Создать аккаунт" loading={busy} onPress={() => run(() => s.register(nm, em, ph, pw, pw2))} />
          <T mute size={14}>Входить вы будете по email и паролю. Телефон нужен, чтобы связаться с вами по заказу.</T>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T xb size={26}>Вход в аккаунт</T>
          <Field label="Email или телефон" value={ph} onChangeText={setPh} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="username" />
          <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
          <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim()))} />
          <Pressable onPress={() => { setFgEm(ph.includes('@') ? ph : ''); setFg('ask'); }} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>Забыли пароль?</T></Pressable>
          <T mute size={14}>Регистрировались по номеру телефона? Введите номер вместо email.</T>
          <Pressable onPress={() => go('own')} style={{ alignSelf: 'center', paddingVertical: 2, opacity: 0.7 }}><T mute size={12}>Вход для владельца</T></Pressable>
          {!!s.waNum() && <Btn kind="ghost" icon="wa" title="Написать в поддержку в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        </View>
      )}
      <Sheet visible={!!fg} onClose={() => setFg(null)}>
        {fg === 'ask' && <>
          <T xb size={24}>Восстановить пароль</T>
          <T mute>Введите email, с которым вы регистрировались. Мы отправим письмо со ссылкой для нового пароля.</T>
          <Field label="Email" value={fgEm} onChangeText={setFgEm} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <Btn title="Отправить письмо" loading={busy} onPress={() => run(async () => { if (await s.forgot(fgEm)) setFg('sent'); })} />
          {!!s.waNum() && <>
            <T mute size={14}>Регистрировались по номеру телефона и не привязали email? Напишите нам.</T>
            <Btn kind="ghost" icon="wa" title="Написать в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Не могу войти в аккаунт'))} />
          </>}
          <Btn kind="ghost" title="Отмена" onPress={() => setFg(null)} />
        </>}
        {fg === 'sent' && <MailSent text={'Если аккаунт с адресом ' + fgEm.trim() + ' есть, на него придёт ссылка для нового пароля.'} onClose={() => setFg(null)} />}
      </Sheet>
    </Screen>
  );
}

function MailSent({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <>
      <T b size={20} style={{ textAlign: 'center' }}>Проверьте почту</T>
      <T mute style={{ textAlign: 'center' }}>{text}</T>
      <T mute style={{ textAlign: 'center' }}>Письма нет? Посмотрите в папке «Спам».</T>
      <Btn title="Хорошо" onPress={onClose} />
    </>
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
      <T mute size={14}>{date}{admin ? ` · ${o.name}, ${fmtPh(o.contact || o.phone)}${(o as any).phoneOk === true ? ' (номер подтверждён)' : ''}` : ''}</T>
      <T mute size={14}>{[o.addr, o.shipName, o.payName, o.comment].filter(Boolean).join(' · ')}</T>
      <T size={14}>{o.items.map(i => `${(admin && s.P(i.pid)?.name) || i.name} — ${i.qty} шт × ${s.money(i.unit)}${i.opt ? ' (опт)' : ''}`).join('\n')}</T>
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
      {a.length ? a.map(o => <OrderCard key={o.id} o={o}>{o.status === 'done' && <RateButtons pids={o.items} onRate={setRate} />}</OrderCard>) : <Empty icon="orders" title="Заказов нет" text={f === 'active' ? 'Оформите заказ, и он появится здесь.' : 'Здесь будут доставленные и отменённые заказы.'} />}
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
  const [lm, setLm] = useState<null | 'ask' | 'sent'>(null), [lmEm, setLmEm] = useState(''), [lmPw, setLmPw] = useState(''), [busy, setBusy] = useState(false);
  if (!s.session) return <Login />;
  const av = (c: React.ReactNode) => <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }}>{c}</View>;
  if (s.owner) return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 20 }}>{av(<Icon n="chart" color={ACC} size={30} />)}<T b size={20}>Владелец</T><T mute size={14}>{s.settings.name}</T></View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="chart" title="Панель владельца" onPress={() => navigation.navigate('Adm')} />
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
    </Screen>
  );
  return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ alignItems: 'center', gap: 6, marginTop: 12, marginBottom: 20 }}>
        {av(<T xb size={28} color={ACC}>{(s.profile.name || '?')[0]}</T>)}
        <T b size={20}>{s.profile.name}</T><T mute size={14}>{fmtPh(s.session.phone)}</T>
        {!!s.realMail() && <T mute size={14}>{s.realMail()}</T>}
      </View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="orders" title="Мои заказы" onPress={() => navigation.navigate('Orders')} />
        <MenuRow icon="box" title="История покупок" onPress={() => navigation.navigate('History')} />
        <MenuRow icon="heart" title="Избранное" onPress={() => navigation.navigate('Favs')} />
        <MenuRow icon="pin" title="Мои адреса" onPress={() => navigation.navigate('Addr')} />
        {!!s.waNum() && <MenuRow icon="wa" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        {!s.realMail() && <MenuRow icon="user" title="Привязать email для входа" onPress={() => { setLmEm(''); setLmPw(''); setLm('ask'); }} />}
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
      <NotifCard />
      <Sheet visible={!!lm} onClose={() => setLm(null)}>
        {lm === 'ask' && <>
          <T xb size={24}>Привязать email</T>
          <T mute>Мы отправим письмо со ссылкой. Когда вы её откроете, входить нужно будет по email, а не по номеру телефона. Пароль останется прежним, и его можно будет восстановить через почту.</T>
          <Field label="Email" value={lmEm} onChangeText={setLmEm} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <PwField label="Ваш пароль сейчас" value={lmPw} onChangeText={setLmPw} autoComplete="current-password" />
          <Btn title="Отправить письмо" loading={busy} onPress={async () => { setBusy(true); if (await s.linkMail(lmEm, lmPw)) setLm('sent'); setBusy(false); }} />
          <Btn kind="ghost" title="Отмена" onPress={() => setLm(null)} />
        </>}
        {lm === 'sent' && <MailSent text={'Откройте письмо, которое пришло на ' + lmEm.trim() + ', и нажмите на ссылку. После этого войдите с этим email и прежним паролем.'} onClose={() => setLm(null)} />}
      </Sheet>
    </Screen>
  );
}
