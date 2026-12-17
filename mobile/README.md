# UiGo — мобильное приложение (React Native, Expo)

Мобильная версия магазина UiGo. Работает с той же базой Firebase, что и сайт (проект `uigo-b6535`):
товары, заказы, покупатели и настройки общие. Заказ, оформленный в приложении, сразу виден в панели владельца на сайте, и наоборот.

## Что есть

- Заставка UiGo с лампой (лампа опускается и качается, свет мигает, буквы проявляются)
- Главная: акции (баннеры), категории, новинки, популярное
- Поиск с историей и «Часто ищут», фильтры: категории, цена, сортировка, акции, новинки, в наличии
- Карточка товара, оптовая цена от 10 шт (порог меняет владелец), избранное
- Корзина и оформление по шагам: адрес, доставка, промокод, оплата
- Вход покупателя по телефону и паролю, регистрация, «Забыли пароль?», email для восстановления, вход через Google
- Скрытый вход владельца: неприметная ссылка «Вход для владельца» под «Забыли пароль?», флажок «Первый вход»
- Панель владельца: сводка, товары и остатки (добавить, изменить, фото с телефона, удалить), заказы со сменой статуса, настройки, промокоды
- Уведомления: покупателю — смена статуса заказа; владельцу — новый заказ и напоминание раз в час, пока есть незавершённые заказы

## Как запустить на телефоне через Expo Go

1. Установите на телефон приложение **Expo Go** (App Store или Google Play).
2. Установите на компьютер **Node.js** (версия LTS) с сайта nodejs.org.
3. Скачайте код и запустите:
   ```bash
   git clone https://github.com/emirlannnn/uyut-dom-shop.git
   cd uyut-dom-shop/mobile
   npm install
   npx expo start
   ```
4. В терминале появится QR-код.
   - **Android:** откройте Expo Go и нажмите «Scan QR code».
   - **iPhone:** наведите обычную камеру на QR-код и нажмите на ссылку.
5. Телефон и компьютер должны быть в одной сети Wi‑Fi. Если не открывается, запустите `npx expo start --tunnel`.

Код в Expo Go обновляется сразу после сохранения файла на компьютере.

## Своя сборка (APK для Android) и вход через Gmail

В Expo Go вход через Google не работает: Google не пускает чужое приложение Expo Go.
Он работает в собственной сборке приложения UiGo. Её собирает бесплатный облачный сервис EAS от Expo,
компьютер с Android Studio не нужен.

**1. Аккаунт Expo.** Зарегистрируйтесь на expo.dev (бесплатно). Затем в папке `mobile`:
```bash
npx eas-cli login
npx eas-cli init          # привяжет проект к вашему аккаунту
```

**2. Первая сборка (ключ подписи).**
```bash
npx eas-cli build --profile preview --platform android
```
На вопрос «Generate a new Android Keystore?» ответьте Yes. Через 10–20 минут придёт ссылка на APK.
Потом посмотрите отпечаток ключа: `npx eas-cli credentials` → Android → preview → строка **SHA1 Fingerprint**.

**3. Firebase: приложение Android.** Firebase Console → проект uigo-b6535 → ⚙ Project settings →
Your apps → Add app → Android. Package name: `kg.uigo.shop`, SHA-1: из шага 2. Нажмите Register app
(файл google-services.json скачивать не обязательно). Firebase сам создаст ключ OAuth для Android.

**4. Web client ID.** Firebase Console → Authentication → Sign-in method → Google → Web SDK configuration →
**Web client ID** (вида `123...-abc.apps.googleusercontent.com`). Впишите его в `GOOGLE.webClientId` в `src/config.ts`.

**5. Новая сборка с кнопкой Google.**
```bash
npx eas-cli build --profile preview --platform android
```
Откройте ссылку на телефоне, скачайте APK и установите (Android попросит разрешить установку из этого источника).

Для iPhone нужна платная учётная запись Apple Developer (99 $ в год). Тогда в Google Cloud Console создаётся
OAuth client ID типа iOS для `kg.uigo.shop`, он вписывается в `GOOGLE.iosClientId`, а в `app.json` у плагина
`@react-native-google-signin/google-signin` указывается `iosUrlScheme` (перевёрнутый iOS client ID).

Профиль `development` (`npx eas-cli build --profile development --platform android`) собирает версию для разработки:
она открывает код с компьютера по `npx expo start`, как Expo Go, но с входом через Google.

## Уведомления

Уведомления в приложении локальные: телефон показывает их сам.
Новый заказ и смена статуса приходят, пока приложение открыто или недавно свёрнуто.
Напоминание владельцу раз в час телефон показывает по расписанию и при закрытом приложении.
Чтобы уведомление о новом заказе приходило при полностью закрытом приложении, нужны push через Firebase Cloud Functions (тариф Blaze) и отдельная сборка приложения.

## Проверка на тестовой базе

Чтобы не трогать настоящие данные, можно запустить эмуляторы Firebase (`firebase emulators:start --only auth,firestore`)
и приложение так: `EXPO_PUBLIC_FIREBASE_EMULATOR=127.0.0.1 npx expo start`.

## Публикация в App Store и Google Play

Нужны аккаунты разработчика Apple (99 $ в год) и Google Play (25 $ один раз).
Сборка и отправка: `npx eas-cli build` и `npx eas-cli submit`.
