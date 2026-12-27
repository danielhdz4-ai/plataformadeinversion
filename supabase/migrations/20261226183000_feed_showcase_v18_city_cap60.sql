-- v18 (2026-12-26): presentación — cap por ciudad 20 → 60 (sin relajar G2/valid v17).
-- Motivo: ~111 filas Fotocasa en muestra pasan valid v17 pero quedan fuera por cap 20/ciudad + top100 nacional.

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
  fresh_cutoff timestamptz := now() - interval '21 days';
  portal_row_cap int := 150;
  city_row_cap int := 60;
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
      and coalesce(l.last_seen_at, l.scraped_at) >= fresh_cutoff
      and coalesce(li.rent_est, 0) >= 150
  ),
  valid as (
    select
      c.*,
      case when coalesce(c.sqm, 0) > 0 then round((c.price / c.sqm)::numeric, 1) else null end as eur_m2,
      least(
        c.engine_score,
        case when coalesce(c.discount_pct, 0) < 5 then 64 else c.engine_score end
      )::int as rank_score
    from cleaned c
    where roi_real is not null
      and roi_real > 0
      and abs(roi_real - 7.8) >= 0.05
      and not (roi_real > 7.8 and coalesce(comparables_count, 0) < 3)
      and not (roi_real > 8.2 and roi_real < 8.9 and coalesce(comparables_count, 0) < 3)
      and verified is true
      and engine_score >= 60
      and coalesce(discount_pct, 0) >= 5
      and (
        coalesce(discount_pct, 0) >= 8
        or (roi_real >= 6 and coalesce(comparables_count, 0) >= 3)
      )
      and not (coalesce(discount_pct, 0) < 5 and engine_score >= 65)
  ),
  pre_ranked as (
    select
      v.*,
      row_number() over (
        order by
          v.verified desc,
          v.discount_pct desc nulls last,
          v.rank_score desc nulls last,
          v.roi_real desc nulls last,
          v.eur_m2 asc nulls last,
          v.id desc
      )::int as rn
    from valid v
  ),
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
  portal_capped as (
    select r.*
    from (
      select r.*,
        row_number() over (
          partition by lower(trim(coalesce(r.source_portal, '?')))
          order by r.rn
        ) as portal_n
      from ranked r
    ) r
    where r.portal_n <= portal_row_cap
  ),
  city_rn as (
    select
      r.*,
      row_number() over (
        partition by lower(trim(coalesce(r.city, '(sin ciudad)')))
        order by r.rn
      ) as city_n
    from portal_capped r
  ),
  cap_city as (
    select id, rn, row_number() over (order by rn) as cap_rn
    from city_rn where city_n <= city_row_cap
  ),
  cap_city_100 as (
    select id, rn from cap_city where cap_rn <= 100
  ),
  picked_n as (select count(*)::int as n from cap_city_100),
  top100_ids as (
    select id from cap_city_100
    union all
    select c.id
    from (
      select c0.id, row_number() over (order by c0.rn) as lrn
      from city_rn c0
      where c0.id not in (select id from cap_city_100)
    ) c
    cross join picked_n p
    where c.lrn <= greatest(0, 100 - p.n)
  ),
  top100_ordered as (
    select r.*, row_number() over (order by r.rn) as fp_ord
    from portal_capped r
    where r.id in (select id from top100_ids)
  ),
  rest as (
    select r.*, row_number() over (order by r.rn) as rrn
    from portal_capped r
    where r.id not in (select id from top100_ids)
  ),
  final_rows as (
    select
      fp_ord::int as final_rank,
      id, title, price, sqm, city, postal_code, source_portal, source_url,
      thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
      price_drop_pct, price_previous, lng, lat, verified, rank_score as engine_score,
      discount_pct, valuation_mid, rent_est, rent_confidence, comparables_count,
      data_confidence, score_version, needs_review, roi_real
    from top100_ordered
    union all
    select
      (100 + row_number() over (order by r.rrn))::int as final_rank,
      r.id, r.title, r.price, r.sqm, r.city, r.postal_code, r.source_portal, r.source_url,
      r.thumbnail_url, r.bedrooms, r.bathrooms, r.scraped_at, r.property_kind,
      r.price_drop_pct, r.price_previous, r.lng, r.lat, r.verified, r.rank_score,
      r.discount_pct, r.valuation_mid, r.rent_est, r.rent_confidence, r.comparables_count,
      r.data_confidence, r.score_version, r.needs_review, r.roi_real
    from rest r
  ),
  saved_boost as (
    select
      (target_n + row_number() over (order by pc.rn))::int as final_rank,
      pc.id, pc.title, pc.price, pc.sqm, pc.city, pc.postal_code, pc.source_portal, pc.source_url,
      pc.thumbnail_url, pc.bedrooms, pc.bathrooms, pc.scraped_at, pc.property_kind,
      pc.price_drop_pct, pc.price_previous, pc.lng, pc.lat, pc.verified, pc.rank_score as engine_score,
      pc.discount_pct, pc.valuation_mid, pc.rent_est, pc.rent_confidence, pc.comparables_count,
      pc.data_confidence, pc.score_version, pc.needs_review, pc.roi_real
    from portal_capped pc
    where pc.id in (select distinct listing_id from public.saved_deals)
      and pc.id not in (select fr.id from final_rows fr)
  ),
  all_rows as (
    select * from final_rows
    union all
    select * from saved_boost
  )
  select
    f.final_rank, f.id, f.verified, f.engine_score as score, f.engine_score,
    f.discount_pct, f.valuation_mid, f.roi_real, f.rent_est, f.rent_confidence,
    f.comparables_count, f.data_confidence, f.score_version, f.needs_review,
    f.title, f.price, f.sqm, f.city, f.postal_code, f.source_portal, f.source_url,
    f.thumbnail_url, f.bedrooms, f.bathrooms, f.scraped_at, f.property_kind,
    f.price_drop_pct, f.price_previous, f.lng, f.lat, now()
  from all_rows f
  where f.final_rank <= target_n + 500;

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

  perform public.refresh_catalog_stats_snapshot();

  return n;
end;
$$;

-- Diagnóstico de cuellos de presentación (G2/valid sin cambiar).
create or replace function public.diag_feed_showcase_presentation(p_city_cap int default 60)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
set statement_timeout = '90s'
as $$
declare
  fresh_cutoff timestamptz := now() - interval '21 days';
  portal_row_cap int := 150;
  out jsonb := '{}'::jsonb;
  n_cleaned int;
  n_valid int;
  n_pre int;
  n_ranked int;
  n_portal int;
  n_city_ok int;
  n_in_showcase int;
  n_excl_fresh int;
  n_excl_dedupe int;
  n_excl_portal int;
begin
  with cleaned as (
    select l.id,
      coalesce(l.last_seen_at, l.scraped_at) as seen_at,
      (
        coalesce(a.discount_verified, l.opportunity_discount_verified, false) is true
        and coalesce(a.engine_version, l.opportunity_engine_version, '') = 'v2-shadow-0.4.2'
        and upper(coalesce(a.data_confidence, l.opportunity_data_confidence, '')) in ('A', 'B')
        and coalesce(a.needs_review, l.opportunity_needs_review, false) is false
      ) as verified,
      coalesce(a.score_for_ranking, a.score_adjusted, a.score, l.opportunity_score)::int as engine_score,
      coalesce(a.discount_conservative_pct, a.discount_mid_pct, l.opportunity_discount_pct) as discount_pct,
      li.rent_est, coalesce(li.comparables_count, 0) as comparables_count,
      l.city, l.price, l.sqm, l.bedrooms, l.source_portal,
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
      on a.listing_id = l.id and a.engine_version = 'v2-shadow-0.4.2'
    where l.status = 'active' and l.operation = 'sale' and l.is_listable = true
      and coalesce(l.source_portal, '') <> '' and lower(trim(l.source_portal)) <> 'demo'
      and l.price between 25000 and 600000 and coalesce(l.sqm, 0) >= 30
      and l.thumbnail_url is not null and length(trim(l.thumbnail_url)) >= 8
      and coalesce(l.property_kind, '') not in ('garaje','trastero','local','parking','oficina','nave','terreno')
      and coalesce(li.rent_est, 0) >= 150
  ),
  fresh as (
    select * from cleaned where seen_at >= fresh_cutoff
  ),
  valid as (
    select * from fresh
    where roi_real is not null and roi_real > 0
      and abs(roi_real - 7.8) >= 0.05
      and not (roi_real > 7.8 and comparables_count < 3)
      and not (roi_real > 8.2 and roi_real < 8.9 and comparables_count < 3)
      and verified is true and engine_score >= 60
      and coalesce(discount_pct, 0) >= 5
      and (coalesce(discount_pct, 0) >= 8 or (roi_real >= 6 and comparables_count >= 3))
      and not (coalesce(discount_pct, 0) < 5 and engine_score >= 65)
  ),
  pre_ranked as (
    select v.*, row_number() over (
      order by discount_pct desc nulls last, engine_score desc nulls last, roi_real desc nulls last, id desc
    )::int as rn from valid v
  ),
  firm_keyed as (
    select p.*,
      row_number() over (
        partition by lower(trim(coalesce(city, ''))), round(price), round(coalesce(sqm, 0)), coalesce(bedrooms, -1)
        order by rn
      ) as firm_rn,
      row_number() over (
        partition by lower(trim(coalesce(city, ''))), round(price), round(coalesce(sqm, 0))
        order by rn
      ) as firm_broad_rn
    from pre_ranked p
  ),
  ranked as (select * from firm_keyed where firm_rn = 1 and firm_broad_rn = 1),
  portal_capped as (
    select * from (
      select r.*, row_number() over (partition by lower(trim(coalesce(source_portal, '?'))) order by rn) as portal_n
      from ranked r
    ) x where portal_n <= portal_row_cap
  ),
  city_rn as (
    select *, row_number() over (partition by lower(trim(coalesce(city, '(sin ciudad)'))) order by rn) as city_n
    from portal_capped
  )
  select
    (select count(*)::int from cleaned),
    (select count(*)::int from cleaned where seen_at < fresh_cutoff),
    (select count(*)::int from valid),
    (select count(*)::int from pre_ranked),
    (select count(*)::int from ranked),
    (select count(*)::int from portal_capped),
    (select count(*)::int from ranked) - (select count(*)::int from portal_capped),
    (select count(*)::int from pre_ranked) - (select count(*)::int from ranked),
    (select count(*)::int from city_rn where city_n <= p_city_cap)
  into n_cleaned, n_excl_fresh, n_valid, n_pre, n_ranked, n_portal, n_excl_portal, n_excl_dedupe, n_city_ok;

  select verified_count into n_in_showcase from public.feed_showcase_meta where id = 1;

  out := jsonb_build_object(
    'city_cap', p_city_cap,
    'fresh_cutoff_days', 21,
    'listables_in_cleaned', n_cleaned,
    'excluded_freshness', n_excl_fresh,
    'valid_v17_verified', n_valid,
    'after_dedupe_firma', n_ranked,
    'excluded_dedupe_firma', n_excl_dedupe,
    'after_portal_cap_150', n_portal,
    'excluded_portal_cap', n_excl_portal,
    'verified_rows_with_city_cap', n_city_ok,
    'verified_in_showcase_now', coalesce(n_in_showcase, 0)
  );
  return out;
end;
$$;

grant execute on function public.diag_feed_showcase_presentation(int) to service_role;