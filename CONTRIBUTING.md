# ការចូលរួមអភិវឌ្ឍ

ប្រព័ន្ធគ្រប់គ្រងការប្រជុំ និងការកក់បន្ទប់ NIS។ កូដនៅក្នុង `app/` ហើយការរចនានៅក្នុង `design/canvas/build/`។

## ចាប់ផ្តើម

ត្រូវការ Node 22, Java 21 (សម្រាប់ Firebase emulators) និង `npm install -g firebase-tools`។
មិនត្រូវការគណនី Firebase ពិតទេ ព្រោះការងារក្នុងម៉ាស៊ីនប្រើគម្រោង `demo-nis` លើ emulators។

```bash
cd app
npm ci --prefix web && npm ci --prefix functions && npm ci --prefix tests
cp web/.env.example web/.env.local
cp functions/.secret.local.example functions/.secret.local
npm --prefix functions run build
firebase emulators:start --project demo-nis      # auth 9099 · firestore 8080 · functions 5001 · UI 4100
npm --prefix web run dev                         # ក្នុង terminal មួយទៀត
```

ពេល emulators ដំណើរការ លេខកូដចូលប្រព័ន្ធតាម Telegram ត្រូវសរសេរក្នុង log របស់ emulator (`[telegram dev]`) ជំនួសការផ្ញើ។

Emulator ចាប់ផ្តើមពីទទេរាល់ពេល។ ដើម្បីបន្ថែម Admin សាកល្បង និងបន្ទប់ ៦ សូមរត់ពី `app/`៖

```bash
npm --prefix tests run seed                      # ចូលប្រព័ន្ធដោយលេខ 012 345 678
```

## តេស្ត

```bash
npm --prefix web run build          # type-check + build
npm --prefix functions test         # តក្កវិជ្ជា server
cd tests && npx vitest run unit     # តក្កវិជ្ជា web (គ្មាន Firebase)
cd tests && npm run rules           # Firestore Security Rules
cd tests && npm run e2e             # end to end លើ emulators
```

បិទ emulators ដែលកំពុងដំណើរការសិន មុនរត់ `rules` ឬ `e2e` ព្រោះវាប្រើ port ដូចគ្នា។
CI (`.github/workflows/ci.yml`) រត់ទាំងអស់នេះលើ pull request នីមួយៗ។

## របៀបធ្វើការ

1. យក issue មួយ ហើយ comment ថាអ្នកកំពុងធ្វើ ដើម្បីកុំឲ្យជាន់គ្នា។
2. បង្កើត branch ពី `main`៖ `m3-guest-cards`, `m4-minutes` …
3. បើក pull request ដែលសរសេរ `Closes #<លេខ issue>`។ CI ត្រូវពណ៌បៃតង។
4. ម្ចាស់គម្រោងពិនិត្យ ហើយ merge។ កុំ force-push ទៅ `main`។

## គោលការណ៍កូដ

- **សិទ្ធិនៅ server**៖ ការសរសេរសំខាន់ៗ (កក់ អនុម័ត ចុះហត្ថលេខា …) ធ្វើតាម Cloud Functions callable ហើយ `firestore.rules` បដិសេធការសរសេរពី client។ មុខងារថ្មីត្រូវមានតេស្ត rules ដែលបង្ហាញថាអ្នកគ្មានសិទ្ធិអាន ឬសរសេរមិនបាន។
- **តក្កវិជ្ជាសុទ្ធ** (មិនហៅ Firebase) ដាក់ក្នុងឯកសារដាច់ដោយឡែក ដូចជា `functions/src/letter.ts` និង `web/src/lib/letter.ts` ដើម្បីតេស្តបានលឿន។ ឯកសារ `*Api.ts` កាន់ការអាន/សរសេរ Firestore។
- **កំហុស**៖ បោះ `HttpsError` ជាមួយ `details.reason` (ឧ. `not-organiser`) ហើយបកប្រែ reason នោះក្នុង i18n។
- **ភាសា**៖ អក្សរលើអេក្រង់ទាំងអស់នៅក្នុង `web/src/lib/i18n-*.ts` ទាំងខ្មែរ និង English។ កុំប្រើ `@` ក្នុងសារ i18n។ ឯកសារផ្លូវការប្រើលេខខ្មែរ។
- **ប្រជុំសម្ងាត់**៖ កុំបញ្ចេញចំណងជើង ឬព័ត៌មានលម្អិតទៅអ្នកគ្មានសិទ្ធិ ទាំងក្នុងការជូនដំណឹង និង Telegram។
- **ការរចនា**៖ ធ្វើតាមទំព័ររចនាក្នុង `design/canvas/build/*.py`។ ទំហំចុចយ៉ាងតិច 44 px និងគ្មាន emoji។
- កុំ commit ឯកសារសម្ងាត់ (`.secret.local`, `.env.local`, គ្រាប់ចុច) ឬទិន្នន័យបុគ្គលិកពិត។
