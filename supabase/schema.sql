-- My Finote — schema + RLS. Jalankan sekali di Supabase: SQL Editor → New query → paste → Run.

create table public.categories (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id uuid not null,
  name text not null,
  type text not null check (type in ('income', 'expense')),
  archived_at timestamptz,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  server_updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table public.transactions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id uuid not null,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0),
  category_id uuid not null,
  date date not null,
  note text not null default '',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);

create index on public.categories (user_id, server_updated_at);
create index on public.transactions (user_id, server_updated_at);

-- Last-write-wins: update yang updated_at-nya tidak lebih baru diabaikan.
-- server_updated_at = jam server, dipakai klien sebagai cursor pull.
create function public.lww() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated_at <= old.updated_at then
    return null;
  end if;
  new.server_updated_at := clock_timestamp();
  return new;
end $$;

create trigger categories_lww before insert or update on public.categories
  for each row execute function public.lww();
create trigger transactions_lww before insert or update on public.transactions
  for each row execute function public.lww();

-- RLS: tiap baris hanya milik user_id-nya. Tidak ada DELETE (pakai soft delete).
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

create policy own_rows on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.categories, public.transactions from anon, authenticated;
grant select, insert, update on public.categories, public.transactions to authenticated;
