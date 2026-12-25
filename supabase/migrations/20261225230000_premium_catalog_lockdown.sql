-- BLOQUE 1: datos premium no legibles vía PostgREST con anon/authenticated.
-- La app lee catálogo con service_role en rutas API / server components.

-- Tablas con datos de pago / scraping
revoke all on table public.listings from anon, authenticated;
revoke all on table public.listing_investment from anon, authenticated;
revoke all on table public.listing_analysis from anon, authenticated;
revoke all on table public.listing_enrichment from anon, authenticated;
revoke all on table public.feed_showcase from anon, authenticated;
revoke all on table public.feed_showcase_meta from anon, authenticated;

grant all on table public.listings to service_role;
grant all on table public.listing_investment to service_role;
grant all on table public.listing_analysis to service_role;
grant all on table public.listing_enrichment to service_role;
grant all on table public.feed_showcase to service_role;
grant all on table public.feed_showcase_meta to service_role;

drop policy if exists listings_read on public.listings;
drop policy if exists listings_read_anon on public.listings;
drop policy if exists listing_investment_read on public.listing_investment;
drop policy if exists listing_investment_read_anon on public.listing_investment;
drop policy if exists listing_analysis_read on public.listing_analysis;
drop policy if exists listing_enrichment_read on public.listing_enrichment;
drop policy if exists feed_showcase_read on public.feed_showcase;
drop policy if exists feed_showcase_meta_read on public.feed_showcase_meta;

-- KPIs agregados públicos (sin URLs ni filas de anuncio)
-- catalog_stats_snapshot ya tiene grant select a anon/authenticated

-- RPC que exponen filas de listings/investment: solo service_role
revoke all on function public.map_listings_in_bbox(
  double precision, double precision, double precision, double precision, integer, text
) from anon, authenticated;

revoke all on function public.listings_for_postal_code(
  text, double precision, double precision, double precision, integer, text
) from anon, authenticated;

revoke all on function public.listings_pins_by_ids(uuid[]) from anon, authenticated;

revoke all on function public.listings_in_polygon(text) from anon, authenticated;
revoke all on function public.listings_in_polygon_page(text, int, int) from anon, authenticated;
revoke all on function public.listings_in_polygon_count(text) from anon, authenticated;

revoke all on function public.roi_heatmap_by_cp_in_bbox(
  double precision, double precision, double precision, double precision, integer, integer
) from anon, authenticated;

revoke all on function public.rent_comparables_near(uuid, double precision, integer, integer)
  from anon, authenticated;

revoke all on function public.tag_listings_postal_code(text, double precision, double precision, double precision)
  from anon, authenticated;

do $$
begin
  if to_regprocedure('public.listing_price_drops(uuid[])') is not null then
    execute 'revoke all on function public.listing_price_drops(uuid[]) from anon, authenticated';
    execute 'grant execute on function public.listing_price_drops(uuid[]) to service_role';
  end if;
end $$;

grant execute on function public.map_listings_in_bbox(
  double precision, double precision, double precision, double precision, integer, text
) to service_role;

grant execute on function public.listings_for_postal_code(
  text, double precision, double precision, double precision, integer, text
) to service_role;

grant execute on function public.listings_pins_by_ids(uuid[]) to service_role;

grant execute on function public.listings_in_polygon(text) to service_role;
grant execute on function public.listings_in_polygon_page(text, int, int) to service_role;
grant execute on function public.listings_in_polygon_count(text) to service_role;

grant execute on function public.roi_heatmap_by_cp_in_bbox(
  double precision, double precision, double precision, double precision, integer, integer
) to service_role;

grant execute on function public.rent_comparables_near(uuid, double precision, integer, integer)
  to service_role;

grant execute on function public.tag_listings_postal_code(text, double precision, double precision, double precision)
  to service_role;

-- Mapa: sin source_url en la firma RPC (el bundle no debe poder pedirla por REST aunque se re-exponga)
create or replace function public.map_listings_in_bbox(
  min_lng double precision,
  min_lat double precision,
  max_lng double precision,
  max_lat double precision,
  max_rows int default 200,
  portal_filter text default null
)
returns table (
  id uuid,
  price numeric,
  roi_gross numeric,
  lng double precision,
  lat double precision,
  geocode_quality int,
  rent_confidence text,
  source_portal text,
  title text,
  city text,
  thumbnail_url text,
  bedrooms int,
  bathrooms int,
  sqm numeric,
  property_kind text,
  scraped_at timestamptz,
  is_opportunity boolean,
  opportunity_score int,
  rent_est numeric,
  comparables_count int
)
language sql
stable
security definer
set search_path = public, extensions
set statement_timeout = '6s'
set max_parallel_workers_per_gather = 0
as $$
  select
    l.id,
    l.price,
    case
      when l.price > 0 and coalesce(li.rent_est, 0) > 0
        then round(((li.rent_est * 12) / l.price * 100)::numeric, 3)
      else li.roi_gross
    end as roi_gross,
    extensions.st_x(l.geom::geometry) as lng,
    extensions.st_y(l.geom::geometry) as lat,
    l.geocode_quality,
    li.rent_confidence,
    l.source_portal,
    l.title,
    l.city,
    l.thumbnail_url,
    l.bedrooms,
    l.bathrooms,
    l.sqm,
    l.property_kind,
    l.scraped_at,
    l.is_opportunity,
    l.opportunity_score::int,
    li.rent_est,
    coalesce(li.comparables_count, 0)
  from public.listings l
  left join public.listing_investment li on li.listing_id = l.id
  where l.geom is not null
    and l.operation = 'sale'
    and l.status = 'active'
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and (portal_filter is null or l.source_portal = portal_filter)
    and l.geom && extensions.st_makeenvelope(min_lng, min_lat, max_lng, max_lat, 4326)
    and extensions.st_intersects(
      l.geom::geometry,
      extensions.st_makeenvelope(min_lng, min_lat, max_lng, max_lat, 4326)
    )
  order by 3 desc nulls last
  limit greatest(1, least(coalesce(max_rows, 200), 400));
$$;

grant execute on function public.map_listings_in_bbox(
  double precision, double precision, double precision, double precision, integer, text
) to service_role;

-- Datos de usuario: mantener CRUD con RLS (no revocar)
grant select, insert, update, delete on table public.scans to authenticated;
grant select, insert, update, delete on table public.scan_results to authenticated;
grant select, insert, update, delete on table public.saved_deals to authenticated;
grant select, insert, update, delete on table public.alert_subscriptions to authenticated;
grant select, update on table public.profiles to authenticated;