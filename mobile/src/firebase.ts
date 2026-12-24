import { Platform } from 'react-native';
import { initializeApp } from 'firebase/app';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import { initializeAuth, getAuth, browserLocalPersistence, connectAuthEmulator, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FIREBASE } from './config';

export const app = initializeApp(FIREBASE);

function makeAuth(): Auth {
  if (Platform.OS === 'web') return initializeAuth(app, { persistence: browserLocalPersistence });
  try {
    // В сборке для React Native эта функция есть в firebase/auth, но её нет в общих типах
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getReactNativePersistence } = require('firebase/auth');
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    return getAuth(app);
  }
}
export const auth = makeAuth();
// В React Native потоковое соединение Firestore (WebChannel) часто не работает, и данные не приходят.
// Поэтому на телефоне — всегда long polling.
export const db = initializeFirestore(app, Platform.OS === 'web' ? { experimentalAutoDetectLongPolling: true } : { experimentalForceLongPolling: true });

// Для проверки на тестовой базе: EXPO_PUBLIC_FIREBASE_EMULATOR=127.0.0.1 npx expo start
export const storage = getStorage(app);
export const functions = getFunctions(app);
const EMU = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR;
if (EMU) {
  connectAuthEmulator(auth, `http://${EMU}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMU, 8080);
  connectStorageEmulator(storage, EMU, 9199);
  connectFunctionsEmulator(functions, EMU, 5001);
}
