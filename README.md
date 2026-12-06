# My Finote

PWA pencatatan pemasukan & pengeluaran. Spesifikasi: [docs/PRD.md](docs/PRD.md).

```sh
npm install
npm run dev      # development
npm test         # unit test
npm run build    # build produksi ke dist/
```

## Setup Supabase (sekali)

1. Buat project di https://supabase.com/dashboard.
2. **SQL Editor** → New query → paste isi [`supabase/schema.sql`](supabase/schema.sql) → **Run**. Lalu ulangi untuk migrasi berikutnya secara berurutan: [`supabase/002_assets.sql`](supabase/002_assets.sql), [`supabase/003_category_order.sql`](supabase/003_category_order.sql), [`supabase/004_push.sql`](supabase/004_push.sql), lalu [`supabase/006_reminder_grants.sql`](supabase/006_reminder_grants.sql).
3. **Authentication → Sign In / Providers → Email**: matikan **Allow new users to sign up** dan **Confirm email**.
4. **Authentication → Users → Add user → Create new user**: isi email + password kamu.
5. **Project Settings → API Keys**: salin Project URL dan publishable key ke `.env.local`
   (contoh di [`.env.example`](.env.example)), dan ke **Vercel → Project → Settings → Environment Variables**.

## Pengingat push 20.00 WIB (opsional)

Kunci VAPID dan `CRON_SECRET` dibuat di `secrets.local` (gitignored; buat ulang kalau hilang).

1. **Edge Functions → Secrets**: isi `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET` dari `secrets.local`, dan `VAPID_SUBJECT` = `mailto:<email kamu>`.
2. **Edge Functions → Deploy a new function → Via Editor**: nama `daily-reminder`, paste isi
   [`supabase/functions/daily-reminder/index.ts`](supabase/functions/daily-reminder/index.ts), **matikan Verify JWT**, Deploy.
3. **SQL Editor**: paste [`supabase/005_reminder_cron.sql`](supabase/005_reminder_cron.sql), ganti `<CRON_SECRET>`, Run.
4. **Vercel → Environment Variables**: tambah `VITE_VAPID_PUBLIC_KEY` (nilai `VAPID_PUBLIC_KEY`), lalu redeploy.
5. Di aplikasi (iPhone: yang dibuka dari layar utama) → Pengaturan → nyalakan **Pengingat 20.00 WIB**, lalu ketuk **Test Notif** untuk mengecek seluruh jalur (server → Apple/Google → HP).

## Deploy ke Vercel

Import repo di Vercel (framework terdeteksi otomatis sebagai Vite), atau `npx vercel` dari folder ini.
Build command `npm run build`, output `dist`.

## Install di iPhone

Buka URL di Safari → Share → **Add to Home Screen**.
