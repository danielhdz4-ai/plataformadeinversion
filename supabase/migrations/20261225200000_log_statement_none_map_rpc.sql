-- log_statement ya en ddl en prod: bajar a none reduce Log ingestion.
alter database postgres set log_statement to 'none';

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
  source_url text,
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
    l.source_url,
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
) to authenticated, service_role, anon;