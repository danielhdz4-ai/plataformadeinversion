-- Feed showcase v8: navegable unificado (hasta el universo verificado completo) y
-- tope de portal real (Fotocasa ≤ 50 %) sin colapsar el catálogo.
--
-- Regla de cupo: si el resto de portales alcanza para llenar el 50 %, Fotocasa se limita
-- al 50 %; si no alcanza, Fotocasa puede llegar al máximo que exige la regla
-- (Fotocasa = resto, i.e. 50 % del total) y se completa con todo lo disponible de otros
-- portales, sin superar nunca el 50 % real de la tabla.
-- Con el universo actual (≈ 8–10 verificados no-Fotocasa) la tabla navegable queda ~20 filas
-- (50 % Fotocasa) — no se inventa oferta.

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
  max_portal_share numeric := 0.5;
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
      and l.scraped_at >= now() - interval '60 days'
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
  -- Cupo real por portal: Fotocasa admite como máximo lo que hay de otros portales
  -- (Fotocasa ≤ 50 % del total). Si hay menos otros, se usa todo lo que haya.
  portal_totals as (
    select
      count(*) filter (where lower(coalesce(source_portal, '')) <> 'fotocasa')::int as other_all,
      count(*) filter (where lower(coalesce(source_portal, '')) = 'fotocasa')::int as foto_all
    from valid
  ),
  portal_quota as (
    select
      other_all,
      least(foto_all, other_all) as foto_max
    from portal_totals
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
  -- Aplicar cupo de Fotocasa antes del orden definitivo.
  portal_ranked as (
    select
      r.*,
      row_number() over (
        partition by (lower(coalesce(r.source_portal, '')) = 'fotocasa')
        order by r.rn
      ) as portal_rn
    from ranked r
  ),
  valid_capped as (
    select x.*
    from portal_ranked x
    cross join portal_quota q
    where not (lower(coalesce(x.source_portal, '')) = 'fotocasa' and x.portal_rn > q.foto_max)
  ),
  recapped as (
    select
      v.*,
      row_number() over (
        order by
          case when v.band_rn <= 2 then v.band_rn else 2 end,
          v.band, v.engine_score desc nulls last, v.discount_pct desc nulls last, v.id desc
      )::int as vrn
    from valid_capped v
  ),
  -- Top 100: Madrid ≤ 15, Fotocasa no-Madrid ≤ 50, resto no-Madrid hasta completar.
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
        order by r.vrn
      ) as seg_rn
    from recapped r
  ),
  seg_picked as (
    select id from seg where seg = 'madrid' and seg_rn <= 15
    union all
    select id from seg where seg = 'fotocasa' and seg_rn <= 50
    union all
    select id from seg where seg = 'other' and seg_rn <= 35
  ),
  -- Relleno: solo con no-Fotocasa (respetando el 50 % real). El hueco que no pueda
  -- llenarse con otros portales queda vacío (no se maquilla con más Fotocasa).
  fill_other as (
    select s.id, row_number() over (order by s.vrn) as fill_rn
    from (select * from seg where id not in (select id from seg_picked)) s
    where lower(coalesce(s.city, '')) <> 'madrid'
      and lower(coalesce(s.source_portal, '')) <> 'fotocasa'
  ),
  seg_real as (
    select
      (select count(*) from seg_picked) as picked_n,
      (select count(*) from fill_other) as other_avail
  ),
  fill_pick as (
    select id from seg_picked
    union
    select id from fill_other
    cross join seg_real sr
    where fill_rn <= greatest(0, least(100 - sr.picked_n, sr.other_avail))
  ),
  top100_ids as (
    select id from seg_picked
    union
    select id from fill_pick
  ),
  top100_ordered as (
    select r.*, row_number() over (order by r.vrn) as fp_ord
    from recapped r
    where r.id in (select id from top100_ids)
  ),
  rest as (
    select r.*, row_number() over (order by r.vrn) as rrn
    from recapped r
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
