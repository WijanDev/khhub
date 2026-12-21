README local development excerpt

## Local development

```bash
npm install
npm run db:migrate
npm run dev
```

Copy `.dev.vars.example` to `.dev.vars` and fill secrets before starting. `AUTH_SECRET` is required. The Start app listens on `http://localhost:3000`.

Local D1, KV, and R2 state lives in root `.wrangler/state` for `khhub-start-db`, `CACHE`, and `khhub-start-storage`. `npm run db:migrate` applies root `migrations/` to that local D1. API-era local data stayed in the deleted tree’s persist path and is not copied. To reset the Start database, delete root `.wrangler/state` and migrate again.
