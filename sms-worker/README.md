# Сервис подтверждения номера UiGo

Маленький сервер на **Cloudflare Workers** (бесплатно: 100 000 запросов в день). Он нужен, потому что
ключ Firebase, токен бота и пароль SMSPRO нельзя хранить на сайте или в приложении: их увидит любой.

Покупатель подтверждает номер одним из включённых способов:
- **Telegram-бот** — бесплатно. Бот просит нажать «Отправить мой номер»; принимается только собственный номер аккаунта Telegram, и он должен совпасть с номером, введённым в магазине.
- **WhatsApp** — бесплатно. Покупатель сам отправляет на номер магазина готовое сообщение «UiGo 123456»; номер отправителя сообщает WhatsApp. Входящие сообщения Meta не оплачивает, а сервис не отвечает — поэтому бесплатно.
- **SMS** через SMSPRO Nikita — платно (~2 сом), запасной путь.

После подтверждения сервис сам создаёт аккаунт покупателя или меняет ему пароль в Firebase Authentication (ключом сервисного аккаунта). Тариф Blaze не нужен.
Лимиты: 15 минут на подтверждение, до 10 попыток на номер в сутки, до 15 в час с одного адреса; для SMS — свои лимиты (ниже).

Секреты вводятся только командой `wrangler secret put` или в панели Cloudflare (Settings → Variables and Secrets → Encrypt). Не пишите их в файлы репозитория и не присылайте в чат: репозиторий публичный.

## Развернуть (один раз)

Понадобятся бесплатный аккаунт cloudflare.com и компьютер с Node.js (или Google Cloud Shell).

1. **Ключ Firebase.** Firebase Console → ⚙ Project settings → Service accounts → **Generate new private key**. Скачается JSON-файл. Никому его не отправляйте.
2. В папке `sms-worker`:
   ```bash
   npx wrangler login
   npx wrangler kv namespace create CODES
   ```
   Вторая команда выдаст `id` — вставьте его в `wrangler.toml` вместо `ВСТАВЬТЕ_ID_…`.
3. Общие секреты:
   ```bash
   npx wrangler secret put CODE_SECRET     # любая длинная случайная строка
   npx wrangler secret put FIREBASE_SA < путь/к/скачанному-ключу.json
   ```
4. Включите хотя бы один способ (разделы ниже), затем `npx wrangler deploy` — в конце будет адрес вида `https://uigo-sms.<имя>.workers.dev`.
5. На сайте: войти владельцем → Панель → Настройки → **Адрес сервиса подтверждения номера** → вставить адрес → Сохранить. Сайт и приложение сразу начнут спрашивать подтверждение при регистрации и в «Забыли пароль?».
6. Проверьте: зарегистрируйтесь с новым номером, затем «Забыли пароль?».
7. Чтобы чужой номер нельзя было зарегистрировать в обход проверки: Firebase → Authentication → Settings → User actions → снять **Enable create (sign-up)**. Сервис создаёт аккаунты сам, ему эта галочка не нужна. Если потом очистите адрес сервиса в Настройках, галочку нужно вернуть.

### Telegram-бот (бесплатно, ~5 минут)

1. В Telegram откройте **@BotFather** → `/newbot` → название (например, «UiGo») → имя бота, оканчивающееся на `bot` (например, `UiGoShopBot`). BotFather пришлёт токен.
2. В `wrangler.toml` впишите `TG_BOT = "UiGoShopBot"` (без @).
3. `npx wrangler secret put TG_BOT_TOKEN` — вставьте токен.
4. `npx wrangler deploy`, затем один раз откройте в браузере `https://uigo-sms.<имя>.workers.dev/tg-setup` — должно появиться «Готово: бот подключён к сервису».

### WhatsApp (бесплатно, ~30 минут, нужен отдельный номер)

Номер, подключённый к WhatsApp Cloud API, нельзя одновременно использовать в обычном приложении WhatsApp. Поэтому нужна **отдельная SIM-карта**, на которой ещё нет WhatsApp; номер поддержки остаётся как есть.

1. developers.facebook.com → My Apps → **Create app** → вариант «Connect with customers through WhatsApp», привяжите (или создайте) бизнес-портфолио Meta.
2. В приложении: WhatsApp → **API Setup** → Add phone number → введите отдельный номер, подтвердите его кодом из SMS, задайте отображаемое имя (Meta его проверяет).
3. Там же на странице API Setup зарегистрируйте номер (Meta попросит 6-значный PIN двухэтапной проверки; если кнопки нет, в Cloud Shell: `curl -X POST "https://graph.facebook.com/<Phone number ID>/register" -H "Authorization: Bearer <временный токен со страницы API Setup>" -H "Content-Type: application/json" -d '{"messaging_product":"whatsapp","pin":"<придумайте 6 цифр>"}'`).
4. App settings → Basic → **App secret** → Show → `npx wrangler secret put WA_APP_SECRET`. Придумайте любое слово-пароль и сохраните его: `npx wrangler secret put WA_VERIFY`.
5. В `wrangler.toml` впишите `WA_NUMBER = "0700 123 456"` (отдельный номер) и сделайте `npx wrangler deploy`.
6. WhatsApp → **Configuration** → Webhook → Edit: Callback URL `https://uigo-sms.<имя>.workers.dev/wa`, Verify token — слово из шага 4 → Verify and save. Ниже, в Webhook fields, подпишитесь на **messages**.
7. App settings → Basic: Privacy Policy URL — `https://emirlannnn.github.io/uyut-dom-shop/privacy.html`, затем вверху переключите приложение в режим **Live**. В режиме разработки Meta не присылает сообщения обычных покупателей.

Сервис не отвечает в WhatsApp, поэтому платить Meta не нужно и способ оплаты добавлять не обязательно. Покупатель видит подтверждение на сайте или в приложении.

### SMS через SMSPRO Nikita (платно)

Нужен аккаунт smspro.nikita.kg с согласованным именем отправителя и деньгами на счёте.
1. В `wrangler.toml` впишите `NIKITA_LOGIN` (логин SMSPRO) и `NIKITA_SENDER` (согласованное имя отправителя).
2. `npx wrangler secret put NIKITA_PWD` — пароль SMSPRO, затем `npx wrangler deploy`.

Лимиты SMS: код живёт 10 минут, 5 попыток, повторно через 60 секунд, до 5 кодов на номер в сутки, до 10 в час с одного адреса, до `DAILY_LIMIT` в сутки на весь магазин. Если включены и мессенджеры, кнопка SMS показывается как запасная.

Если SMSPRO отвечает «Неверный IP-адрес» (статус 3) — попросите поддержку Nikita снять привязку к IP: у Cloudflare адреса меняются.

## Ответы сервиса

`GET /config` → `{sms, tg, wa}` — какие способы включены. `POST /start {phone, purpose:'reg'|'reset'}` → `{sid, tg, wa, code}` — ссылки на бота и в WhatsApp. `POST /status {phone, sid}` → `{verified}`.
`POST /send {phone, purpose}`, `POST /check {phone, code}` — SMS. `POST /register {phone, sid | code, password}`, `POST /reset {phone, sid | code, password}`.
Успех — `{ok:true}`, ошибка — `{ok:false, error}`: `exists`, `no_account`, `not_verified`, `other_number`, `bad_code`, `code_expired`, `too_many_tries`, `wait`, `too_many`, `daily_limit`, `no_messenger`, `nikita_<статус>`, `telegram_<ошибка>`.

Telegram Gateway (код из SMS приходит в Telegram, $0,01): `SMS_PROVIDER = "telegram,nikita"` и секрет `TG_TOKEN` — сначала Telegram, если у номера его нет — SMS. Это не то же самое, что бесплатный бот выше.
