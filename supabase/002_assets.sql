-- My Finote — migrasi 002: master Aset + kolom transactions.asset_id.
-- Jalankan sekali SETELAH schema.sql: SQL Editor → New query → paste → Run.
-- Wajib dijalankan sebelum versi aplikasi dengan fitur Aset dipakai, kalau tidak sinkron akan gagal.

create table public.assets (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id uuid not null,
  name text not null,
  archived_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  server_updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create index on public.assets (user_id, server_updated_at);

create trigger assets_lww before insert or update on public.assets
  for each row execute function public.lww();

alter table public.assets enable row level security;
create policy own_rows on public.assets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.assets from anon, authenticated;
grant select, insert, update on public.assets to authenticated;

-- null = transaksi lama sebelum fitur aset (FK MATCH SIMPLE: null tidak dicek)
alter table public.transactions add column asset_id uuid;
alter table public.transactions
  add constraint transactions_asset_fk foreign key (user_id, asset_id) references public.assets (user_id, id);
