# ប្រព័ន្ធគ្រប់គ្រងការប្រជុំ និងការកក់បន្ទប់ — វិទ្យាស្ថានជាតិស្ថិតិ (NIS)

កម្មវិធី Web + PWA សម្រាប់មន្ត្រី NIS៖ កក់បន្ទប់ប្រជុំ អញ្ជើញអ្នកចូលរួម ចេញលិខិតផ្លូវការ ស្កេនវត្តមានដោយ QR សរសេរកំណត់ហេតុ តាមដានភារកិច្ច និងបោះពុម្ពកាតចូលរួម។
ចូលប្រព័ន្ធដោយលេខទូរស័ព្ទ ហើយទទួលលេខកូដតាម Telegram។ អេក្រង់ទាំងអស់មានភាសាខ្មែរ និង English។

| ឯកសារ | សម្រាប់ |
| --- | --- |
| [README.md](README.md) (ឯកសារនេះ) | ទិដ្ឋភាពទូទៅ និងការចាប់ផ្តើម |
| [CONTRIBUTING.md](CONTRIBUTING.md) | របៀបធ្វើការ គោលការណ៍កូដ និងតេស្ត |
| [docs/guide](docs/guide/README.md) | សៀវភៅណែនាំអ្នកប្រើ តាមតួនាទី (សម្រាប់មន្ត្រី NIS) |
| [PLAN.md](PLAN.md) | ការងារដែលនៅសល់ និងការបែងចែកការងារ |
| [app/README.md](app/README.md) | Telegram Bot, Storage CORS និងការដាក់ឲ្យប្រើលើគម្រោងពិត |
| ឯកសារតម្រូវការ (PDF នៅថតមេ មិនស្ថិតក្នុង git) | តម្រូវការ និងលក្ខខណ្ឌទទួលយកពី NIS |

## មុខងារ

| ម៉ឺនុយ | អ្វីដែលធ្វើបាន | Milestone |
| --- | --- | --- |
| ផ្ទាំងគ្រប់គ្រង | សង្ខេបប្រចាំថ្ងៃ សំណើរង់ចាំអនុម័ត ការកក់ និងភារកិច្ចរបស់ខ្ញុំ | M2 |
| កាលវិភាគរបស់ខ្ញុំ | ការប្រជុំ ការកក់ និងភារកិច្ច តាមថ្ងៃ/សប្តាហ៍ មើលឃើញតាមឋានៈ | M4 |
| ប្រតិទិន & កក់បន្ទប់ | រកបន្ទប់ទំនេរ កក់ អនុម័ត/បដិសេធ ផ្ទេរការកក់ | M2 |
| កិច្ចប្រជុំ | អញ្ជើញ (មន្ត្រី និងភ្ញៀវខាងក្រៅ) របៀបវារៈ លិខិតផ្លូវការមានហត្ថលេខា វត្តមាន កំណត់ហេតុ ឯកសារភ្ជាប់ ភារកិច្ចបន្ត | M3–M4 |
| កាតចូលរួម | បញ្ជីអ្នកចូលរួម (នាំចូល/ទាញយក Excel) ប្រភេទ និងពណ៌ រចនាកាត បោះពុម្ព ZIP កាត និង QR តារាងវត្តមានច្រើនថ្ងៃ | M5 |
| ស្កេនវត្តមាន | ស្កេន QR ដោយកាមេរ៉ា ឬចុះដោយដៃ ដំណើរការពេលគ្មានអ៊ីនធឺណិត | M3, M5 |
| ប្រតិទិនថ្នាក់ដឹកនាំ | កម្មវិធីប្រចាំសប្តាហ៍ (PDF) និងអ្នកស្តីទី | M4 |
| ឯកសារផ្លូវការ | ឯកសារភ្ជាប់ ឯកសារសម្ងាត់មាន watermark | M3 |
| បន្ទប់ & ការកំណត់ (Admin) | បន្ទប់ ថ្ងៃឈប់សម្រាក ការបិទបន្ទប់ របាយការណ៍បញ្ហាបន្ទប់ | M1 |
| អ្នកប្រើប្រាស់ (Admin) | នាំចូលបុគ្គលិកពី Excel សិទ្ធិ អ្នកចាកចេញ | M1 |
| របាយការណ៍ | មិនទាន់ធ្វើ (ដំណាក់កាលទី ២) | — |

Telegram Bot ផ្ញើការរំលឹក សង្ខេបព្រឹក/ល្ងាច ហើយឲ្យឆ្លើយការអញ្ជើញ និងអនុម័តការកក់ពីក្នុង Telegram។

## បច្ចេកវិទ្យា

- **Web**៖ Vue 3, TypeScript, Vite, PWA (`vite-plugin-pwa`), vue-i18n
- **Server**៖ Firebase Cloud Functions v2 (TypeScript, តំបន់ asia-southeast1)
- **ទិន្នន័យ**៖ Firestore, Cloud Storage, Firebase Auth (custom token ពី Telegram)
- **តេស្ត**៖ Vitest, Firebase emulators, GitHub Actions

## រចនាសម្ព័ន្ធ

```
app/
  web/src/
    views/        ទំព័រ (មួយថតមួយម៉ឺនុយ៖ booking, meetings, cards, scan, rooms, users …)
    lib/          តក្កវិជ្ជា web និង i18n-*.ts (អក្សរលើអេក្រង់ ខ្មែរ + English)
    router.ts     ផ្លូវ URL · lib/nav.ts ម៉ឺនុយ
  functions/src/
    *.ts          តក្កវិជ្ជាសុទ្ធ (តេស្តបានលឿន)
    *Api.ts       callable functions ដែលអាន/សរសេរ Firestore
    index.ts      បញ្ជី functions ទាំងអស់
  functions/test/ តេស្ត server
  tests/          unit (web), rules, e2e លើ emulators, seed.mjs
  firestore.rules · storage.rules · firestore.indexes.json · firebase.json
design/
  canvas/build/   ទំព័ររចនា (Python) ដែល UI ត្រូវធ្វើតាម
  card-template-samples/  គំរូផ្ទៃកាតចូលរួម
data/NIS-data-template.xlsx  គំរូ Excel នាំចូលបុគ្គលិក
.github/          CI, គំរូ issue និង pull request
```

## ចាប់ផ្តើមក្នុងម៉ាស៊ីន

ត្រូវការ Node 22, Java 21 និង `firebase-tools`។ មិនត្រូវការគណនី Firebase ពិតទេ ព្រោះប្រើគម្រោង `demo-nis` លើ emulators។

```bash
npm install -g firebase-tools
```

```bash
cd app
npm ci --prefix web && npm ci --prefix functions && npm ci --prefix tests
cp web/.env.example web/.env.local
cp functions/.secret.local.example functions/.secret.local
npm --prefix functions run build
```

Terminal ទី ១ (emulators៖ auth 9099 · firestore 8080 · functions 5001 · storage 9199 · UI 4100)៖

```bash
firebase emulators:start --project demo-nis
```

Terminal ទី ២ (បន្ថែម Admin សាកល្បង និងបន្ទប់ ៦ រួចបើក web)៖

```bash
npm --prefix tests run seed && npm --prefix web run dev
```

ចូលប្រព័ន្ធដោយលេខ **012 345 678**។ លេខកូដ ៦ ខ្ទង់មិនផ្ញើទៅ Telegram ទេ វាសរសេរក្នុង log របស់ emulator (`[telegram dev]`)។
Emulator ចាប់ផ្តើមពីទទេរាល់ពេល ដូច្នេះរត់ `seed` ម្តងទៀតក្រោយបើកថ្មី។

## តេស្ត

រត់ពី `app/`៖

```bash
npm --prefix web run build
```

```bash
npm --prefix functions test
```

```bash
cd tests && npx vitest run unit
```

```bash
cd tests && npm run rules
```

```bash
cd tests && npm run e2e
```

`rules` និង `e2e` ប្រើ port ដូច emulators ហើយលុបទិន្នន័យ។ បិទ emulators ដែលកំពុងដំណើរការសិន។
CI រត់តេស្តទាំងអស់លើ pull request នីមួយៗ ហើយត្រូវពណ៌បៃតងមុន merge។

## ស្ថានភាព

- **រួច**៖ M1–M4 និងភាគច្រើននៃ M5 (កាតចូលរួម ស្កេនវត្តមាន Telegram Bot)។ មើល [issues ដែលបានបិទ](https://github.com/sophanith-ly/Meeting-Room-MS/issues?q=is%3Aissue+is%3Aclosed)។
- **នៅសល់**៖ Push និង offline លើទូរស័ព្ទពិត, Email ភ្ញៀវ, ថ្ងៃខែចន្ទគតិលើលិខិត, រូបថតលើម៉ាស៊ីនស្កេន, ការដាក់ឲ្យប្រើលើគម្រោង Firebase របស់ NIS។ ការបែងចែកការងារនៅក្នុង [PLAN.md](PLAN.md)។
- **មិនទាន់ deploy**៖ រង់ចាំ NIS បង្កើតគម្រោង Firebase និង Telegram Bot ([#17](https://github.com/sophanith-ly/Meeting-Room-MS/issues/17))។
