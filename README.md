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
2. **SQL Editor** → New query → paste isi [`supabase/schema.sql`](supabase/schema.sql) → **Run**. Lalu ulangi untuk migrasi berikutnya secara berurutan: [`supabase/002_assets.sql`](supabase/002_assets.sql), lalu [`supabase/003_category_order.sql`](supabase/003_category_order.sql).
3. **Authentication → Sign In / Providers → Email**: matikan **Allow new users to sign up** dan **Confirm email**.
4. **Authentication → Users → Add user → Create new user**: isi email + password kamu.
5. **Project Settings → API Keys**: salin Project URL dan publishable key ke `.env.local`
   (contoh di [`.env.example`](.env.example)), dan ke **Vercel → Project → Settings → Environment Variables**.

## Deploy ke Vercel

Import repo di Vercel (framework terdeteksi otomatis sebagai Vite), atau `npx vercel` dari folder ini.
Build command `npm run build`, output `dist`.

## Install di iPhone

Buka URL di Safari → Share → **Add to Home Screen**.
