-- PRECÁLCULO DE BAJADA DE PRECIO EN EL ANUNCIO
-- Ejecutar tras supabase/manual/listing_price_history.sql.
-- Actualiza price_drop_pct / price_previous desde el histórico y deja el feed sin consultas extra.

alter table public.listings add column if not exists price_drop_pct numeric;
alter table public.listings add column if not exists price_previous numeric;

with ranked as (
  select
    h.listing_id,
    h.price,
    h.recorded_at,
    row_number() over (partition by h.listing_id order by h.recorded_at desc, h.id desc) as rn
  from public.listing_price_history h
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
update public.listings l
set
  price_previous = round(s.previous_price, 0),
  price_drop_pct = round(((s.previous_price - s.current_price) / nullif(s.previous_price, 0)) * 100, 1)
from last2 s
where l.id = s.listing_id
  and s.previous_price is not null
  and s.previous_price > s.current_price;

-- Limpia bajadas obsoletas (precio recuperado o historial < 2 puntos).
update public.listings l
set price_previous = null, price_drop_pct = null
where l.price_drop_pct is not null
  and not exists (
    select 1 from public.listing_price_history h where h.listing_id = l.id
  );

create index if not exists listings_opportunity_rank_idx
  on public.listings (is_opportunity, opportunity_score desc nulls last, price asc)
  where operation = 'sale' and status = 'active';

create index if not exists listings_price_drop_idx
  on public.listings (price_drop_pct desc nulls last)
  where operation = 'sale' and status = 'active' and price_drop_pct is not null;
