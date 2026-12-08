-- Recalcula is_listable para TODAS las ventas activas (foto, portal, ROI, renta, score, valoración, descuento).
update public.listings l
set
  is_listable = (
    l.price >= 28000
    and coalesce(l.sqm, 0) >= 30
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
        and (
          (li.roi_gross is not null and li.roi_gross > 0 and li.roi_gross <= 50)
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
    when coalesce(l.property_kind, '') in ('garaje', 'trastero', 'local', 'parking', 'oficina', 'nave', 'terreno') then 'kind'
    when coalesce(l.thumbnail_url, '') = '' or length(trim(coalesce(l.thumbnail_url, ''))) < 8 then 'photo'
    when coalesce(l.source_portal, '') = '' or lower(trim(l.source_portal)) = 'demo' then 'portal'
    when l.opportunity_score is null or l.opportunity_score <= 0 then 'score'
    when l.opportunity_valuation_mid is null or l.opportunity_valuation_mid <= 0 then 'valuation'
    when l.opportunity_discount_pct is null or l.opportunity_discount_pct <= 0 or l.opportunity_discount_pct > 60 then 'discount'
    when not exists (
      select 1 from public.listing_investment li2 where li2.listing_id = l.id and coalesce(li2.rent_est, 0) >= 150
    ) then 'rent'
    when not exists (
      select 1
      from public.listing_investment li3
      where li3.listing_id = l.id
        and (
          (li3.roi_gross is not null and li3.roi_gross > 0 and li3.roi_gross <= 50)
          or (
            l.price >= 28000
            and (li3.rent_est * 12.0 * 100.0 / l.price) > 0
            and (li3.rent_est * 12.0 * 100.0 / l.price) <= 50
          )
        )
    ) then 'roi'
    else null
  end
where l.status = 'active'
  and l.operation = 'sale';