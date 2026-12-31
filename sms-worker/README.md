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

## Развернуть (один раз, ~15 минут) — на Mac

Понадобятся: бесплатный аккаунт cloudflare.com и бот, созданный у **@BotFather** (он пришлёт токен вида `123456789:AA…`).

1. **Node.js.** Скачайте с nodejs.org версию LTS и установите (обычный установщик для macOS).
2. **Ключ Firebase.** Firebase Console → ⚙ Project settings → Service accounts → **Generate new private key** → Generate key. В «Загрузки» скачается файл `uigo-b6535-firebase-adminsdk-….json`. Никому его не отправляйте.
3. Откройте **Терминал** (Spotlight → «Терминал») и вставьте по очереди:
   ```bash
   cd ~/Downloads
   curl -L -o uigo.zip https://github.com/emirlannnn/uyut-dom-shop/archive/refs/heads/main.zip
   unzip -q -o uigo.zip && cd uyut-dom-shop-main/sms-worker
   npx wrangler login
   ```
   Откроется браузер: войдите в Cloudflare и нажмите **Allow**.
4. Выложите сервис:
   ```bash
   npx wrangler deploy
   ```
   Если спросит имя для `workers.dev` — придумайте любое латиницей. В конце будет адрес вида `https://uigo-sms.<имя>.workers.dev` — скопируйте его.
5. Секреты (каждая команда попросит значение; при вводе символы не видны — это нормально, вставьте и нажмите Enter):
   ```bash
   npx wrangler secret put TG_BOT_TOKEN
   openssl rand -hex 32 | npx wrangler secret put CODE_SECRET
   npx wrangler secret put FIREBASE_SA < ~/Downloads/uigo-b6535-firebase-adminsdk-*.json
   ```
   В первую вставьте токен от @BotFather. Вторая и третья ничего не спрашивают.
6. Откройте в браузере `https://uigo-sms.<имя>.workers.dev/tg-setup`. Должно появиться «Готово: бот @… подключён к сервису».
7. На сайте: войти владельцем → Панель → Настройки → **Адрес сервиса подтверждения номера** → вставить адрес из шага 4 → Сохранить.
8. Проверьте: зарегистрируйтесь с другим номером через «Подтвердить в Telegram», затем «Забыли пароль?».
9. Чтобы чужой номер нельзя было зарегистрировать в обход проверки: Firebase → Authentication → Settings → User actions → снять **Enable create (sign-up)**. Сервис создаёт аккаунты сам, ему эта галочка не нужна. Если потом очистите адрес сервиса в Настройках, галочку нужно вернуть.

Обновить сервис позже: снова шаг 3 (скачать свежий архив) и `npx wrangler deploy`. Секреты сохраняются.

Регистрация и сброс требуют минимум 8 символов, первый символ — заглавная буква. Смена пароля для старого служебного адреса переносит аккаунт на домен Firebase с тем же UID. Старый вход остаётся доступен до смены пароля.

### Уведомления о заказах (бесплатно, через того же бота)

Раз в минуту сервис смотрит в Firestore новые заказы и смены статуса (Cron Trigger `* * * * *` из `wrangler.toml`):
- **владельцу** приходит новый заказ: номер заказа и ссылка на панель без адреса, телефона и имени покупателя;
- **покупателю** — каждая смена статуса (Собирается, В пути, Доставлен, Отменён). Если статус поменяли дважды за минуту, придёт последний.

Для push выберите один источник. Значение `ORDER_PUSH_SOURCE=worker` используется по умолчанию. Для отправки через Cloud Functions установите `functions` и на Worker, и в среде Firebase Functions. Telegram обслуживает Worker. При первой инициализации очереди предыдущие события пропускаются. Текущая позиция сохраняется отдельно для новых заказов и для статусов. При временной ошибке доставка повторяется с последней сохранённой позиции. После публикации проверьте привязку VERIFY и наличие единственного расписания каждую минуту.

Подключение: владелец в Панели, покупатель в «Моих заказах» нажимает «Получать в Telegram» и «Старт» в боте. Кто подтверждает номер через бота при регистрации, подключается сразу. Выключить: `/stop` в боте или «Выключить» в магазине.
Тем, кто разрешил уведомления в браузере, они приходят и при закрытом сайте (Firebase Cloud Messaging, бесплатно). На iPhone для этого сайт нужно добавить на экран «Домой».
Новых секретов не нужно: используются `TG_BOT_TOKEN`, `CODE_SECRET` и `FIREBASE_SA`. После обновления достаточно `npx wrangler deploy`. Ошибки видны в Cloudflare → Workers → uigo-sms → Logs.

### WhatsApp (бесплатно, ~30 минут, нужен отдельный номер)

Номер, подключённый к WhatsApp Cloud API, нельзя одновременно использовать в обычном приложении WhatsApp. Поэтому нужна **отдельная SIM-карта**, на которой ещё нет WhatsApp; номер поддержки остаётся как есть.

1. developers.facebook.com → My Apps → **Create app** → вариант «Connect with customers through WhatsApp», привяжите (или создайте) бизнес-портфолио Meta.
2. В приложении: WhatsApp → **API Setup** → Add phone number → введите отдельный номер, подтвердите его кодом из SMS, задайте отображаемое имя (Meta его проверяет).
3. Там же на странице API Setup зарегистрируйте номер (Meta попросит 6-значный PIN двухэтапной проверки; если кнопки нет, в Cloud Shell: `curl -X POST "https://graph.facebook.com/<Phone number ID>/register" -H "Authorization: Bearer <временный токен со страницы API Setup>" -H "Content-Type: application/json" -d '{"messaging_product":"whatsapp","pin":"<придумайте 6 цифр>"}'`).
4. App settings → Basic → **App secret** → Show → `npx wrangler secret put WA_APP_SECRET`. Придумайте любое слово-пароль и сохраните его: `npx wrangler secret put WA_VERIFY`.
5. В `wrangler.toml` впишите `WA_NUMBER = "0700 123 456"` (отдельный номер) и сделайте `npx wrangler deploy`. Номер в `wrangler.toml` нужно вписывать заново после каждого скачивания архива, либо задать его в панели Cloudflare (Settings → Variables).
6. WhatsApp → **Configuration** → Webhook → Edit: Callback URL `https://uigo-sms.<имя>.workers.dev/wa`, Verify token — слово из шага 4 → Verify and save. Ниже, в Webhook fields, подпишитесь на **messages**.
7. App settings → Basic: Privacy Policy URL — `https://emirlannnn.github.io/uyut-dom-shop/privacy.html`, затем вверху переключите приложение в режим **Live**. В режиме разработки Meta не присылает сообщения обычных покупателей.

Сервис не отвечает в WhatsApp, поэтому платить Meta не нужно и способ оплаты добавлять не обязательно. Покупатель видит подтверждение на сайте или в приложении.

### SMS через SMSPRO Nikita (платно)

Нужен аккаунт smspro.nikita.kg с согласованным именем отправителя и деньгами на счёте.
1. В панели Cloudflare → Workers → uigo-sms → Settings → Variables добавьте `NIKITA_LOGIN` (логин SMSPRO) и `NIKITA_SENDER` (согласованное имя отправителя), либо впишите их в `wrangler.toml`.
2. `npx wrangler secret put NIKITA_PWD` — пароль SMSPRO, затем `npx wrangler deploy`.

Лимиты SMS: код живёт 10 минут, 5 попыток, повторно через 60 секунд, до 5 кодов на номер в сутки, до 10 в час с одного адреса, до `DAILY_LIMIT` в сутки на весь магазин. Если включены и мессенджеры, кнопка SMS показывается как запасная.

Если SMSPRO отвечает «Неверный IP-адрес» (статус 3) — попросите поддержку Nikita снять привязку к IP: у Cloudflare адреса меняются.

## Ответы сервиса

`GET /config` → `{sms, tg, wa, notify}` — какие способы включены. `POST /notify {idToken, op:'status'|'link'|'off'}` → `{on, link}` — уведомления в Telegram. `POST /start {phone, purpose:'reg'|'reset'}` → `{sid, tg, wa, code}` — ссылки на бота и в WhatsApp. `POST /status {phone, sid}` → `{verified}`.
`POST /send {phone, purpose}`, `POST /check {phone, code}` — SMS. `POST /register {phone, sid | code, password}`, `POST /reset {phone, sid | code, password}`.
Успех — `{ok:true}`, ошибка — `{ok:false, error}`: `exists`, `no_account`, `not_verified`, `other_number`, `bad_code`, `code_expired`, `too_many_tries`, `wait`, `too_many`, `daily_limit`, `no_messenger`, `nikita_<статус>`, `telegram_<ошибка>`.

Telegram Gateway (код из SMS приходит в Telegram, $0,01): `SMS_PROVIDER = "telegram,nikita"` и секрет `TG_TOKEN` — сначала Telegram, если у номера его нет — SMS. Это не то же самое, что бесплатный бот выше.
