// Шторка «Код из SMS». Код присылает наш сервис (sms-worker: Cloudflare + SMSPRO Nikita), он же его проверяет.
import React, { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { useShop } from '../store';
import { authMsg, fmtPh } from '../util';
import { Btn, Field, Sheet, T } from './ui';

export function SmsSheet({ phone, purpose, onCode, onError, onCancel }: {
  phone: string | null;                 // номер 996XXXXXXXXX; null — шторка закрыта
  purpose: 'reg' | 'reset';
  onCode: (code: string) => Promise<any>; // код уже проверен сервисом
  onError?: (e: any) => boolean;          // true — ошибку обработали сами
  onCancel: () => void;
}) {
  const s = useShop();
  const [sent, setSent] = useState(false), [code, setCode] = useState(''), [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState(0), [now, setNow] = useState(Date.now());
  const fail = (e: any) => { if (!(onError && onError(e))) s.toast(authMsg(e)); };
  const send = async () => {
    if (!phone) return;
    setBusy(true);
    try { await s.smsSend(phone, purpose); setSent(true); setSentAt(Date.now()); setNow(Date.now()); }
    catch (e) { if (!sent) onCancel(); fail(e); }
    finally { setBusy(false); }
  };
  useEffect(() => { setSent(false); setCode(''); if (phone) send(); }, [phone]);
  useEffect(() => { if (!sent) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [sent]);
  const left = Math.max(0, 60 - Math.floor((now - sentAt) / 1000));
  const confirm = async () => {
    const c = code.replace(/\D/g, '');
    if (c.length < 6) { s.toast('Введите 6 цифр из SMS'); return; }
    setBusy(true);
    try { await s.smsCheck(phone!, c); await onCode(c); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={!!phone && sent} onClose={() => !busy && onCancel()} lock={busy}>
      <T h size={24}>Код из SMS</T>
      <T mute>Мы отправили SMS с кодом на {fmtPh(phone || '')}.</T>
      <Field label="Код" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} placeholder="••••••" />
      <Btn title="Подтвердить" loading={busy} onPress={confirm} />
      <Pressable disabled={left > 0 || busy} onPress={send} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, opacity: left > 0 ? 0.5 : 1 }}>
        <T size={14} style={{ textDecorationLine: left > 0 ? 'none' : 'underline' }}>{left > 0 ? `Отправить снова через ${left} с` : 'Отправить код ещё раз'}</T>
      </Pressable>
      <Btn kind="ghost" title="Отмена" onPress={onCancel} />
    </Sheet>
  );
}
