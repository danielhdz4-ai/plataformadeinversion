-- Mapa por CP: una sola RPC con metadatos de ficha (evita 4+ round-trips PostgREST).
create or replace function public.listings_for_postal_code_map(
  p_cp text,
  p_lng double precision,
  p_lat double precision,
  p_radius_m double precision default 2800,
  max_rows int default 500,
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
  postal_code text,
  in_cp boolean,
  title text,
  property_kind text,
  source_url text,
  city text,
  thumbnail_url text,
  bedrooms int,
  bathrooms int,
  sqm numeric,
  scraped_at timestamptz,
  rent_est numeric,
  comparables_count int
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with center as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::geography as g
  )
  select
    l.id,
    l.price,
    li.roi_gross,
    extensions.st_x(l.geom::geometry)::double precision as lng,
    extensions.st_y(l.geom::geometry)::double precision as lat,
    l.geocode_quality,
    li.rent_confidence,
    l.source_portal,
    l.postal_code,
    (l.postal_code = p_cp) as in_cp,
    l.title,
    l.property_kind,
    l.source_url,
    l.city,
    l.thumbnail_url,
    l.bedrooms,
    l.bathrooms,
    l.sqm,
    l.scraped_at,
    li.rent_est,
    li.comparables_count
  from public.listings l
  cross join center c
  left join public.listing_investment li on li.listing_id = l.id
  where l.status in ('active', 'demo')
    and l.operation = 'sale'
    and l.geom is not null
    and coalesce(l.property_kind, '') not in (
      'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
    )
    and (portal_filter is null or l.source_portal = portal_filter)
    and (
      l.postal_code = p_cp
      or extensions.st_dwithin(l.geom, c.g, p_radius_m)
    )
  order by
    (l.postal_code = p_cp) desc,
    li.roi_gross desc nulls last,
    l.price asc
  limit greatest(1, least(max_rows, 2000));
$$;

create index if not exists listings_active_sale_postal_scraped_idx
  on public.listings (postal_code, scraped_at desc)
  where status = 'active' and operation = 'sale';

revoke all on function public.listings_for_postal_code_map(
  text, double precision, double precision, double precision, int, text
) from public;

grant execute on function public.listings_for_postal_code_map(
  text, double precision, double precision, double precision, int, text
) to authenticated, service_role;