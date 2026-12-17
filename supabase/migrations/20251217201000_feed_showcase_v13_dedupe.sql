-- Feed showcase v12: top 100 por calidad real con desempate rico (7 scores distintos en
-- top 100 → más diferenciación). Orden: verificado → score → ROI real (mayor mejor) →
-- descuento → €/m² (menor mejor) → id. Sin tope por portal; tope 20 por ciudad en top100.
-- Resto 101+: mismo orden, sin tope por ciudad, sin huecos.

create or replace function public.refresh_feed_showcase()
returns int
language plpgsql
security definer
set search_path = public, extensions
set statement_timeout = '120s'
as $$
declare
  n int;
  listable_n int;
  verified_n int;
  listings_n int;
  target_n int := 10000;
begin
  select count(*)::int into listable_n
  from public.listings
  where status = 'active' and operation = 'sale' and is_listable = true;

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
  with cleaned as (
    select
      l.id, l.title, l.price, l.sqm, l.city, l.postal_code, l.source_portal,
      l.source_url, l.thumbnail_url, l.bedrooms, l.bathrooms, l.scraped_at,
      l.property_kind, l.price_drop_pct, l.price_previous,
      extensions.st_x(l.geom::geometry) as lng,
      extensions.st_y(l.geom::geometry) as lat,
      (
        coalesce(a.discount_verified, l.opportunity_discount_verified, false) is true
        and coalesce(a.engine_version, l.opportunity_engine_version, '') = 'v2-shadow-0.4.2'
        and upper(coalesce(a.data_confidence, l.opportunity_data_confidence, '')) in ('A', 'B')
        and coalesce(a.needs_review, l.opportunity_needs_review, false) is false
      ) as verified,
      coalesce(a.score_for_ranking, a.score_adjusted, a.score, l.opportunity_score)::int as engine_score,
      coalesce(a.discount_conservative_pct, a.discount_mid_pct, l.opportunity_discount_pct) as discount_pct,
      coalesce(a.valuation_mid, l.opportunity_valuation_mid) as valuation_mid,
      li.rent_est,
      li.rent_confidence,
      coalesce(li.comparables_count, 0) as comparables_count,
      coalesce(a.data_confidence, l.opportunity_data_confidence) as data_confidence,
      coalesce(a.engine_version, l.opportunity_engine_version) as score_version,
      coalesce(a.needs_review, l.opportunity_needs_review, false) as needs_review,
      case
        when l.price > 0 and coalesce(li.rent_est, 0) > 0
          and not (
            abs(coalesce(li.rent_est, 0) - round(l.price * 0.0065)) <= 2
            and coalesce(li.comparables_count, 0) < 3
          )
          then round(((li.rent_est * 12) / l.price * 100)::numeric, 2)
        else null
      end as roi_real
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
      and l.price between 25000 and 600000
      and coalesce(l.sqm, 0) >= 30
      and l.thumbnail_url is not null
      and length(trim(l.thumbnail_url)) >= 8
      and coalesce(l.property_kind, '') not in (
        'garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno'
      )
      and l.scraped_at >= now() - interval '120 days'
      and coalesce(li.rent_est, 0) >= 150
  ),
  valid as (
    select
      c.*,
      case when coalesce(c.sqm, 0) > 0 then round((c.price / c.sqm)::numeric, 1) else null end as eur_m2
    from cleaned c
    where roi_real is not null
      and roi_real > 0
      and abs(roi_real - 7.8) >= 0.05
      and verified is true
      and engine_score >= 60
  ),
  -- Calidad real con desempate: verificado - score - ROI real - descuento - EUR/m2 (menor mejor) - id.
  pre_ranked as (
    select
      v.*,
      row_number() over (
        order by
          v.verified desc,
          v.engine_score desc nulls last,
          v.roi_real desc nulls last,
          v.discount_pct desc nulls last,
          v.eur_m2 asc nulls last,
          v.id desc
      )::int as rn
    from valid v
  ),
  -- Dedupe firma inmueble: (ciudad, precio, m2, dormitorios) + amplia (ciudad, precio, m2).
  firm_keyed as (
    select
      p.*,
      row_number() over (
        partition by lower(trim(coalesce(p.city, ''))), round(p.price), round(coalesce(p.sqm, 0)), coalesce(p.bedrooms, -1)
        order by p.rn
      ) as firm_rn,
      row_number() over (
        partition by lower(trim(coalesce(p.city, ''))), round(p.price), round(coalesce(p.sqm, 0))
        order by p.rn
      ) as firm_broad_rn
    from pre_ranked p
  ),
  ranked as (
    select f.*
    from firm_keyed f
    where f.firm_rn = 1 and f.firm_broad_rn = 1
  ),
  -- Top 100: máx. 20 por ciudad; si con el cap no se llega a 100, se libera y rellena por orden.
  city_rn as (
    select
      r.*,
      row_number() over (
        partition by lower(trim(coalesce(r.city, '(sin ciudad)')))
        order by r.rn
      ) as city_n
    from ranked r
  ),
  cap20 as (
    select id, rn, row_number() over (order by rn) as cap_rn
    from city_rn where city_n <= 20
  ),
  cap20_100 as (
    select id, rn from cap20 where cap_rn <= 100
  ),
  picked_n as (select count(*)::int as n from cap20_100),
  leftover as (
    select c.id, row_number() over (order by c.rn) as lrn
    from city_rn c
    where c.id not in (select id from cap20_100)
  ),
  top100_ids as (
    select id from cap20_100
    union
    select l.id
    from leftover l
    cross join picked_n p
    where l.lrn <= greatest(0, 100 - p.n)
  ),
  top100_ordered as (
    select r.*, row_number() over (order by r.rn) as fp_ord
    from ranked r
    where r.id in (select id from top100_ids)
  ),
  rest as (
    select r.*, row_number() over (order by r.rn) as rrn
    from ranked r
    where r.id not in (select id from top100_ids)
  ),
  final_rows as (
    select
      fp_ord::int as final_rank,
      id, title, price, sqm, city, postal_code, source_portal, source_url,
      thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
      price_drop_pct, price_previous, lng, lat, verified, engine_score,
      discount_pct, valuation_mid, rent_est, rent_confidence, comparables_count,
      data_confidence, score_version, needs_review, roi_real
    from top100_ordered
    union all
    select
      (100 + row_number() over (order by r.rrn))::int as final_rank,
      r.id, r.title, r.price, r.sqm, r.city, r.postal_code, r.source_portal, r.source_url,
      r.thumbnail_url, r.bedrooms, r.bathrooms, r.scraped_at, r.property_kind,
      r.price_drop_pct, r.price_previous, r.lng, r.lat, r.verified, r.engine_score,
      r.discount_pct, r.valuation_mid, r.rent_est, r.rent_confidence, r.comparables_count,
      r.data_confidence, r.score_version, r.needs_review, r.roi_real
    from rest r
  )
  select
    f.final_rank, f.id, f.verified, f.engine_score as score, f.engine_score,
    f.discount_pct, f.valuation_mid, f.roi_real, f.rent_est, f.rent_confidence,
    f.comparables_count, f.data_confidence, f.score_version, f.needs_review,
    f.title, f.price, f.sqm, f.city, f.postal_code, f.source_portal, f.source_url,
    f.thumbnail_url, f.bedrooms, f.bathrooms, f.scraped_at, f.property_kind,
    f.price_drop_pct, f.price_previous, f.lng, f.lat, now()
  from final_rows f
  where f.final_rank <= target_n;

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
