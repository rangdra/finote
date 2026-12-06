-- My Finote — jadwal pengingat: panggil Edge Function daily-reminder tiap 20.00 WIB (= 13.00 UTC).
-- Jalankan SETELAH Edge Function daily-reminder ter-deploy dan secret CRON_SECRET diisi.
-- Ganti <CRON_SECRET> dengan nilai yang sama seperti secret di Edge Function. JANGAN commit nilai aslinya.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'daily-reminder',
  '0 13 * * *',
  $$
  select net.http_post(
    url := 'https://mycdpkyppxwscetvwvwg.supabase.co/functions/v1/daily-reminder',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'),
    body := '{}'::jsonb
  )
  $$
);
