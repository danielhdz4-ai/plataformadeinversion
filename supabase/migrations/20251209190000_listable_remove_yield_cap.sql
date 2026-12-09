-- Prompt 22: is_listable sin techo 0,0065×precio / ROI 7,8 % (alineado con compute-listable.ts listable).

update public.listings l
set
  is_listable = (
    l.price >= 28000
    and coalesce(l.sqm, 0) >= 30
    and (coalesce(l.sqm, 0) = 0 or (l.price::numeric / nullif(l.sqm, 0)) >= 700)
    and coalesce(l.thumbnail_url, '') <> ''
    and length(trim(coalesce(l.thumbnail_url, ''))) >= 8
    and coalesce(l.source_portal, '') <> ''
    and lower(trim(l.source_portal)) <> 'demo'
    and coalesce(l.property_kind, '') not in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno')
    and l.opportunity_score is not null
    and l.opportunity_score > 0
    and l.opportunity_valuation_mid is not null
    and l.opportunity_valuation_mid > 0
    and l.opportunity_discount_pct is not null
    and l.opportunity_discount_pct > 0
    and l.opportunity_discount_pct <= 60
    and exists (
      select 1
      from public.listing_investment li
      where li.listing_id = l.id
        and coalesce(li.rent_est, 0) >= 150
        and coalesce(li.rent_est, 0) <= 15000
        and (
          coalesce(li.comparables_count, 0) >= 3
          or (
            lower(coalesce(li.rent_confidence, '')) = 'high'
            and coalesce(li.comparables_count, 0) >= 1
          )
          or (
            l.opportunity_discount_verified is true
            and l.opportunity_engine_version = 'v2-shadow-0.4.2'
            and upper(coalesce(l.opportunity_data_confidence, '')) in ('A', 'B')
            and coalesce(l.opportunity_needs_review, false) is false
          )
        )
        and (
          (
            li.roi_gross is not null
            and li.roi_gross > 0
            and li.roi_gross <= 50
          )
          or (
            l.price >= 28000
            and (li.rent_est * 12.0 * 100.0 / l.price) > 0
            and (li.rent_est * 12.0 * 100.0 / l.price) <= 50
          )
        )
    )
  ),
  listable_reason = case
    when l.price < 28000 then 'price'
    when coalesce(l.sqm, 0) < 30 then 'sqm'
    when coalesce(l.sqm, 0) > 0 and (l.price::numeric / l.sqm) < 700 then 'price_m2'
    when coalesce(l.property_kind, '') in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno') then 'kind'
    when coalesce(l.thumbnail_url, '') = '' or length(trim(coalesce(l.thumbnail_url, ''))) < 8 then 'photo'
    when coalesce(l.source_portal, '') = '' or lower(trim(l.source_portal)) = 'demo' then 'portal'
    when l.opportunity_score is null or l.opportunity_score <= 0 then 'score'
    when l.opportunity_valuation_mid is null or l.opportunity_valuation_mid <= 0 then 'valuation'
    when l.opportunity_discount_pct is null or l.opportunity_discount_pct <= 0 or l.opportunity_discount_pct > 60 then 'discount'
    else null
  end
where l.status = 'active'
  and l.operation = 'sale';