-- Firma legacy (5 args) seguía con GRANT a anon tras el lockdown del mapa (6 args).
drop function if exists public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer
);

revoke all on function public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer,
  text
) from public, anon, authenticated;

grant execute on function public.map_listings_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  integer,
  text
) to service_role;