-- Copia postal_code desde el anuncio activo más cercano con CP válido (mismo portal opcional).

create or replace function public.transfer_postal_from_neighbors(
  p_limit int default 2000,
  p_max_m double precision default 2000,
  p_same_portal boolean default true
)
returns int
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  n int := 0;
  rec record;
begin
  for rec in
    select l.id as target_id, n.postal_code as donor_cp
    from public.listings l
    cross join lateral (
      select d.postal_code
      from public.listings d
      where d.status = 'active'
        and d.geom is not null
        and d.postal_code ~ '^[0-9]{5}$'
        and (not p_same_portal or d.source_portal = l.source_portal)
        and extensions.st_dwithin(l.geom::geography, d.geom::geography, p_max_m)
      order by extensions.st_distance(l.geom::geography, d.geom::geography)
      limit 1
    ) n
    where l.status = 'active'
      and l.geom is not null
      and (l.postal_code is null or trim(l.postal_code) = '')
    limit greatest(1, least(p_limit, 20000))
  loop
    update public.listings
    set postal_code = rec.donor_cp
    where id = rec.target_id
      and (postal_code is null or trim(postal_code) = '');
    if found then
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

grant execute on function public.transfer_postal_from_neighbors(int, double precision, boolean) to service_role;