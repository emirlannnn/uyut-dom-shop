// Вход через Google (Gmail) нативным окном Google. Работает в собственной сборке приложения
// (APK или dev build через EAS). В Expo Go этого модуля нет, поэтому там кнопка скрыта.
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { GOOGLE } from './config';

let mod: any = null;
function lib() {
  if (mod !== null) return mod;
  mod = false;
  if (Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@react-native-google-signin/google-signin');
    m.GoogleSignin.configure({ webClientId: GOOGLE.webClientId, iosClientId: GOOGLE.iosClientId || undefined });
    mod = m;
  } catch (e) { console.warn('google-signin недоступен', e); }
  return mod;
}

export const googleAvailable = () => !!GOOGLE.webClientId && (Platform.OS !== 'ios' || !!GOOGLE.iosClientId) && !!lib();

// Возвращает idToken для Firebase или null, если покупатель закрыл окно
export async function googleIdToken(): Promise<string | null> {
  const m = lib();
  if (!m) throw new Error('Вход через Google работает только в установленном приложении UiGo, не в Expo Go');
  const { GoogleSignin, isSuccessResponse } = m;
  if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try { await GoogleSignin.signOut(); } catch {}
  const r = await GoogleSignin.signIn();
  if (!isSuccessResponse(r)) return null;
  return r.data.idToken || null;
}

export async function googleSignOut() {
  const m = lib();
  if (m) try { await m.GoogleSignin.signOut(); } catch {}
}
