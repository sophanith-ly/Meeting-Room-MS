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

For the real project, set the secrets and register the webhook:

```bash
firebase functions:secrets:set TELEGRAM_BOT_TOKEN
firebase functions:secrets:set TELEGRAM_WEBHOOK_SECRET
curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=<telegramWebhook URL>&secret_token=<WEBHOOK_SECRET>"
```

## Production: nis-meeting

The live system is the Firebase project `nis-meeting` (alias `prod` in `.firebaserc`), on the Blaze plan,
with Firestore and Storage in `asia-southeast1`. Site: https://nis-meeting.web.app, bot: @Nis_meeting_bot.

- `web/.env.production` holds the web config. It is public by design (it ships in every page); the rules protect the data.
- `functions/.env.nis-meeting` holds `APP_URL`, used in the links the bot sends.
- Secrets live in Secret Manager. The code trims them, so a trailing newline from a paste or a pipe does no harm.

Deploy from `app/`:

```bash
(cd web && npm run build)
firebase deploy --project prod --only firestore,storage,hosting
firebase deploy --project prod --only functions
```

`npm run build` in `web/` uses `.env.production`, so `web/dist` then points at the live project; build with
`--mode development` before using the local preview with the emulators again.

**CPU quota.** A new project gets 20 vCPU of Cloud Run per region. Every function is a Cloud Run service, so
`index.ts` gives them a fractional CPU (`gcf_gen1`) and at most 5 instances. If a deploy still fails with
"Quota exceeded for total allowable CPU", deploy fewer functions at a time
(`--only functions:a,functions:b,...`) and wait a few minutes between runs. A trigger function whose first
deploy failed may then refuse to update ("Changing from an HTTPS function to a background triggered function"):
delete it with `firebase functions:delete <name> --region asia-southeast1` and deploy it again.

Done once, by hand, for this project: the functions service account
(`<project-number>-compute@developer.gserviceaccount.com`) has the role Service Account Token Creator (needed for
custom tokens at sign-in), the bucket has the CORS below, and the first Admin was added as a `users` document
(`phone` in E.164, `admin: true`, `active: true`, `rank`, `perms`). That Admin then links Telegram from the bot
(/start, share phone number) and adds everyone else in the app.

## Storage CORS (attendee card downloads, staff photos offline)

"Download all cards as a ZIP" draws each card, with its template, in the browser, so the browser must be allowed to
read template images from Storage. The attendance scanner also keeps a copy of each staff photo on the phone, so photos
still show with no internet. Both need it once, for the real project's bucket:

```bash
gsutil cors set storage.cors.json gs://<project-id>.firebasestorage.app
```

CORS does not widen access: a file is still readable only through its download URL or the storage rules.
Without it the ZIP still works, but the cards in it have no template (the page says so), and the scanner shows staff
photos only while online.
