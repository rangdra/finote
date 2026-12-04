# My Finote

PWA pencatatan pemasukan & pengeluaran. Spesifikasi: [docs/PRD.md](docs/PRD.md).

```sh
npm install
npm run dev      # development
npm test         # unit test
npm run build    # build produksi ke dist/
```

## Deploy ke Vercel

Import repo di Vercel (framework terdeteksi otomatis sebagai Vite), atau `npx vercel` dari folder ini.
Build command `npm run build`, output `dist`.

## Install di iPhone

Buka URL di Safari → Share → **Add to Home Screen**.
