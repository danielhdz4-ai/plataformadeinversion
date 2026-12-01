create or replace function public.transfer_postal_from_neighbors(
  p_limit int default 200,
  p_max_m double precision default 2000,
  p_same_portal boolean default true
)
returns int
language sql
security definer
set search_path = public, extensions
set statement_timeout = '120s'
as $$
  with picked as (
    select l.id as target_id, n.postal_code as donor_cp
    from public.listings l
    inner join lateral (
      select d.postal_code
      from public.listings d
      where d.status = 'active'
        and d.geom is not null
        and d.postal_code ~ '^[0-9]{5}$'
        and (not p_same_portal or d.source_portal = l.source_portal)
        and extensions.st_dwithin(l.geom::geography, d.geom::geography, p_max_m)
      order by extensions.st_distance(l.geom::geography, d.geom::geography)
      limit 1
    ) n on true
    where l.status = 'active'
      and l.geom is not null
      and (l.postal_code is null or btrim(l.postal_code) = '')
    limit greatest(1, least(p_limit, 500))
  ),
  updated as (
    update public.listings l
    set postal_code = picked.donor_cp
  from picked
    where l.id = picked.target_id
      and (l.postal_code is null or btrim(l.postal_code) = '')
    returning l.id
  )
  select count(*)::int from updated;
$$;