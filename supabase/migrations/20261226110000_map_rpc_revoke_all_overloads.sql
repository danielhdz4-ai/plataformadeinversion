-- Revoca EXECUTE a anon/authenticated en todas las sobrecargas de map_listings_in_bbox.
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'map_listings_in_bbox'
  loop
    execute format(
      'revoke all on function %s from public, anon, authenticated',
      r.sig
    );
  end loop;
end $$;

drop function if exists public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer
);

grant execute on function public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer,
  text
) to service_role;