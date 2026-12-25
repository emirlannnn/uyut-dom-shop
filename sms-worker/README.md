# Сервис SMS-кодов UiGo

Маленький сервер на **Cloudflare Workers** (бесплатно: 100 000 запросов в день). Он нужен, потому что
пароль SMSPRO Nikita и ключ Firebase нельзя хранить на сайте или в приложении: их увидит любой.

Что делает:
- присылает 6-значный код через **SMSPRO Nikita** (или Telegram Gateway);
- проверяет код (10 минут, 5 попыток, повторно через 60 секунд, до 5 кодов на номер в сутки, до 10 в час с одного адреса, до `DAILY_LIMIT` в сутки на весь магазин);
- после верного кода сам создаёт аккаунт покупателя или меняет ему пароль в Firebase Authentication (ключом сервисного аккаунта). Тариф Blaze не нужен.

Секреты вводятся только командой `wrangler secret put` или в панели Cloudflare (Settings → Variables and Secrets → Encrypt). Не пишите их в файлы репозитория и не присылайте в чат: репозиторий публичный.

## Развернуть (один раз, ~15 минут)

Понадобятся: аккаунт smspro.nikita.kg с согласованным именем отправителя и деньгами на счёте, бесплатный аккаунт cloudflare.com, компьютер с Node.js (или Google Cloud Shell).

1. **Ключ Firebase.** Firebase Console → ⚙ Project settings → Service accounts → **Generate new private key**. Скачается JSON-файл. Никому его не отправляйте.
2. В папке `sms-worker`:
   ```bash
   npx wrangler login
   npx wrangler kv namespace create CODES
   ```
   Вторая команда выдаст `id` — вставьте его в `wrangler.toml` вместо `ВСТАВЬТЕ_ID_…`.
3. В `wrangler.toml` впишите `NIKITA_LOGIN` (логин SMSPRO) и `NIKITA_SENDER` (согласованное имя отправителя).
4. Секреты (каждая команда спросит значение):
   ```bash
   npx wrangler secret put NIKITA_PWD      # пароль SMSPRO
   npx wrangler secret put CODE_SECRET     # любая длинная случайная строка
   npx wrangler secret put FIREBASE_SA < путь/к/скачанному-ключу.json
   ```
5. `npx wrangler deploy` — в конце будет адрес вида `https://uigo-sms.<имя>.workers.dev`.
6. На сайте: войти владельцем → Панель → Настройки → **Адрес сервиса SMS-кодов** → вставить адрес → Сохранить. Сайт и приложение сразу начнут присылать коды при регистрации и в «Забыли пароль?».
7. Проверьте: зарегистрируйтесь с новым номером, затем «Забыли пароль?».
8. Чтобы чужой номер нельзя было зарегистрировать в обход SMS: Firebase → Authentication → Settings → User actions → снять **Enable create (sign-up)**. Сервис создаёт аккаунты сам, ему эта галочка не нужна. Если потом очистите адрес сервиса в Настройках (регистрация без SMS), галочку нужно вернуть.

Если SMSPRO отвечает «Неверный IP-адрес» (статус 3) — попросите поддержку Nikita снять привязку к IP: у Cloudflare адреса меняются.

## Ответы сервиса

`POST /send {phone, purpose:'reg'|'reset'}`, `POST /check {phone, code}`, `POST /register {phone, code, password}`, `POST /reset {phone, code, password}`.
Успех — `{ok:true}`, ошибка — `{ok:false, error}`: `exists`, `no_account`, `bad_code`, `code_expired`, `too_many_tries`, `wait`, `too_many`, `daily_limit`, `nikita_<статус>`, `telegram_<ошибка>`.

Telegram Gateway (код в Telegram, $0,01): `SMS_PROVIDER = "telegram,nikita"` и секрет `TG_TOKEN` — сначала Telegram, если у номера его нет — SMS.
