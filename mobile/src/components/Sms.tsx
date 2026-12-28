// Шторка «Подтвердите номер». Всё делает наш сервис (sms-worker на Cloudflare Workers):
// бесплатно через Telegram-бота или WhatsApp (покупатель сам отправляет нам код) и, если включено, кодом из SMS.
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable } from 'react-native';
import { type Proof, useShop } from '../store';
import { authMsg, fmtPh } from '../util';
import { Btn, Field, Sheet, T } from './ui';

type Sess = { sid: string; tg: string; wa: string; code: string; sms: boolean };

export function SmsSheet({ phone, purpose, onProof, onError, onCancel }: {
  phone: string | null;                   // номер 996XXXXXXXXX; null — шторка закрыта
  purpose: 'reg' | 'reset';
  onProof: (p: Proof) => Promise<any>;    // номер уже подтверждён сервисом
  onError?: (e: any) => boolean;          // true — ошибку обработали сами
  onCancel: () => void;
}) {
  const s = useShop();
  // mode: null — готовим; 'pick' — выбор мессенджера; 'sms' — ввод кода из SMS
  const [mode, setMode] = useState<null | 'pick' | 'sms'>(null);
  const [sess, setSess] = useState<Sess | null>(null), [other, setOther] = useState(false);
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState(0), [now, setNow] = useState(Date.now());
  const done = useRef(false), live = useRef<string | null>(null);
  const fail = (e: any) => { if (!(onError && onError(e))) s.toast(authMsg(e)); };
  const finish = async (p: Proof) => {
    if (done.current) return;
    done.current = true; setBusy(true);
    try { await onProof(p); } catch (e) { done.current = false; fail(e); } finally { setBusy(false); }
  };
  const sendSms = async (first: boolean) => {
    if (!phone) return;
    setBusy(true);
    try { await s.smsSend(phone, purpose); setMode('sms'); setSentAt(Date.now()); setNow(Date.now()); }
    catch (e) { if (first) onCancel(); fail(e); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    setMode(null); setSess(null); setOther(false); setCode(''); done.current = false; live.current = phone;
    if (!phone) return;
    (async () => {
      try {
        const cf = await s.vConfig();
        if (!cf.tg && !cf.wa) { await sendSms(true); return; }
        const x = await s.vStart(phone, purpose);
        if (live.current !== phone) return;
        setSess({ ...x, sms: cf.sms }); setMode('pick');
      } catch (e) { onCancel(); fail(e); }
    })();
  }, [phone]);
  // ждём подтверждения: раз в 2,5 с и сразу, когда покупатель вернулся из Telegram или WhatsApp
  useEffect(() => {
    if (mode !== 'pick' || !sess || !phone) return;
    let stop = false;
    const tick = async () => {
      if (stop || done.current) return;
      try {
        const j = await s.vStatus(phone, sess.sid);
        if (stop) return;
        if (j.verified) { stop = true; finish({ sid: sess.sid }); return; }
        setOther(j.error === 'other_number');
      } catch (e: any) { if (!stop && /code_expired/.test(e && e.code)) { stop = true; onCancel(); fail(e); } }
    };
    const i = setInterval(tick, 2500);
    const sub = AppState.addEventListener('change', st => { if (st === 'active') tick(); });
    return () => { stop = true; clearInterval(i); sub.remove(); };
  }, [mode, sess, phone]);
  useEffect(() => { if (mode !== 'sms') return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [mode]);
  const left = Math.max(0, 60 - Math.floor((now - sentAt) / 1000));
  const confirm = async () => {
    const c = code.replace(/\D/g, '');
    if (c.length < 6) { s.toast('Введите 6 цифр из SMS'); return; }
    setBusy(true);
    try { await s.smsCheck(phone!, c); } catch (e) { setBusy(false); fail(e); return; }
    setBusy(false); finish({ code: c });
  };
  const open = (u: string) => Linking.openURL(u).catch(() => s.toast('Не получилось открыть приложение'));
  return (
    <Sheet visible={!!phone && !!mode} onClose={() => !busy && onCancel()} lock={busy}>
      {mode === 'pick' && sess && <>
        <T h size={24}>Подтвердите номер</T>
        <T mute>Так мы убедимся, что {fmtPh(phone || '')} — ваш номер. Это бесплатно и займёт полминуты.</T>
        {!!sess.tg && <>
          <Btn icon="tg" title="Подтвердить в Telegram" onPress={() => open(sess.tg)} />
          <T mute size={14} style={{ marginTop: -6 }}>Откроется бот UiGo: нажмите «Старт», затем «Отправить мой номер».</T>
        </>}
        {!!sess.wa && <>
          <Btn icon="wa" kind={sess.tg ? 'ghost' : 'main'} title="Подтвердить в WhatsApp" onPress={() => open(sess.wa)} />
          <T mute size={14} style={{ marginTop: -6 }}>Откроется WhatsApp с готовым сообщением «UiGo {sess.code}». Просто отправьте его.</T>
        </>}
        <T size={14} mute={!other}>{other ? `В мессенджере другой номер. Подтвердите с номера ${fmtPh(phone || '')} или выберите другой способ.` : 'Потом вернитесь сюда — вход продолжится сам.'}</T>
        {sess.sms && <Pressable disabled={busy} onPress={() => sendSms(false)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}>
          <T size={14} style={{ textDecorationLine: 'underline' }}>Получить код по SMS</T>
        </Pressable>}
        <Btn kind="ghost" title="Отмена" onPress={onCancel} />
      </>}
      {mode === 'sms' && <>
        <T h size={24}>Код из SMS</T>
        <T mute>Мы отправили SMS с кодом на {fmtPh(phone || '')}.</T>
        <Field label="Код" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} placeholder="••••••" />
        <Btn title="Подтвердить" loading={busy} onPress={confirm} />
        <Pressable disabled={left > 0 || busy} onPress={() => sendSms(false)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, opacity: left > 0 ? 0.5 : 1 }}>
          <T size={14} style={{ textDecorationLine: left > 0 ? 'none' : 'underline' }}>{left > 0 ? `Отправить снова через ${left} с` : 'Отправить код ещё раз'}</T>
        </Pressable>
        <Btn kind="ghost" title="Отмена" onPress={onCancel} />
      </>}
    </Sheet>
  );
}
