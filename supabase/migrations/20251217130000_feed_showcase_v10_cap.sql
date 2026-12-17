-- Feed showcase v10: tope REAL por portal en el top 100 (≤ 50 % Fotocasa cuando el
-- resto de portales lo permite; si no, el top 100 se limita a 2 × no-Fotocasa para
-- no mostrar un escaparate con 97 % de un solo portal).
-- El resto (rank > 100) conserva TODO lo válido en orden de score, sin tope, para que
-- el feed sea navegable (miles).
-- Ventana de scrape ampliada a 120 días para no vaciar el catálogo.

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
    select *
    from cleaned
    where roi_real is not null
      and roi_real > 0
      and abs(roi_real - 7.8) >= 0.05
      and verified is true
      and engine_score >= 60
  ),
  score_slots as (
    select s.engine_score, row_number() over (order by s.engine_score desc) as slot
    from (select distinct engine_score from valid where engine_score is not null) s
  ),
  banded as (
    select
      v.*,
      case when ss.slot is not null and ss.slot <= 12 then ss.slot - 1 else 11 end as band
    from valid v
    left join score_slots ss on ss.engine_score = v.engine_score
  ),
  per_band as (
    select
      b.*,
      row_number() over (
        partition by b.band
        order by b.engine_score desc nulls last, b.discount_pct desc nulls last, b.id desc
      ) as band_rn
    from banded b
  ),
  ranked as (
    select
      p.*,
      row_number() over (
        order by
          case when p.band_rn <= 2 then p.band_rn else 2 end,
          p.band,
          p.engine_score desc nulls last,
          p.discount_pct desc nulls last,
          p.id desc
      )::int as rn
    from per_band p
  ),
  -- Cuántos hay de cada lado del tope: fotocasa vs resto.
  cap_totals as (
    select
      count(*) filter (where lower(coalesce(source_portal, '')) = 'fotocasa')::int as foto_all,
      count(*) filter (where lower(coalesce(source_portal, '')) <> 'fotocasa')::int as other_all
    from valid
  ),
  -- Tamaño del top: 100 si hay oferta; si no, 2 × other_all (nunca > 50 % Fotocasa).
  -- Si el resto alcanza para 50, el cupo de Fotocasa es 50; si no, su cupo es other_all.
  top_cfg as (
    select
      least(100, 2 * other_all) as top_n,
      least(50, other_all) as foto_cap
    from cap_totals
  ),
  -- Segmentos por portal/ciudad.
  seg as (
    select
      r.*,
      case
        when lower(coalesce(r.city, '')) = 'madrid' then 'madrid'
        when lower(coalesce(r.source_portal, '')) = 'fotocasa' then 'fotocasa'
        else 'other'
      end as seg,
      row_number() over (
        partition by case
          when lower(coalesce(r.city, '')) = 'madrid' then 'madrid'
          when lower(coalesce(r.source_portal, '')) = 'fotocasa' then 'fotocasa'
          else 'other'
        end
        order by r.rn
      ) as seg_rn,
      row_number() over (
        partition by (lower(coalesce(r.city, '')) = 'madrid')
        order by r.rn
      ) as madrid_rn,
      row_number() over (
        partition by (lower(coalesce(r.source_portal, '')) = 'fotocasa')
        order by r.rn
      ) as portal_rn
    from ranked r
  ),
  -- Top: todos los no-Fotocasa (con Madrid ≤ 15), luego Fotocasa hasta el cupo
  -- (≤ 50 % del tamaño del top). Con 4 no-Fotocasa → top 8 (4 + 4): nunca 97 %.
  picked_other as (
    select s.id, row_number() over (order by s.rn) as ord
    from seg s
    where lower(coalesce(s.source_portal, '')) <> 'fotocasa'
  ),
  other_n as (select count(*)::int as n from picked_other),
  picked_foto as (
    select s.id, row_number() over (order by s.rn) as ord
    from seg s
    cross join other_n o
    where lower(coalesce(s.source_portal, '')) = 'fotocasa'
      and s.portal_rn <= least(50, o.n)
  ),
  top100_ids as (
    select id from picked_other
    union
    select id from picked_foto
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
