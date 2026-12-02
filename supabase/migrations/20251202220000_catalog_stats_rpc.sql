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

  return jsonb_build_object(
    'sale_active_total', v_sale,
    'with_analysis', v_analysis,
    'verified_discount', v_verified,
    'new_7d', v_new_7d
  );
end;
$$;

grant execute on function public.catalog_stats(text) to anon, authenticated, service_role;