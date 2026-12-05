-- PROMPT 16 G1: oportunidades cualificadas y municipios en catalog_stats.
create or replace function public.catalog_stats(p_cp text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sale int;
  v_analysis int;
  v_verified int;
  v_new_7d int;
  v_qualified int;
  v_municipalities int;
begin
  select count(*)::int into v_sale
  from listings l
  where l.status = 'active' and l.operation = 'sale'
    and (p_cp is null or l.postal_code = p_cp);

  select count(*)::int into v_analysis
  from listing_analysis a
  inner join listings l on l.id = a.listing_id
  where l.status = 'active' and l.operation = 'sale'
    and (p_cp is null or l.postal_code = p_cp);

  select count(*)::int into v_verified
  from listing_analysis a
  inner join listings l on l.id = a.listing_id
  where a.discount_verified = true
    and l.status = 'active' and l.operation = 'sale'
    and (p_cp is null or l.postal_code = p_cp);

  select count(*)::int into v_new_7d
  from listings l
  where l.status = 'active' and l.operation = 'sale'
    and l.scraped_at >= now() - interval '7 days'
    and (p_cp is null or l.postal_code = p_cp);

  select count(*)::int into v_qualified
  from listings l
  where l.status = 'active' and l.operation = 'sale'
    and l.is_opportunity is true
    and (p_cp is null or l.postal_code = p_cp);

  select count(distinct lower(trim(regexp_replace(l.city, '\s+', ' ', 'g'))))::int into v_municipalities
  from listings l
  where l.status = 'active' and l.operation = 'sale'
    and l.city is not null and length(trim(l.city)) > 0
    and (p_cp is null or l.postal_code = p_cp);

  return jsonb_build_object(
    'sale_active_total', v_sale,
    'with_analysis', v_analysis,
    'verified_discount', v_verified,
    'new_7d', v_new_7d,
    'opportunities_qualified', v_qualified,
    'municipalities', v_municipalities
  );
end;
$$;

grant execute on function public.catalog_stats(text) to anon, authenticated, service_role;