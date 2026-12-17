import { Platform } from 'react-native';
import { initializeApp } from 'firebase/app';
import { initializeAuth, getAuth, browserLocalPersistence, connectAuthEmulator, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';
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
export const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });

// Для проверки на тестовой базе: EXPO_PUBLIC_FIREBASE_EMULATOR=127.0.0.1 npx expo start
const EMU = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR;
if (EMU) {
  connectAuthEmulator(auth, `http://${EMU}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMU, 8080);
}
