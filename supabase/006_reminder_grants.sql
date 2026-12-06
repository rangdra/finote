-- My Finote — migrasi 006: izin untuk Edge Function daily-reminder (pakai service_role).
-- Proyek ini tidak memberi grant otomatis ke tabel baru, jadi service_role perlu izin eksplisit.

grant select, delete on public.push_subscriptions to service_role;
grant select on public.transactions to service_role;
