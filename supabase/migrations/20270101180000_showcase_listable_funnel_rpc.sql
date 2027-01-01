-- Embudo listables → vitrina (mismos filtros que refresh_feed_showcase v13 base).
create or replace function public.showcase_listable_funnel()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with base as (
    select
      l.id,
      l.price,
      l.sqm,
      l.thumbnail_url,
      l.property_kind,
      l.scraped_at,
      l.source_portal,
      coalesce(a.discount_verified, l.opportunity_discount_verified, false) as vfy,
      coalesce(a.engine_version, l.opportunity_engine_version, '') as engine_ver,
      coalesce(a.data_confidence, l.opportunity_data_confidence) as data_conf,
      coalesce(a.needs_review, l.opportunity_needs_review, false) as needs_rev,
      coalesce(a.score_for_ranking, a.score_adjusted, a.score, l.opportunity_score)::int as esc,
      li.rent_est,
      case
        when l.price > 0 and coalesce(li.rent_est, 0) > 0
          then round(((li.rent_est * 12) / l.price * 100)::numeric, 2)
        else null
      end as roi
    from public.listings l
    join public.listing_investment li on li.listing_id = l.id
    left join public.listing_analysis a
      on a.listing_id = l.id and a.engine_version = 'v2-shadow-0.4.2'
    where l.status = 'active' and l.operation = 'sale' and l.is_listable = true
  )
  select jsonb_build_object(
    'listables', count(*)::int,
    'after_price', count(*) filter (where price between 25000 and 600000)::int,
    'after_sqm', count(*) filter (where price between 25000 and 600000 and coalesce(sqm, 0) >= 30)::int,
    'after_thumb', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    )::int,
    'after_rent', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
        and coalesce(rent_est, 0) >= 150
    )::int,
    'after_age', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
        and coalesce(rent_est, 0) >= 150
        and scraped_at >= now() - interval '120 days'
    )::int,
    'after_res_kind', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
        and coalesce(rent_est, 0) >= 150
        and scraped_at >= now() - interval '120 days'
        and coalesce(property_kind, '') not in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno')
        and coalesce(source_portal, '') <> '' and lower(trim(source_portal)) <> 'demo'
    )::int,
    'after_g2_verified', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
        and coalesce(rent_est, 0) >= 150
        and scraped_at >= now() - interval '120 days'
        and coalesce(property_kind, '') not in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno')
        and coalesce(source_portal, '') <> '' and lower(trim(source_portal)) <> 'demo'
        and vfy and engine_ver = 'v2-shadow-0.4.2' and upper(coalesce(data_conf, '')) in ('A', 'B')
        and needs_rev = false
    )::int,
    'after_score60', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
        and coalesce(rent_est, 0) >= 150
        and scraped_at >= now() - interval '120 days'
        and coalesce(property_kind, '') not in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno')
        and coalesce(source_portal, '') <> '' and lower(trim(source_portal)) <> 'demo'
        and vfy and engine_ver = 'v2-shadow-0.4.2' and upper(coalesce(data_conf, '')) in ('A', 'B')
        and needs_rev = false and esc >= 60
    )::int,
    'after_roi_real', count(*) filter (
      where price between 25000 and 600000 and coalesce(sqm, 0) >= 30
        and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
        and coalesce(rent_est, 0) >= 150
        and scraped_at >= now() - interval '120 days'
        and coalesce(property_kind, '') not in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno')
        and coalesce(source_portal, '') <> '' and lower(trim(source_portal)) <> 'demo'
        and vfy and engine_ver = 'v2-shadow-0.4.2' and upper(coalesce(data_conf, '')) in ('A', 'B')
        and needs_rev = false and esc >= 60
        and roi is not null and roi > 0 and abs(roi - 7.8) >= 0.05
    )::int
  )
  from base;
$$;

revoke all on function public.showcase_listable_funnel() from public;
grant execute on function public.showcase_listable_funnel() to service_role;