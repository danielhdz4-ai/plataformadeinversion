-- Feed precalculado (top N ya ordenado: verificados G2 primero) + índices mapa/health.
-- Sirve /api/opportunities sin el bucle de 80 páginas sobre listings.

alter table public.listings add column if not exists price_drop_pct numeric;
alter table public.listings add column if not exists price_previous numeric;

create table if not exists public.feed_showcase (
  rank int primary key,
  listing_id uuid not null unique references public.listings(id) on delete cascade,
  verified boolean not null default false,
  score int,
  engine_score int,
  discount_pct numeric,
  valuation_mid numeric,
  roi_gross numeric,
  rent_est numeric,
  rent_confidence text,
  comparables_count int,
  data_confidence text,
  score_version text,
  needs_review boolean not null default false,
  title text,
  price numeric not null,
  sqm numeric,
  city text,
  postal_code text,
  source_portal text,
  source_url text,
  thumbnail_url text,
  bedrooms int,
  bathrooms int,
  scraped_at timestamptz,
  property_kind text,
  price_drop_pct numeric,
  price_previous numeric,
  lng double precision,
  lat double precision,
  refreshed_at timestamptz not null default now()
);

create index if not exists feed_showcase_verified_rank_idx
  on public.feed_showcase (verified desc, engine_score desc nulls last, rank);

create table if not exists public.feed_showcase_meta (
  id int primary key default 1 check (id = 1),
  listable_count int,
  showcase_count int,
  verified_count int,
  listings_count int,
  refreshed_at timestamptz
);

insert into public.feed_showcase_meta (id, listable_count, showcase_count, verified_count, listings_count, refreshed_at)
values (1, 0, 0, 0, 0, now())
on conflict (id) do nothing;

alter table public.feed_showcase enable row level security;
alter table public.feed_showcase_meta enable row level security;

drop policy if exists feed_showcase_read on public.feed_showcase;
create policy feed_showcase_read on public.feed_showcase
  for select to authenticated, anon using (true);

drop policy if exists feed_showcase_meta_read on public.feed_showcase_meta;
create policy feed_showcase_meta_read on public.feed_showcase_meta
  for select to authenticated, anon using (true);

grant select on public.feed_showcase to authenticated, anon, service_role;
grant select on public.feed_showcase_meta to authenticated, anon, service_role;
grant all on public.feed_showcase to service_role;
grant all on public.feed_showcase_meta to service_role;

-- Índices de lectura (feed listable + mapa bbox).
create index if not exists listings_feed_listable_verified_score_idx
  on public.listings (
    opportunity_discount_verified desc nulls last,
    opportunity_score desc nulls last,
    id desc
  )
  where status = 'active'
    and operation = 'sale'
    and is_listable = true;

create index if not exists listings_map_active_sale_gix
  on public.listings using gist (geom)
  where status = 'active'
    and operation = 'sale'
    and geom is not null;

create index if not exists listing_analysis_verified_rank_idx
  on public.listing_analysis (score_for_ranking desc nulls last)
  where discount_verified is true
    and coalesce(needs_review, false) is false;

-- Foto: relleno conservador desde enrichment.raw si el anuncio no tiene thumbnail.
update public.listings l
set thumbnail_url = x.thumb
from (
  select
    e.listing_id,
    coalesce(
      nullif(e.raw->>'thumbnail', ''),
      nullif(e.raw->>'thumbnail_url', ''),
      nullif(e.raw->>'image', ''),
      nullif(e.raw->'images'->>0, ''),
      nullif(e.raw->'photos'->>0, '')
    ) as thumb
  from public.listing_enrichment e
) x
where x.listing_id = l.id
  and l.status = 'active'
  and l.operation = 'sale'
  and (l.thumbnail_url is null or length(trim(l.thumbnail_url)) < 8)
  and x.thumb is not null
  and length(trim(x.thumb)) >= 8
  and x.thumb ~* '^https?://';

create or replace function public.refresh_feed_showcase()
returns int
language plpgsql
security definer
set search_path = public, extensions
set statement_timeout = '60s'
as $$
declare
  n int;
  listable_n int;
  verified_n int;
  listings_n int;
begin
  select count(*)::int into listable_n
  from public.listings
  where status = 'active'
    and operation = 'sale'
    and is_listable = true;

  select count(*)::int into listings_n
  from public.listings
  where status = 'active';

  truncate public.feed_showcase;

  insert into public.feed_showcase (
    rank, listing_id, verified, score, engine_score, discount_pct, valuation_mid,
    roi_gross, rent_est, rent_confidence, comparables_count, data_confidence,
    score_version, needs_review, title, price, sqm, city, postal_code,
    source_portal, source_url, thumbnail_url, bedrooms, bathrooms, scraped_at,
    property_kind, price_drop_pct, price_previous, lng, lat, refreshed_at
  )
  with base as (
    select
      l.id,
      (
        coalesce(a.discount_verified, l.opportunity_discount_verified, false) is true
        and coalesce(a.engine_version, l.opportunity_engine_version, '') = 'v2-shadow-0.4.2'
        and upper(coalesce(a.data_confidence, l.opportunity_data_confidence, '')) in ('A', 'B')
        and coalesce(a.needs_review, l.opportunity_needs_review, false) is false
      ) as verified,
      coalesce(a.score_for_ranking, a.score_adjusted, a.score, l.opportunity_score)::int as engine_score,
      coalesce(a.discount_conservative_pct, a.discount_mid_pct, l.opportunity_discount_pct) as discount_pct,
      coalesce(a.valuation_mid, l.opportunity_valuation_mid) as valuation_mid,
      case
        when l.price > 0 and coalesce(li.rent_est, 0) > 0
          then round(((li.rent_est * 12) / l.price * 100)::numeric, 2)
        else li.roi_gross
      end as roi_gross,
      li.rent_est,
      li.rent_confidence,
      coalesce(li.comparables_count, 0) as comparables_count,
      coalesce(a.data_confidence, l.opportunity_data_confidence) as data_confidence,
      coalesce(a.engine_version, l.opportunity_engine_version) as score_version,
      coalesce(a.needs_review, l.opportunity_needs_review, false) as needs_review,
      l.title,
      l.price,
      l.sqm,
      l.city,
      l.postal_code,
      l.source_portal,
      l.source_url,
      l.thumbnail_url,
      l.bedrooms,
      l.bathrooms,
      l.scraped_at,
      l.property_kind,
      l.price_drop_pct,
      l.price_previous,
      extensions.st_x(l.geom::geometry) as lng,
      extensions.st_y(l.geom::geometry) as lat
    from public.listings l
    join public.listing_investment li on li.listing_id = l.id
    left join public.listing_analysis a
      on a.listing_id = l.id
     and a.engine_version = 'v2-shadow-0.4.2'
    where l.status = 'active'
      and l.operation = 'sale'
      and l.is_listable = true
      and coalesce(l.source_portal, '') <> ''
      and lower(trim(l.source_portal)) <> 'demo'
      and l.price >= 25000
      and l.price <= 600000
      and coalesce(l.sqm, 0) >= 30
      and l.thumbnail_url is not null
      and length(trim(l.thumbnail_url)) >= 8
      and coalesce(l.property_kind, '') not in (
        'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
      )
      and l.scraped_at >= now() - interval '60 days'
      and coalesce(li.rent_est, 0) >= 150
      -- Tope 7,8 % heurístico: fuera del escaparate salvo G2 verificado o comps reales.
      and not (
        abs(coalesce(li.rent_est, 0) - round(l.price * 0.0065)) <= 2
        and coalesce(li.comparables_count, 0) < 3
        and not (
          coalesce(a.discount_verified, false) is true
          and upper(coalesce(a.data_confidence, '')) in ('A', 'B')
          and coalesce(a.needs_review, false) is false
        )
      )
  ),
  numbered as (
    select
      b.*,
      row_number() over (
        partition by lower(coalesce(b.source_portal, 'unknown'))
        order by b.verified desc, b.engine_score desc nulls last, b.discount_pct desc nulls last, b.id desc
      ) as portal_rn,
      row_number() over (
        partition by lower(coalesce(b.city, 'unknown'))
        order by b.verified desc, b.engine_score desc nulls last, b.id desc
      ) as city_rn
    from base b
  ),
  filtered as (
    select *
    from numbered
    where city_rn <= 40
      and (
        (lower(coalesce(source_portal, '')) = 'kelify' and portal_rn <= 176)
        or (lower(coalesce(source_portal, '')) <> 'kelify' and portal_rn <= 224)
      )
  ),
  ordered as (
    select
      row_number() over (
        order by verified desc, engine_score desc nulls last, discount_pct desc nulls last, id desc
      )::int as rank,
      *
    from filtered
  )
  select
    o.rank,
    o.id,
    o.verified,
    case
      when o.verified then o.engine_score
      when o.engine_score is null then null
      else least(o.engine_score, 69)
    end as score,
    o.engine_score,
    o.discount_pct,
    o.valuation_mid,
    o.roi_gross,
    o.rent_est,
    o.rent_confidence,
    o.comparables_count,
    o.data_confidence,
    o.score_version,
    o.needs_review,
    o.title,
    o.price,
    o.sqm,
    o.city,
    o.postal_code,
    o.source_portal,
    o.source_url,
    o.thumbnail_url,
    o.bedrooms,
    o.bathrooms,
    o.scraped_at,
    o.property_kind,
    o.price_drop_pct,
    o.price_previous,
    o.lng,
    o.lat,
    now()
  from ordered o
  where o.rank <= 800;

  get diagnostics n = row_count;

  select count(*)::int into verified_n from public.feed_showcase where verified is true;

  insert into public.feed_showcase_meta (id, listable_count, showcase_count, verified_count, listings_count, refreshed_at)
  values (1, listable_n, n, verified_n, listings_n, now())
  on conflict (id) do update set
    listable_count = excluded.listable_count,
    showcase_count = excluded.showcase_count,
    verified_count = excluded.verified_count,
    listings_count = excluded.listings_count,
    refreshed_at = excluded.refreshed_at;

  return n;
end;
$$;

grant execute on function public.refresh_feed_showcase() to service_role;

-- Mapa: una sola RPC con columnas de tarjeta (evita el segundo SELECT por ids).
drop function if exists public.map_listings_in_bbox(double precision, double precision, double precision, double precision, integer);
drop function if exists public.map_listings_in_bbox(double precision, double precision, double precision, double precision, integer, text);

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
set statement_timeout = '8s'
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

-- Asegura RPC espacial 4 args (health: spatialRpcReady).
create or replace function public.rent_comparables_near(
  p_listing_id uuid,
  max_m double precision default 800,
  lim int default 12,
  fresh_days int default 7
)
returns table (
  id uuid,
  title text,
  price numeric,
  sqm numeric,
  bedrooms int,
  distance_m double precision
)
language sql
stable
as $$
  with origin as (
    select l.geom, l.bedrooms as origin_bedrooms, coalesce(l.geocode_quality, 4) as origin_quality
    from public.listings l
    where l.id = p_listing_id
      and l.geom is not null
  ),
  fresh_cutoff as (
    select now() - make_interval(days => greatest(1, least(coalesce(fresh_days, 7), 30))) as ts
  ),
  candidates as (
    select
      r.id,
      r.title,
      r.price,
      r.sqm,
      r.bedrooms,
      st_distance(o.geom::geography, r.geom::geography) as distance_m,
      abs(coalesce(r.bedrooms, 2) - coalesce(o.origin_bedrooms, 2)) as bed_gap
    from origin o
    cross join fresh_cutoff fc
    join public.listings r
      on r.operation = 'rent'
     and r.status in ('active', 'demo')
     and r.geom is not null
     and r.id <> p_listing_id
     and r.price >= 150
     and r.price <= 15000
     and coalesce(r.last_seen_at, r.scraped_at) >= fc.ts
     and st_dwithin(o.geom::geography, r.geom::geography, max_m)
     and (
       r.geocode_quality is null
       or r.geocode_quality <= 4
       or o.origin_quality >= 5
     )
  )
  select c.id, c.title, c.price, c.sqm, c.bedrooms, c.distance_m
  from candidates c
  order by
    (c.bed_gap >= 2) asc,
    c.bed_gap asc,
    c.distance_m asc
  limit lim;
$$;

grant execute on function public.rent_comparables_near(uuid, double precision, int, int)
  to authenticated, service_role, anon;
