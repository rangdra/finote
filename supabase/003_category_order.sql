-- My Finote — migrasi 003: urutan kategori (Master → panah naik/turun).
-- Jalankan sekali SETELAH 002_assets.sql: SQL Editor → New query → paste → Run.
-- Wajib sebelum mengubah urutan kategori, kalau tidak sinkron gagal ("column sort_order").

-- null = belum pernah diurutkan (tampil di akhir, urut created_at)
alter table public.categories add column sort_order integer;
