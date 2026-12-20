// Уведомления на телефоне (локальные): новый заказ — владельцу, смена статуса — покупателю,
// ежечасное напоминание владельцу, пока есть незавершённые заказы.
import { Platform, Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';

const native = Platform.OS !== 'web';
const REMIND = 'uigo-remind';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true,
    }),
  });
}

let channelReady = false;
async function channel() {
  if (channelReady || Platform.OS !== 'android') return;
  channelReady = true;
  await Notifications.setNotificationChannelAsync('orders', {
    name: 'Заказы', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 200, 100, 200], lightColor: '#E53E2F',
  });
}

export type Perm = 'granted' | 'denied' | 'default' | 'none';
export async function permission(): Promise<Perm> {
  if (!native) return 'none';
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'default' : 'denied';
  } catch { return 'none'; }
}
export async function askPermission(): Promise<Perm> {
  if (!native) return 'none';
  await channel();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'default' : 'denied';
}

export function buzz() {
  if (native) Vibration.vibrate([0, 200, 100, 200]);
}

export async function notify(title: string, body: string) {
  if (!native) return;
  try {
    if ((await permission()) !== 'granted') return;
    await channel();
    await Notifications.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: Platform.OS === 'android' ? { channelId: 'orders' } : null });
  } catch (e) { console.warn('notify', e); }
}

export async function setBadge(n: number) {
  if (!native) return;
  try { await Notifications.setBadgeCountAsync(n); } catch {}
}

// Напоминание раз в час. Работает и когда приложение закрыто: телефон сам покажет его по расписанию.
export async function scheduleRemind(active: number, fresh: number) {
  if (!native) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(REMIND).catch(() => {});
    if (!active || (await permission()) !== 'granted') return;
    await channel();
    await Notifications.scheduleNotificationAsync({
      identifier: REMIND,
      content: {
        title: 'Напоминание: незавершённых заказов ' + active,
        body: (fresh ? 'Новых: ' + fresh + '. ' : '') + 'Откройте панель, чтобы обработать их.',
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3600, repeats: true, ...(Platform.OS === 'android' ? { channelId: 'orders' } : {}) },
    });
  } catch (e) { console.warn('remind', e); }
}
export async function cancelRemind() {
  if (!native) return;
  await Notifications.cancelScheduledNotificationAsync(REMIND).catch(() => {});
}
