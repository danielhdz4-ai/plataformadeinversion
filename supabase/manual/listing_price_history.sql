-- Historial de precios por anuncio (detección de bajadas) — Radar Inversión
-- Pega este bloque completo en el SQL Editor del proyecto bwxyskymbgyaidhubhnt.

create table if not exists public.listing_price_history (
  id bigserial primary key,
  listing_id uuid not null references public.listings (id) on delete cascade,
  price numeric not null,
  recorded_at timestamptz not null default now()
);

create index if not exists listing_price_history_listing_idx
  on public.listing_price_history (listing_id, recorded_at desc);

-- Comparaciones de igualdad usan el índice por defecto; listOrdering pide el compuesto.
create index if not exists listing_price_history_created_idx
  on public.listing_price_history (recorded_at desc);

alter table public.listing_price_history enable row level security;

drop policy if exists "price history readable by app users" on public.listing_price_history;
create policy "price history readable by app users"
  on public.listing_price_history for select
  to authenticated, anon
  using (true);

grant select on public.listing_price_history to authenticated, anon, service_role;
grant insert, update, delete on public.listing_price_history to service_role;

-- Último cambio de precio por anuncio (para tarjetas, sin N+1 desde la app).
create or replace function public.listing_price_drops(p_listing_ids uuid[])
returns table (
  listing_id uuid,
  price_previous numeric,
  price_current numeric,
  dropped_pct numeric,
  previous_at timestamptz
)
language sql stable security definer set search_path = public as $$
  with ranked as (
    select
      h.listing_id,
      h.price,
      h.recorded_at,
      row_number() over (partition by h.listing_id order by h.recorded_at desc, h.id desc) as rn
    from public.listing_price_history h
    where h.listing_id = any(p_listing_ids)
  ),
  latest as (select * from ranked where rn = 1),
  prev as (select * from ranked where rn = 2)
  select
    l.listing_id,
    round(p.price, 0) as price_previous,
    round(l.price, 0) as price_current,
    round(((p.price - l.price) / nullif(p.price, 0)) * 100, 1) as dropped_pct,
    p.recorded_at as previous_at
  from latest l
  join prev p on p.listing_id = l.listing_id
  where p.price > l.price
$$;

grant execute on function public.listing_price_drops(uuid[]) to authenticated, anon, service_role;

-- Siembra inicial: primer punto de historial para anuncios que aún no lo tienen.
insert into public.listing_price_history (listing_id, price, recorded_at)
select l.id, l.price, coalesce(l.scraped_at, now())
from public.listings l
where l.status = 'active'
  and l.price > 0
  and not exists (select 1 from public.listing_price_history h where h.listing_id = l.id);

analyze public.listing_price_history;

-- Índice para el ranking precalculado (feed ordenado por score).
create index if not exists listings_opportunity_rank_idx
  on public.listings (is_opportunity, opportunity_score desc nulls last, price asc)
  where operation = 'sale' and status = 'active';
