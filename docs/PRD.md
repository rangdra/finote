# PRD — My Finote

Aplikasi pencatatan pemasukan & pengeluaran pribadi berbentuk PWA.

- **Status:** Disetujui, siap dikerjakan (Fase 1)
- **Tanggal:** 4 Desember 2026
- **Pemilik:** pengguna tunggal (pemilik aplikasi)

---

## 1. Latar Belakang & Tujuan

Mencatat uang masuk dan keluar dengan cepat dari iPhone, termasuk saat tidak ada sinyal, dan melihat data yang sama dari browser di perangkat lain.

**Tujuan:**
1. Mencatat satu transaksi dalam < 10 detik dari membuka app.
2. Tetap bisa mencatat saat offline; data tersinkron otomatis saat online.
3. Melihat ringkasan bulan berjalan (pemasukan, pengeluaran, selisih) dan rincian per kategori.

**Bukan tujuan (v1):** multi-user, dompet/akun terpisah, budget, export, multi-currency.

## 2. Pengguna

Satu orang: pemilik aplikasi. Tidak ada pendaftaran publik.

## 3. Platform

- PWA, bisa di-install ke Home Screen iPhone (Safari → Share → Add to Home Screen) dan dibuka di browser mana pun.
- Tampilan selalu mobile: konten dibatasi **max-width 480px**, di tengah layar; area luar latar polos. Tidak ada layout desktop.
- Menghormati safe area iPhone (notch, home indicator).
- Bahasa UI: **Bahasa Indonesia**.

## 4. Fitur

### 4.1 Transaksi

| Field | Aturan |
|---|---|
| Jenis | `Pengeluaran` atau `Pemasukan`. Default Pengeluaran. |
| Nominal | Rupiah, bilangan bulat > 0, tanpa desimal. Ditampilkan dengan pemisah ribuan (`Rp25.000`). |
| Kategori | Wajib. Hanya kategori aktif yang jenisnya sama dengan jenis transaksi. |
| Tanggal | Wajib. Default hari ini. |
| Catatan | Opsional, teks bebas. |

- **Tambah:** tombol **+** melayang → bottom sheet berisi: toggle jenis, nominal (autofocus, keyboard angka, format ribuan otomatis), chip kategori, tanggal, catatan, tombol Simpan.
- **Edit:** ketuk transaksi di daftar → bottom sheet yang sama, terisi.
- **Hapus:** tombol Hapus di form edit, dengan konfirmasi.
- Ganti jenis di form → pilihan kategori ikut berganti; kategori terpilih dikosongkan jika jenisnya tidak cocok.

### 4.2 Kategori

- Dipisah per jenis.
- Default saat pertama kali dipakai:
  - Pengeluaran: Makan, Transport, Belanja, Tagihan, Lainnya
  - Pemasukan: Gaji, Bonus, Lainnya
- Bisa tambah, ubah nama, dan hapus.
- **Hapus = arsip:** kategori hilang dari pilihan form, tetapi transaksi lama tetap menampilkan nama kategorinya.

### 4.3 Beranda

- Navigasi bulan: `‹ Desember 2026 ›` (periode = bulan kalender, tanggal 1 s/d akhir bulan).
- Kartu ringkasan bulan terpilih: **Pemasukan**, **Pengeluaran**, **Selisih** (pemasukan − pengeluaran).
- Daftar transaksi bulan terpilih, dikelompokkan per tanggal, terbaru di atas. Tiap item: kategori, catatan, nominal (warna/tanda beda untuk pemasukan vs pengeluaran).
- Empty state jika belum ada transaksi di bulan itu.
- Tidak ada pencarian/filter (v1).
- Tidak ada saldo kumulatif.

### 4.4 Laporan

- Navigasi bulan yang sama dengan Beranda.
- Rincian pengeluaran per kategori bulan terpilih: satu grafik (donut/bar) + daftar kategori dengan nominal dan persentase, diurutkan terbesar.
- Total pemasukan & pengeluaran bulan itu.

### 4.5 Pengaturan

- Kelola kategori (per jenis).
- Tema: awalnya **ikut sistem**; switch Gelap/Terang di header menyimpan pilihan per perangkat.
- Status sinkron: jumlah perubahan belum tersinkron, waktu sinkron terakhir, tombol "Sinkron sekarang". *(Fase 2)*
- Logout. *(Fase 2)*

### 4.6 Navigasi

Tab bar bawah: **Beranda**, **Laporan**, **Pengaturan**. Tombol **+** melayang tampil di Beranda.

### 4.7 Autentikasi *(Fase 2)*

- Supabase Auth, **email + password**.
- Signup publik **dimatikan**; akun dibuat sekali lewat dashboard Supabase.
- Sesi persisten (tidak perlu login ulang setiap buka app).
- Tidak ada fitur lupa password; reset lewat dashboard Supabase.
- Tidak memakai magic link (link email di iOS terbuka di Safari, bukan di PWA terinstal).

### 4.8 Offline & Sinkron *(Fase 2)*

- **Local-first:** semua baca/tulis ke IndexedDB (Dexie). UI tidak pernah menunggu jaringan.
- App shell di-cache service worker → app bisa dibuka tanpa koneksi.
- Sinkron berjalan saat: app dibuka / kembali ke foreground, event `online`, dan setelah setiap simpan/edit/hapus.
- iOS tidak mendukung Background Sync: data hanya naik ke cloud saat app terbuka. Ini diterima.
- **Konflik:** last-write-wins berdasarkan `updated_at`.
- **Hapus:** soft delete (`deleted_at`) agar penghapusan ikut tersinkron ke perangkat lain.
- Indikator kecil "N belum tersinkron" saat ada perubahan tertunda.
- Login pertama: data lokal dari Fase 1 ikut diunggah.
- **Logout:** hapus data lokal di perangkat itu; jika ada perubahan belum tersinkron, tampilkan peringatan dulu.

### 4.9 Import Excel

- Pengaturan → Import data → pilih file `.xlsx` (format ekspor dengan kolom `Periode`, `Kategori`, `Catatan`, `IDR`, `Pendapatan/Pengeluaran`).
- `Pengeluaran` → pengeluaran, `Pendapatan` → pemasukan; jenis lain (mis. transfer), tanggal tidak valid, atau nominal 0 dilewati dan dilaporkan.
- Kategori dan aset dicocokkan per nama tanpa beda huruf besar/spasi; yang belum ada dibuat otomatis.
- Ringkasan (jumlah, periode, total) dikonfirmasi dulu. Transaksi yang sudah ada (tanggal, jenis, nominal, kategori, catatan sama) tidak diimpor ulang.
- Hasil import ditandai belum tersinkron dan ikut naik ke cloud.

### 4.10 Hapus semua transaksi

- Pengaturan → Data → **Hapus semua transaksi**, dengan konfirmasi berisi jumlah transaksi.
- Soft delete semua transaksi sehingga ikut terhapus di cloud dan perangkat lain. Kategori tidak disentuh.

### 4.11 Aset

- Setiap transaksi baru wajib punya **Aset** (sumber dana), default aset yang terakhir dipakai (pertama kali: Tunai).
- Master aset dikelola di tab **Master** (dulu "Kategori") → Aset: tambah, ubah nama, hapus (= arsip). Default: Tunai, Bank, Kartu.
- Transaksi lama sebelum fitur ini tetap tanpa aset; boleh diisi saat diedit.
- Import Excel memetakan kolom `Aset` per nama (dibuat jika belum ada).
- Belum ada saldo per aset maupun transfer antar aset.
- Supabase: tabel `assets` + kolom `transactions.asset_id` (migrasi `supabase/002_assets.sql`).

### 4.12 Pengingat push

- Pengaturan → **Pengingat 20.00 WIB** (default mati, per perangkat).
- Tiap 20.00 WIB server mengirim push jika hari ini (WIB) belum ada transaksi yang **dicatat** (created_at hari ini, tanggal transaksi bebas).
- Transaksi yang belum tersinkron tidak terlihat server, jadi pengingat tetap bisa muncul.
- iPhone: hanya di aplikasi yang dipasang ke layar utama (iOS 16.4+). Logout menghentikan pengingat di perangkat itu.
- Saat switch ON ada tombol **Test Notif**: server langsung mengirim 1 push ke perangkat milik pengguna yang login.
- Supabase: tabel `push_subscriptions` (004), Edge Function `daily-reminder`, jadwal pg_cron (005).

## 5. Model Data

Semua id adalah UUID yang dibuat di klien (agar bisa dibuat offline).

**categories**

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | Fase 2, FK ke auth.users |
| name | text | |
| type | `income` \| `expense` | |
| archived_at | timestamptz null | terisi = diarsipkan |
| created_at | timestamptz | |
| updated_at | timestamptz | dasar LWW |

**transactions**

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | Fase 2 |
| type | `income` \| `expense` | harus sama dengan jenis kategori |
| amount | bigint | > 0, dalam Rupiah |
| category_id | uuid | FK categories |
| date | date | `YYYY-MM-DD`, tanggal lokal |
| note | text null | |
| created_at | timestamptz | |
| updated_at | timestamptz | dasar LWW |
| deleted_at | timestamptz null | soft delete |

**Lokal saja:** penanda perubahan belum tersinkron per baris, dan cursor sinkron terakhir.

**Catatan desain sinkron (Fase 2):**
- Server hanya menerima upsert jika `updated_at` yang masuk lebih baru dari yang tersimpan.
- Pull memakai cursor waktu dari server (bukan jam perangkat) agar tidak terganggu jam HP yang meleset.
- Kategori default memakai id tetap (deterministik) supaya perangkat kedua tidak membuat duplikat.
- RLS Supabase: setiap baris hanya bisa dibaca/ditulis oleh `user_id` pemiliknya.

## 6. Stack

React + Vite + TypeScript, Tailwind CSS, vite-plugin-pwa, Dexie (IndexedDB), Recharts, Supabase (Auth + Postgres), deploy ke Vercel.

## 7. Rencana Rilis

### Fase 1 — Lokal penuh
Semua fitur 4.1–4.4, 4.6, tema di 4.5, PWA installable, deploy ke Vercel. Tanpa login; data hanya di perangkat.

**Selesai jika:**
- [ ] Bisa install ke Home Screen iPhone dan terbuka fullscreen dengan nama & ikon "My Finote".
- [ ] App terbuka dan bisa mencatat transaksi dalam mode pesawat.
- [ ] Tambah/edit/hapus transaksi berjalan; ringkasan bulan terhitung benar.
- [ ] Kategori bisa ditambah, diubah, diarsipkan; transaksi lama tetap menampilkan kategori arsip.
- [ ] Laporan per kategori sesuai data.
- [ ] Switch tema di header berfungsi (default ikut sistem).
- [ ] Di browser desktop, tampilan terkunci max 480px di tengah.

### Fase 2 — Login & Sinkron
Pemilik membuat project Supabase (panduan + file SQL schema & RLS disediakan), lalu ditambahkan 4.7, 4.8, dan bagian sinkron/logout di 4.5.

**Selesai jika:**
- [ ] Login email+password berhasil; signup publik tidak mungkin.
- [ ] Transaksi dibuat offline di iPhone muncul di browser laptop setelah iPhone online & app dibuka.
- [ ] Edit di dua perangkat → versi dengan `updated_at` terbaru yang menang.
- [ ] Hapus di satu perangkat → hilang di perangkat lain.
- [ ] Data Fase 1 terunggah saat login pertama, tanpa kategori default ganda.
- [ ] Logout dengan perubahan tertunda memunculkan peringatan.

## 8. Testing

- Vitest untuk logika berisiko: merge sinkron (LWW + soft delete), perhitungan ringkasan bulanan, format/parse Rupiah.
- UI dites manual di iPhone (Safari & PWA terinstal) dan browser desktop.

## 9. Di Luar Cakupan v1

Multi-user, saldo per aset & transfer antar aset, saldo kumulatif, budget & peringatan, export, pencarian/filter, foto struk, tag, metode bayar, multi-currency, periode gajian kustom, lupa password, notifikasi push, layout desktop.
