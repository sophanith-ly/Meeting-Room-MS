# NIS meetings and room booking — app

Phase 1 (Web + PWA) code. For an overview, setup and the work plan see the [main README](../README.md) and [PLAN.md](../PLAN.md).

| Folder | What |
| --- | --- |
| `web/` | Vue 3 + TypeScript + Vite + PWA. Khmer / English. |
| `functions/` | Cloud Functions (TypeScript), region asia-southeast1. |
| `tests/` | Web unit tests, Firestore and Storage rules tests, end-to-end tests on the emulators, `seed.mjs`. |

Local work uses the Firebase emulators and the `demo-nis` project, so no real Firebase account is needed yet.

```bash
cd web && npm install && npm run dev          # web app (copy .env.example to .env.local)
cd functions && npm install && npm run build  # functions
firebase emulators:start                      # from app/: auth, firestore, storage, functions, UI on :4100
cd functions && npm test                      # unit tests (phone, one-time code)
cd tests && npm install && npm run rules      # rules tests
cd tests && npm run e2e                       # Telegram sign-in, end to end on the emulators
```

## Telegram sign-in (M1)

1. Staff open the NIS Telegram Bot, tap "Share phone number". `telegramWebhook` matches the number to `users.phone` (E.164, `+855...`) and saves the chat id.
2. On the web: phone number -> `requestCode` sends a 6-digit code by Telegram (5 minutes, 5 tries, 1 resend a minute, stored hashed in `loginCodes`).
3. `verifyCode` checks it and returns a custom token with the role claims `admin`, `rank`, `dept`, `perms`.

Locally `functions/.secret.local` holds `TELEGRAM_BOT_TOKEN=dev`, so messages are written to the emulator log instead of sent.
Copy it from `.secret.local.example`.

For the real project (once NIS creates it), set the secrets and register the webhook:

```bash
firebase functions:secrets:set TELEGRAM_BOT_TOKEN
firebase functions:secrets:set TELEGRAM_WEBHOOK_SECRET
curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=<telegramWebhook URL>&secret_token=<WEBHOOK_SECRET>"
```

## Storage CORS (attendee card downloads)

"Download all cards as a ZIP" draws each card, with its template, in the browser, so the browser must be allowed to
read template images from Storage. Once, for the real project's bucket:

```bash
gsutil cors set storage.cors.json gs://<project-id>.firebasestorage.app
```

CORS does not widen access: a file is still readable only through its download URL or the storage rules.
Without it the ZIP still works, but the cards in it have no template (the page says so).
