# NIS meetings and room booking — app

Phase 1 (Web + PWA) code. Features and acceptance criteria live in the Phase 1 feature spec doc.

| Folder | What |
| --- | --- |
| `web/` | Vue 3 + TypeScript + Vite + PWA. Khmer / English. |
| `functions/` | Cloud Functions (TypeScript), region asia-southeast1. |
| `tests/` | Firestore Security Rules tests (Vitest + emulator). |

Local work uses the Firebase emulators and the `demo-nis` project, so no real Firebase account is needed yet.

```bash
cd web && npm install && npm run dev          # web app (copy .env.example to .env.local)
cd functions && npm install && npm run build  # functions
firebase emulators:start                      # from app/: auth, firestore, storage, functions, UI on :4000
cd tests && npm install && npm run rules      # rules tests
```
