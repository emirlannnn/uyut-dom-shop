// Подтверждение номера кодом из SMS.
// Firebase перед отправкой SMS требует проверку «я не робот» (reCAPTCHA), а в React Native её нет.
// Поэтому проверку проходит страница sms.html нашего сайта во встроенном окне (WebView):
// она отправляет SMS и возвращает verificationId, а код из SMS проверяется уже в приложении.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SITE } from '../data';
import { useShop } from '../store';
import { authMsg, fmtPh } from '../util';
import { useTheme } from '../theme';
import { Btn, Field, Sheet, T } from './ui';

export function SmsSheet({ phone, title, onCode, onCancel }: {
  phone: string | null;                 // номер 996XXXXXXXXX; null — шторка закрыта
  title?: string;
  onCode: (vid: string, code: string) => Promise<any>;
  onCancel: () => void;
}) {
  const s = useShop();
  const t = useTheme();
  const [vid, setVid] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0), [sentAt, setSentAt] = useState(0), [now, setNow] = useState(Date.now());
  useEffect(() => { if (phone) { setVid(''); setCode(''); setRound(r => r + 1); } }, [phone]);
  useEffect(() => { if (!vid) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [vid]);
  const left = Math.max(0, 60 - Math.floor((now - sentAt) / 1000));
  const resend = () => { setVid(''); setCode(''); setRound(r => r + 1); };
  const onMsg = (raw: string) => {
    let m: any = {}; try { m = JSON.parse(raw); } catch { return; }
    if (m.vid) { setVid(m.vid); setSentAt(Date.now()); setNow(Date.now()); }
    else if (m.err) { s.toast(authMsg({ code: m.err })); }
  };
  const confirm = async () => {
    const c = code.replace(/\D/g, '');
    if (c.length < 6) { s.toast('Введите 6 цифр из SMS'); return; }
    setBusy(true);
    try { await onCode(vid, c); } catch (e: any) { s.toast(authMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={!!phone} onClose={() => !busy && onCancel()} lock={busy}>
      <T xb size={24}>{title || 'Код из SMS'}</T>
      {!vid ? <>
        <T mute>Отметьте «Я не робот», и мы отправим SMS с кодом на {fmtPh(phone || '')}.</T>
        <View style={{ height: 480, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff' }}>
          {!!phone && <WebView key={round} source={{ uri: `${SITE}sms.html?ph=${encodeURIComponent('+' + phone)}&r=${round}` }}
            onMessage={e => onMsg(e.nativeEvent.data)} javaScriptEnabled domStorageEnabled
            startInLoadingState renderLoading={() => <ActivityIndicator style={{ marginTop: 40 }} color={t.btn} />} />}
        </View>
        <Pressable onPress={resend} style={{ alignSelf: 'center', padding: 6 }}><T size={14} style={{ textDecorationLine: 'underline' }}>Не загрузилось? Попробовать ещё раз</T></Pressable>
      </> : <>
        <T mute>Мы отправили SMS с кодом на {fmtPh(phone || '')}.</T>
        <Field label="Код" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} placeholder="••••••" />
        <Btn title="Подтвердить" loading={busy} onPress={confirm} />
        <Pressable disabled={left > 0} onPress={resend} style={{ alignSelf: 'center', padding: 6, opacity: left > 0 ? 0.5 : 1 }}>
          <T size={14} style={{ textDecorationLine: left > 0 ? 'none' : 'underline' }}>{left > 0 ? `Отправить снова через ${left} с` : 'Отправить код ещё раз'}</T>
        </Pressable>
      </>}
      <Btn kind="ghost" title="Отмена" onPress={onCancel} />
    </Sheet>
  );
}
