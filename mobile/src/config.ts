// Тот же проект Firebase, что и у веб-версии (uigo-b6535).
// Ключи публичные: доступ к данным ограничивают правила Firestore.
export const FIREBASE = {
  apiKey: 'AIzaSyBVwI4wiCmFSGw2dWy__wkESeuwMA33Ypk',
  authDomain: 'uigo-b6535.firebaseapp.com',
  projectId: 'uigo-b6535',
  storageBucket: 'uigo-b6535.firebasestorage.app',
  messagingSenderId: '596422896330',
  appId: '1:596422896330:web:6aa6e03fb7aa000b2aa233',
};

// SHA-256 от служебного email владельца (p996...@phone.uyut.app). Сам номер в коде не хранится.
export const OWNER_HASH = 'c4ed8fb95cb9da4f28b89aac096e515eeec89115d6c30bb12cef1428484045c7';

// Вход через Google (Gmail). Пустой webClientId — кнопка Google скрыта.
// webClientId: Firebase Console → Authentication → Sign-in method → Google → Web SDK configuration → Web client ID.
// iosClientId: нужен только для сборки под iPhone. Подробности — в mobile/README.md.
export const GOOGLE = {
  webClientId: '',
  iosClientId: '',
};
