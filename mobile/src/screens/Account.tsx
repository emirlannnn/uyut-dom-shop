// Профиль, вход и регистрация покупателя, скрытый вход владельца, мои заказы
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { NAVY, ACC, RED, WARN, useTheme } from '../theme';
import { STAT, type Order } from '../data';
import { useShop } from '../store';
import { fmtPh, mask, normPh } from '../util';
import { SmsSheet } from '../components/Sms';
import { askPermission, permission, type Perm } from '../notify';
import { Bar, Btn, card, Check, Empty, Field, Icon, OptRow, PwField, PwMatch, Screen, Seg, Sheet, T } from '../components/ui';
import { HomeLogo } from '../components/HomeLogo';
import { RateButtons, ReviewSheet } from './Reviews';

export function Login() {
  const s = useShop();
  const [mode, setMode] = useState<'in' | 'reg' | 'own'>('in');
  const [ph, setPh] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [nm, setNm] = useState('');
  const [byMail, setByMail] = useState(false);
  const [first, setFirst] = useState(false), [busy, setBusy] = useState(false);
  // sms: для какого действия ждём код; fg: шаг восстановления пароля
  const [sms, setSms] = useState<null | { kind: 'reg' | 'fg'; ph: string }>(null);
  const [fg, setFg] = useState<null | 'ask' | 'newpw' | 'none' | 'old' | 'mail'>(null), [fgPh, setFgPh] = useState(''), [fgTo, setFgTo] = useState('');
  const [np, setNp] = useState(''), [np2, setNp2] = useState('');
  const run = async (fn: () => Promise<any>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  // на iPhone новое окно нельзя открыть, пока закрывается предыдущее
  const later = (fn: () => void) => setTimeout(fn, 450);
  const head = <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 10 }}><HomeLogo h={92} /></View>;
  const go = (m: 'in' | 'reg' | 'own') => { setMode(m); if (byMail) { setByMail(false); setPh(''); } setPw(''); setPw2(''); };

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

  const onSmsCode = async (vid: string, code: string) => {
    if (!sms) return;
    if (sms.kind === 'reg') { await s.registerSms(nm, sms.ph, pw, vid, code); setSms(null); return; }
    const r = await s.forgotSms(sms.ph, vid, code);
    setSms(null);
    if (r.r === 'reset') { setNp(''); setNp2(''); }
    if (r.to) setFgTo(r.to);
    later(() => setFg(r.r === 'reset' ? 'newpw' : r.r));
  };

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
          <Btn title="Получить код по SMS" loading={busy} onPress={() => run(async () => { const p = await s.regCheck(nm, ph, pw, pw2); if (p) setSms({ kind: 'reg', ph: p }); })} />
          <T mute size={14}>На этот номер придёт SMS с кодом подтверждения. По нему же можно будет восстановить пароль.</T>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T xb size={26}>Вход в аккаунт</T>
          {byMail
            ? <Field label="Email" value={ph} onChangeText={setPh} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            : <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />}
          <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
          <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim()))} />
          <Pressable onPress={() => { setByMail(!byMail); setPh(''); }} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>{byMail ? 'Войти по номеру телефона' : 'При регистрации указывали email? Войти по email'}</T></Pressable>
          <Pressable onPress={() => { setFgPh(ph); setFg('ask'); }} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>Забыли пароль?</T></Pressable>
          <Pressable onPress={() => go('own')} style={{ alignSelf: 'center', paddingVertical: 2, opacity: 0.7 }}><T mute size={12}>Вход для владельца</T></Pressable>
          {!!s.waNum() && <Btn kind="ghost" icon="wa" title="Написать в поддержку в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        </View>
      )}
      <SmsSheet phone={sms ? sms.ph : null} onCode={onSmsCode} onCancel={() => setSms(null)} />
      <Sheet visible={!!fg} lock={fg === 'newpw'} onClose={() => setFg(null)}>
        {fg === 'ask' && <>
          <T xb size={24}>Восстановить пароль</T>
          <T mute>Мы отправим SMS с кодом на номер, с которым вы регистрировались. После кода вы зададите новый пароль.</T>
          <Field label="Телефон" value={fgPh} onChangeText={setFgPh} keyboardType="phone-pad" placeholder="0555 123 456" />
          <Btn title="Получить код по SMS" onPress={() => { const p = normPh(fgPh); if (!/^996\d{9}$/.test(p)) { s.toast('Введите номер полностью'); return; } setFg(null); later(() => setSms({ kind: 'fg', ph: p })); }} />
          <Btn kind="ghost" title="Отмена" onPress={() => setFg(null)} />
        </>}
        {fg === 'newpw' && <>
          <T xb size={24}>Новый пароль</T>
          <T mute>Номер {fmtPh(normPh(fgPh))} подтверждён. Придумайте новый пароль и введите его два раза.</T>
          <PwField value={np} onChangeText={setNp} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={np2} onChangeText={setNp2} autoComplete="new-password" />
          <PwMatch a={np} b={np2} />
          <Btn title="Сохранить пароль" loading={busy} onPress={() => {
            if (np.trim().length < 6) { s.toast('Пароль — минимум 6 символов'); return; }
            if (np.trim() !== np2.trim()) { s.toast('Пароли не совпадают'); return; }
            run(async () => { if (await s.setNewPassword(np)) setFg(null); });
          }} />
          <Btn kind="ghost" title="Отмена" onPress={() => { setFg(null); s.cancelReset(); }} />
        </>}
        {fg === 'none' && <>
          <T b size={20} style={{ textAlign: 'center' }}>Аккаунт не найден</T>
          <T mute style={{ textAlign: 'center' }}>С номером {fmtPh(normPh(fgPh))} никто не регистрировался. Создайте аккаунт — это займёт минуту.</T>
          <Btn title="Зарегистрироваться" onPress={() => { setFg(null); setPh(fgPh); go('reg'); }} />
        </>}
        {fg === 'mail' && <>
          <T b size={20} style={{ textAlign: 'center' }}>Письмо отправлено</T>
          <T mute style={{ textAlign: 'center' }}>Этот аккаунт создан до входа по SMS, поэтому ссылку для нового пароля мы отправили на {mask(fgTo)}. После входа нажмите в профиле «Подтвердить номер», и в следующий раз хватит SMS.</T>
          <Btn title="Хорошо" onPress={() => setFg(null)} />
        </>}
        {fg === 'old' && <>
          <T b size={20} style={{ textAlign: 'center' }}>Номер ещё не подтверждён</T>
          <T mute style={{ textAlign: 'center' }}>Этот аккаунт создан до входа по SMS, и пароль по коду для него сменить нельзя. Напишите в магазин — вам помогут восстановить доступ.</T>
          {!!s.waNum() && <Btn icon="wa" title="Написать в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Не могу войти в аккаунт ' + fmtPh(normPh(fgPh))))} />}
          <Btn kind="ghost" title="Понятно" onPress={() => setFg(null)} />
        </>}
      </Sheet>
    </Screen>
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
      <T mute size={14}>{date}{admin ? ` · ${o.name}, ${fmtPh(o.contact || o.phone)}${(o as any).phoneOk === false ? ' (номер не подтверждён по SMS)' : ''}` : ''}</T>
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
  const [sms, setSms] = useState(false);
  if (!s.session) return <Login />;
  const av = (c: React.ReactNode) => <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' }}>{c}</View>;
  if (s.owner) return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 20 }}>{av(<Icon n="chart" color={ACC} size={30} />)}<T b size={20}>Владелец</T><T mute size={14}>{s.settings.name}</T></View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="chart" title="Панель владельца" onPress={() => navigation.navigate('Adm')} />
        {!s.hasPhone() && <MenuRow icon="user" title="Подтвердить номер для восстановления" onPress={() => setSms(true)} />}
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
      <SmsSheet phone={sms && s.session ? s.session.phone : null} title="Подтвердить номер" onCode={async (v, c) => { await s.linkPhone(v, c); setSms(false); }} onCancel={() => setSms(false)} />
    </Screen>
  );
  return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ alignItems: 'center', gap: 6, marginTop: 12, marginBottom: 20 }}>
        {av(<T xb size={28} color={ACC}>{(s.profile.name || '?')[0]}</T>)}
        <T b size={20}>{s.profile.name}</T><T mute size={14}>{fmtPh(s.session.phone)}</T>
      </View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="orders" title="Мои заказы" onPress={() => navigation.navigate('Orders')} />
        <MenuRow icon="box" title="История покупок" onPress={() => navigation.navigate('History')} />
        <MenuRow icon="heart" title="Избранное" onPress={() => navigation.navigate('Favs')} />
        <MenuRow icon="pin" title="Мои адреса" onPress={() => navigation.navigate('Addr')} />
        {!!s.waNum() && <MenuRow icon="wa" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        {!s.hasPhone() && <MenuRow icon="user" title="Подтвердить номер для восстановления" onPress={() => setSms(true)} />}
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
      <NotifCard />
      <SmsSheet phone={sms && s.session ? s.session.phone : null} title="Подтвердить номер" onCode={async (v, c) => { await s.linkPhone(v, c); setSms(false); }} onCancel={() => setSms(false)} />
    </Screen>
  );
}
