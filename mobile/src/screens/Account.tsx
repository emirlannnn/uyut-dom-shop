// Профиль, вход и регистрация покупателя, скрытый вход владельца, мои заказы
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ACC, GUT, HEAD, INK, RED, SUN, useTheme } from '../theme';
import { colTx, plural, SITE, STAT, type Order } from '../data';
import { type Proof, useShop } from '../store';
import { authMsg, fmtPh, normPh } from '../util';
import { SmsSheet } from '../components/Sms';
import { askPermission, permission, type Perm } from '../notify';
import { Bar, Btn, card, Check, Empty, Field, Grad, Head, Icon, IconBtn, OptRow, ProductImage, PwField, PwMatch, Screen, Seg, Sheet, T, WA_GREEN } from '../components/ui';
import { HomeLogo } from '../components/HomeLogo';
import { ReviewSheet, SmallBtn } from './Reviews';

function PrivacyLink() {
  return <Pressable accessibilityRole="link" onPress={() => Linking.openURL(SITE + 'privacy.html')} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T mute size={14} style={{ textDecorationLine: 'underline' }}>Политика конфиденциальности</T></Pressable>;
}

// Удаление аккаунта: пароль вместо подтверждения, чтобы не удалить случайно
function DeleteSheet({ visible, active, onClose }: { visible: boolean; active: number; onClose: () => void }) {
  const s = useShop();
  const [pw, setPw] = useState(''), [busy, setBusy] = useState(false);
  const close = () => { setPw(''); onClose(); };
  return (
    <Sheet visible={visible} lock={busy} onClose={close} title="Удалить аккаунт?">
      <T>Мы сразу удалим ваш вход, имя, адреса, избранное и отзывы. Вернуть их будет нельзя.</T>
      <T>Сведения об уже оформленных заказах останутся у магазина для учёта и возвратов.</T>
      {active > 0 && <T b>{`У вас ${active} ${plural(active, 'незавершённый заказ', 'незавершённых заказа', 'незавершённых заказов')}. Магазин выполнит ${active === 1 ? 'его' : 'их'}, но следить за статусом вы не сможете.`}</T>}
      <PwField label="Введите пароль, чтобы подтвердить" value={pw} onChangeText={setPw} autoComplete="current-password" />
      <Btn kind="red" icon="trash" title="Удалить навсегда" disabled={!pw.trim()} loading={busy} onPress={async () => { setBusy(true); const ok = await s.deleteAccount(pw.trim()); setBusy(false); if (ok) close(); }} />
      <Btn kind="ghost" title="Отмена" disabled={busy} onPress={close} />
    </Sheet>
  );
}

export function Login() {
  const s = useShop();
  const [mode, setMode] = useState<'in' | 'reg' | 'own'>('in');
  const [ph, setPh] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [nm, setNm] = useState('');
  const [busy, setBusy] = useState(false);
  // fg: шаг «Забыли пароль?»; sms: для какого действия ждём подтверждения номера
  const [fg, setFg] = useState<null | 'wa' | 'ask' | 'newpw' | 'none'>(null), [fgPh, setFgPh] = useState(''), [fgProof, setFgProof] = useState<Proof>({});
  const [sms, setSms] = useState<null | { kind: 'reg' | 'fg'; ph: string }>(null);
  const [np, setNp] = useState(''), [np2, setNp2] = useState('');
  const run = async (fn: () => Promise<any>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  // на iPhone новое окно нельзя открыть, пока закрывается предыдущее
  const later = (fn: () => void) => setTimeout(fn, 450);
  const onProof = async (pr: Proof) => {
    if (!sms) return;
    if (sms.kind === 'reg') { await s.registerSms(nm, sms.ph, pw, pr); setSms(null); return; }
    setSms(null); setFgProof(pr); setNp(''); setNp2('');
    later(() => setFg('newpw'));
  };
  // на «Забыли пароль?» с неизвестным номером сервис отвечает no_account — предлагаем регистрацию
  const onSmsError = (e: any) => { if (e && e.code === 'sms/no_account') { setSms(null); later(() => setFg('none')); return true; } return false; };
  const waForgot = () => Linking.openURL(s.waUrl('Здравствуйте! Не помню пароль от аккаунта на этот номер. Помогите восстановить вход'));
  const head = <View style={{ marginHorizontal: -GUT, marginBottom: 28 }}>
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -600, height: 601, backgroundColor: HEAD[0] }} />
    <Head style={{ justifyContent: 'center', paddingBottom: 8 }}><HomeLogo h={126} /></Head>
  </View>;
  const go = (m: 'in' | 'reg' | 'own') => { setMode(m); setPh(''); setPw(''); setPw2(''); };

  if (mode === 'own') return (
    <Screen>
      {head}
      <View style={{ gap: 14 }}>
        <T h size={24}>Вход для владельца</T>
        <Field label="Телефон владельца" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" />
        <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
        <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim(), true))} />
        <T mute size={14}>Используйте номер, привязанный к магазину.</T>
        <Pressable onPress={() => go('in')} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T style={{ textDecorationLine: 'underline' }}>Вход для покупателей</T></Pressable>
      </View>
    </Screen>
  );

  return (
    <Screen>
      {head}
      <Seg items={[['in', 'Вход'], ['reg', 'Регистрация']]} value={mode} pill onChange={k => go(k as any)} />
      {mode === 'reg' ? (
        <View style={{ gap: 14 }}>
          <T h size={24}>Создать аккаунт</T>
          <Field label="Имя" value={nm} onChangeText={setNm} autoComplete="name" />
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={pw2} onChangeText={setPw2} autoComplete="new-password" />
          <PwMatch a={pw} b={pw2} />
          {s.smsOn ? <>
            <Btn title="Подтвердить номер" loading={busy} onPress={() => { const p = s.regCheck(nm, ph, pw, pw2); if (p) setSms({ kind: 'reg', ph: p }); }} />
            <T mute size={14}>Номер нужен для входа и восстановления пароля.</T>
          </> : <>
            <Btn title="Создать аккаунт" loading={busy} onPress={() => run(() => s.register(nm, ph, pw, pw2))} />
            <T mute size={14}>Для входа понадобятся телефон и пароль. По этому же номеру мы свяжемся с вами по заказу.</T>
          </>}
          <PrivacyLink />
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <T h size={24}>Вход в аккаунт</T>
          <Field label="Телефон" value={ph} onChangeText={setPh} keyboardType="phone-pad" autoComplete="tel" placeholder="0555 123 456" />
          <PwField value={pw} onChangeText={setPw} autoComplete="current-password" />
          <Btn title="Войти" loading={busy} onPress={() => run(() => s.login(ph, pw.trim()))} />
          <Pressable onPress={() => { setFgPh(ph); setFg(s.smsOn ? 'ask' : 'wa'); }} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T style={{ textDecorationLine: 'underline' }}>Забыли пароль?</T></Pressable>
          <Pressable onPress={() => go('own')} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T mute size={13}>Вход для владельца</T></Pressable>
          {!!s.waNum() && <Btn kind="ghost" icon="wa" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} />}
        </View>
      )}
      <SmsSheet phone={sms ? sms.ph : null} purpose={sms && sms.kind === 'fg' ? 'reset' : 'reg'} onProof={onProof} onError={onSmsError} onCancel={() => setSms(null)} />
      <Sheet visible={!!fg} lock={fg === 'newpw'} onClose={() => setFg(null)}>
        {fg === 'wa' && <>
          <T h size={24}>Забыли пароль?</T>
          <T>Напишите нам в WhatsApp с того номера, на который зарегистрирован аккаунт. Так мы убедимся, что номер ваш.</T>
          <T>Поддержка подскажет, как восстановить доступ. Не отправляйте пароли и коды подтверждения в чат.</T>
          {!!s.waNum() && <Btn icon="wa" title="Написать в WhatsApp" onPress={waForgot} />}
          <Btn kind="ghost" title="Закрыть" onPress={() => setFg(null)} />
        </>}
        {fg === 'ask' && <>
          <T h size={24}>Восстановить пароль</T>
          <T mute>Подтвердите номер, с которым вы регистрировались, и задайте новый пароль.</T>
          <Field label="Телефон" value={fgPh} onChangeText={setFgPh} keyboardType="phone-pad" placeholder="0555 123 456" />
          <Btn title="Подтвердить номер" onPress={() => { const p = normPh(fgPh); if (!/^996\d{9}$/.test(p)) { s.toast('Введите номер полностью'); return; } setFg(null); later(() => setSms({ kind: 'fg', ph: p })); }} />
          <Btn kind="ghost" title="Отмена" onPress={() => setFg(null)} />
        </>}
        {fg === 'newpw' && <>
          <T h size={24}>Новый пароль</T>
          <T mute>Номер {fmtPh(normPh(fgPh))} подтверждён. Придумайте новый пароль и введите его два раза.</T>
          <PwField value={np} onChangeText={setNp} autoComplete="new-password" />
          <PwField label="Повторите пароль" value={np2} onChangeText={setNp2} autoComplete="new-password" />
          <PwMatch a={np} b={np2} />
          <Btn title="Сохранить пароль" loading={busy} onPress={() => {
            if (!s.pwCheck(np, np2)) return;
            run(async () => {
              try { await s.resetSms(normPh(fgPh), fgProof, np); setFg(null); }
              catch (e: any) { s.toast(authMsg(e)); if (/code_expired|too_many_tries|not_verified/.test(e && e.code)) setFg(null); }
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

// Подключить бота: сообщения о заказах приходят, даже когда приложение закрыто
function TgCard({ owner }: { owner?: boolean }) {
  const t = useTheme();
  const s = useShop();
  const [x, setX] = useState<{ on: boolean; link?: string } | null>(null);
  const wait = useRef(0), was = useRef<boolean | null>(null);
  const load = async (op: 'link' | 'off' = 'link') => {
    const j = await s.tgNotify(op);
    if (!j) return;
    if (j.on && was.current === false) { wait.current = 0; s.toast('Уведомления придут в Telegram'); }
    was.current = j.on; setX(j);
  };
  const run = useRef(load); run.current = load;
  useEffect(() => {
    if (!s.smsOn) return;
    run.current();
    let at = Date.now();
    // ссылка живёт 15 минут, поэтому обновляем; после перехода в бота ждём подключения
    const i = setInterval(() => {
      const now = Date.now();
      if (AppState.currentState === 'active' && (now - at > 240e3 || (now < wait.current && now - at > 2500))) { at = now; run.current(); }
    }, 1000);
    const sub = AppState.addEventListener('change', st => { if (st === 'active') { at = Date.now(); run.current(); } });
    return () => { clearInterval(i); sub.remove(); };
  }, [s.smsOn]);
  if (!x || (!x.on && !x.link)) return null;
  return (
    <View style={{ backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 14, padding: 16, marginTop: 14, gap: 9 }}>
      <T b>{x.on ? 'Telegram подключён' : owner ? 'Новые заказы в Telegram' : 'Статус заказа в Telegram'}</T>
      <T mute size={13}>{!x.on ? 'Сообщения приходят, даже когда приложение закрыто. Откроется бот UiGo: нажмите «Старт».'
        : owner ? 'Каждый новый заказ придёт сообщением от бота UiGo.' : 'Статус каждого заказа придёт сообщением от бота UiGo.'}</T>
      {x.on ? <Btn kind="ghost" title="Выключить" onPress={async () => { if (!await s.tgNotify('off')) { s.toast('Отключить Telegram не удалось. Повторите попытку'); return; } was.current = null; s.toast('Уведомления в Telegram выключены'); await load(); }} />
        : <Btn icon="tg" title="Получать в Telegram" onPress={() => { wait.current = Date.now() + 180e3; Linking.openURL(x.link!).catch(() => s.toast('Не получилось открыть Telegram')); }} />}
    </View>
  );
}

export function NotifCard({ owner }: { owner?: boolean }) {
  return <><TgCard owner={owner} /><PhoneNotifCard owner={owner} /></>;
}
function PhoneNotifCard({ owner }: { owner?: boolean }) {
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
    <View style={{ backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 14, padding: 16, marginVertical: 14, gap: 9 }}>
      <T b>{owner ? 'Уведомления о новых заказах' : 'Уведомления о заказе'}</T>
      <T mute size={13}>{text}</T>
      {p === 'default' && <Btn title="Включить уведомления" icon="bell" onPress={() => askPermission().then(setP)} />}
    </View>
  );
}

const ST_BG: Record<string, [string, string]> = { new: [ACC, INK], work: [INK, '#fff'], ship: [INK, '#fff'], done: ['#DDF0E1', '#0F5E2C'] };
export function OrderCard({ o, children, admin, warn, onRate }: { o: Order; children?: React.ReactNode; admin?: boolean; warn?: React.ReactNode; onRate?: (pid: string) => void }) {
  const nav = useNavigation<any>();
  const s = useShop();
  const t = useTheme();
  const [bg, fg] = ST_BG[o.status] || [t.tile, t.ink];
  const date = new Date(o.date).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const ph = normPh(o.contact || o.phone), act = !['done', 'cancel'].includes(o.status);
  const inf = ([['pin', o.addr], ['truck', o.shipName], ['wallet', o.payName], ['edit', o.comment]] as [string, string | undefined][]).filter(x => x[1]);
  const round = { backgroundColor: '#fff', borderRadius: 22 };
  return (
    <View style={[card(t), { padding: 16, marginBottom: 14, gap: 14 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1 }}><T b size={18}>Заказ №{o.num}</T><T mute size={14}>{date}</T></View>
        <View style={{ backgroundColor: bg, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 4 }}><T b size={14} color={fg}>{STAT[o.status]}</T></View>
      </View>
      {!admin && act && <Steps status={o.status} />}
      {admin && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.tile, borderRadius: 14, paddingVertical: 10, paddingLeft: 14, paddingRight: 8 }}>
        <View style={{ flex: 1 }}><T b>{o.name}</T><T mute size={14}>{fmtPh(ph)}{(o as any).phoneOk === true ? ', номер подтверждён' : ''}</T></View>
        {act && ph.length >= 10 && <>
          <View style={round}><IconBtn n="phone" label="Позвонить" onPress={() => Linking.openURL('tel:+' + ph)} /></View>
          <View style={round}><IconBtn n="wa" color={WA_GREEN} label="Написать в WhatsApp" onPress={() => Linking.openURL('https://wa.me/' + ph)} /></View>
        </>}
      </View>}
      {warn}
      <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line }}>
        {(o.items || []).map((i, n) => {
          const p = s.P(i.pid), rate = !!onRate && o.status === 'done' && !!p, rv = rate ? s.myRev(i.pid) : null, open = () => nav.navigate('Product', { id: i.pid });
          return (
            <View key={n} style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: n ? 1 : 0, borderColor: t.line }}>
              {p ? <Pressable onPress={open} accessibilityLabel={i.name} style={{ width: 56 }}><ProductImage p={p} color={i.colors?.[0]?.n} radius={14} /></Pressable> : <View style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: t.tile }} />}
              <View style={{ flex: 1 }}>
                <T onPress={p ? open : undefined} style={{ lineHeight: 20 }}>{(admin && p?.name) || i.name}</T>
                <T mute size={14}>{i.qty} шт × {s.money(i.unit)}{i.opt ? ', опт' : ''}</T>
                {!!colTx(i) && <T mute size={14}>{colTx(i)}</T>}
                {rate && <View style={{ flexDirection: 'row', marginTop: 8 }}><SmallBtn hl={!rv} title={rv ? 'Ваша оценка ' + rv.stars : 'Оценить'} onPress={() => onRate!(i.pid)} /></View>}
              </View>
              <T b>{s.money(i.qty * i.unit)}</T>
            </View>
          );
        })}
      </View>
      {inf.length > 0 && <View style={{ gap: 8 }}>{inf.map(([k, x]) => <View key={k} style={{ flexDirection: 'row', gap: 10 }}><Icon n={k} size={20} color={t.mute} /><T style={{ flex: 1, lineHeight: 20 }}>{x}</T></View>)}</View>}
      {!!o.promo && <T mute size={14}>Промокод {o.promo}: −{s.money(o.disc || 0)}</T>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}><View><T>Итого</T>{!!o.ship && <T mute size={14}>с доставкой {s.money(o.ship)}</T>}</View><T b size={22}>{s.money(o.total)}</T></View>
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
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {STEPS.map(([k, n], i) => (
        <View key={k} style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 5, borderRadius: 3, backgroundColor: i <= at ? ACC : t.line }} />
          <T m size={width < 350 ? 10.5 : 12} color={i <= at ? t.ink : t.mute} numberOfLines={1} adjustsFontSizeToFit>{n}</T>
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
      <Btn title="Войти" style={{ alignSelf: 'stretch' }} onPress={() => navigation.popTo('Tabs', { screen: 'Me' })} />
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
      {a.length ? a.map(o => <OrderCard key={o.id} o={o} onRate={setRate}>
        {f === 'active'
          ? !!s.waNum() && <Btn kind="ghost" icon="wa" title="Вопрос по заказу" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по заказу №' + o.num))} />
          : <Btn kind="ghost" icon="redo" title="Повторить заказ" onPress={() => { if (s.repeatOrder(o)) navigation.popTo('Tabs', { screen: 'Cart' }); }} />}
      </OrderCard>) : <Empty icon="orders" title="Заказов нет" text={f === 'active' ? 'Оформите заказ, и он появится здесь.' : 'Здесь будут доставленные и отменённые заказы.'} />}
      <ReviewSheet pid={rate} onClose={() => setRate(null)} />
    </Screen>
  );
}

function MenuRow({ icon, title, note, num, onPress, chev = true, last }: { icon: string; title: string; note?: string; num?: number; last?: boolean; onPress: () => void; chev?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, borderBottomWidth: chev && !last ? 1 : 0, borderColor: t.line }}>
      <View style={{ width: 40, height: 40, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}><Grad c={SUN} angle="v" /><View><Icon n={icon} color={icon === 'logout' ? RED : undefined} /></View></View><T m size={16} color={icon === 'logout' ? RED : undefined} style={{ flex: 1 }}>{title}</T>{!!note && <View style={{ backgroundColor: ACC, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 2 }}><T b size={14}>{note}</T></View>}{!!num && <T mute>{num}</T>}{chev && <Icon n="chev" color={t.mute} />}
    </Pressable>
  );
}

export function Profile({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const [del, setDel] = useState(false);
  if (!s.session) return <Login />;
  const my = s.orders.filter(o => !['done', 'cancel'].includes(o.status)).sort((a, b) => b.date - a.date), nAct = my.length, ao = s.owner ? undefined : my[0];
  const av = (c: React.ReactNode) => <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}>{c}</View>;
  if (s.owner) return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14, padding: 16, borderRadius: 24, overflow: 'hidden' }}><Grad c={SUN} angle="v" />{av(<Icon n="chart" size={28} color="#fff" />)}<View><T h size={23}>Владелец</T><T mute size={14}>{s.settings.name}</T></View></View>
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="chart" title="Панель владельца" onPress={() => navigation.navigate('Adm')} />
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
    </Screen>
  );
  return (
    <Screen>
      <Bar noBack title="Профиль" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14, padding: 16, borderRadius: 24, overflow: 'hidden' }}><Grad c={SUN} angle="v" />
        {av(<T h size={25} color="#fff">{(s.profile.name || '?')[0]}</T>)}
        <View style={{ flex: 1 }}><T h size={23}>{s.profile.name}</T><T mute size={16}>{fmtPh(s.session.phone)}</T></View>
      </View>
      {ao && <Pressable onPress={() => navigation.navigate('MyOrders')} accessibilityRole="button" style={[card(t), { padding: 16, marginBottom: 12, gap: 12 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T b size={16}>Заказ №{ao.num}</T><T size={16}>{s.money(ao.total)}</T></View>
        <Steps status={ao.status} />
      </Pressable>}
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4 }]}>
        <MenuRow icon="orders" title="Мои заказы" note={nAct ? `${nAct} ${plural(nAct, 'активный', 'активных', 'активных')}` : undefined} onPress={() => navigation.navigate('MyOrders')} />
        <MenuRow icon="redo" title="История покупок" onPress={() => navigation.navigate('History')} />
        <MenuRow icon="heart" title="Избранное" num={s.favs.filter(s.P).length} onPress={() => navigation.navigate('Favs')} />
        <MenuRow icon="pin" title="Мои адреса" num={s.addrs.length} last onPress={() => navigation.navigate('Addr')} />
      </View>
      {!!s.waNum() && <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4, marginTop: 12 }]}><MenuRow last icon="wa" title="Поддержка в WhatsApp" onPress={() => Linking.openURL(s.waUrl('Здравствуйте! Вопрос по магазину ' + (s.settings.name || 'UiGo')))} /></View>}
      <View style={[card(t), { paddingHorizontal: 16, paddingVertical: 4, marginTop: 12 }]}>
        <MenuRow icon="logout" title="Выйти" chev={false} onPress={s.logout} />
      </View>
      <NotifCard />
      <PrivacyLink />
      <Pressable accessibilityRole="button" onPress={() => setDel(true)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><T size={14} color={RED} style={{ textDecorationLine: 'underline' }}>Удалить аккаунт</T></Pressable>
      <DeleteSheet visible={del} active={nAct} onClose={() => setDel(false)} />
    </Screen>
  );
}
