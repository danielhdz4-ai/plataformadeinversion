-- ============================================================================
-- Referencia de ALQUILER por código postal, calculada con inventario real.
-- Solo necesita `listings` (cp_centroids no existe en este proyecto).
-- Idempotente.
-- ============================================================================

create or replace function public.rent_price_by_postal()
returns table (
  postal_code text,
  rent_per_m2_month numeric,
  listings_count int,
  source text
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with rent_rows as (
    select
      r.postal_code,
      r.price / r.sqm as m2_price
    from public.listings r
    where r.operation = 'rent'
      and r.status in ('active', 'demo')
      and r.price between 150 and 15000
      and r.sqm is not null
      and r.sqm between 20 and 600
      and r.price / r.sqm between 3 and 60
      and r.postal_code ~ '^[0-9]{5}$'
  )
  select
    rr.postal_code,
    round(percentile_cont(0.5) within group (order by rr.m2_price)::numeric, 2) as rent_per_m2_month,
    count(*)::int as listings_count,
    'actual'::text as source
  from rent_rows rr
  group by rr.postal_code
  having count(*) >= 3
$$;

grant execute on function public.rent_price_by_postal to authenticated, service_role, anon;

create or replace function public.rent_reference_for_cp(p_postal_code text, p_sqm numeric)
returns table (
  rent_monthly numeric,
  rent_per_m2_month numeric,
  listings_count int,
  source text
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select
    round(r.rent_per_m2_month * p_sqm, 0) as rent_monthly,
    r.rent_per_m2_month,
    r.listings_count,
    r.source
  from public.rent_price_by_postal() r
  where r.postal_code = p_postal_code
    and p_sqm between 20 and 600
  limit 1
$$;

grant execute on function public.rent_reference_for_cp to authenticated, service_role, anon;

analyze public.listings;

-- Verificación:
-- select count(*) as cps, sum(listings_count) as anuncios from public.rent_price_by_postal();
