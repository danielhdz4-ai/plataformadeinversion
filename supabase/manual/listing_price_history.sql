-- HISTÓRICO DE PRECIOS POR ANUNCIO
-- Necesario para detectar "bajada de precio verificada" (price_drop_pct / price_previous).
-- Pega este bloque completo en el SQL Editor de Supabase (idempotente).

create table if not exists public.listing_price_history (
  id bigserial primary key,
  listing_id uuid not null references public.listings (id) on delete cascade,
  price numeric not null,
  recorded_at timestamptz not null default now()
);

create index if not exists listing_price_history_listing_idx
  on public.listing_price_history (listing_id, recorded_at desc);

alter table public.listing_price_history enable row level security;

drop policy if exists "price history service only" on public.listing_price_history;
create policy "price history service only" on public.listing_price_history
  for all to service_role using (true) with check (true);

-- Solo un punto por anuncio y día (idempotente en múltiples pasadas de scraper).
-- Nota: la expresión `recorded_at::date` no es IMMUTABLE (depende de la zona horaria
-- de la sesión), por eso usamos una columna generada y el índice va sobre ella.
alter table public.listing_price_history
  add column if not exists recorded_day date generated always as ((recorded_at at time zone 'UTC')::date) stored;

create unique index if not exists listing_price_history_daily_idx
  on public.listing_price_history (listing_id, recorded_day);

-- RPC: dos últimos precios por anuncio → % de bajada verificada.
create or replace function public.listing_price_drops(p_listing_ids uuid[])
returns table (listing_id uuid, price_previous numeric, dropped_pct numeric)
language sql stable security definer set search_path = public as $$
  with ranked as (
    select
      h.listing_id,
      h.price,
      row_number() over (partition by h.listing_id order by h.recorded_at desc, h.id desc) as rn
    from public.listing_price_history h
    where h.listing_id = any(p_listing_ids)
  ),
  last2 as (
    select
      listing_id,
      max(case when rn = 1 then price end) as current_price,
      max(case when rn = 2 then price end) as previous_price
    from ranked
    where rn <= 2
    group by listing_id
  )
  select
    listing_id,
    previous_price::numeric,
    round(((previous_price - current_price) / nullif(previous_price, 0)) * 100, 2)::numeric
  from last2
  where previous_price is not null and previous_price > current_price;
$$;

grant execute on function public.listing_price_drops(uuid[]) to authenticated, anon;

-- Precalcula bajadas ya conocidas +limpia las obsoletas.
alter table public.listings add column if not exists price_drop_pct numeric;
alter table public.listings add column if not exists price_previous numeric;

with ranked as (
  select h.listing_id, h.price,
    row_number() over (partition by h.listing_id order by h.recorded_at desc, h.id desc) as rn
  from public.listing_price_history h
),
last2 as (
  select listing_id,
    max(case when rn = 1 then price end) as current_price,
    max(case when rn = 2 then price end) as previous_price
  from ranked where rn <= 2 group by listing_id
)
update public.listings l
set price_previous = round(s.previous_price, 0),
    price_drop_pct = round(((s.previous_price - s.current_price) / nullif(s.previous_price, 0)) * 100, 1)
from last2 s
where l.id = s.listing_id and s.previous_price is not null and s.previous_price > s.current_price;

update public.listings l
set price_previous = null, price_drop_pct = null
where l.price_drop_pct is not null
  and not exists (select 1 from public.listing_price_history h where h.listing_id = l.id);
