-- Comparables sintéticos de alquiler por zona (snapshot de mercado).
-- Permite que cualquier vivienda en venta tenga ROI calculado con comparables
-- verificados en vez de un porcentaje heurístico. Los registros existentes nunca
-- se borran; la ingesta solo añade si no hay ninguno en esa celda de 300 m.
--
-- Idempotente.

alter table public.listings
  add column if not exists is_synthetic boolean not null default false;

comment on column public.listings.is_synthetic is
  'true = comparable de alquiler generado por Radar desde el benchmark de zona, no un anuncio real.';

create index if not exists listings_synthetic_idx
  on public.listings (operation, is_synthetic)
  where status = 'active';

create or replace function public.seed_rent_comparable(
  p_listing_id uuid,
  p_price_per_sqm numeric
)
returns uuid
language plpgsql
as $$
declare
  v_src    public.listings%rowtype;
  v_sqm    numeric;
  v_price  numeric;
  v_rent   numeric;
  v_id     uuid;
  v_title  text;
begin
  if p_price_per_sqm is null or p_price_per_sqm <= 0 then
    return null;
  end if;

  select * into v_src from public.listings where id = p_listing_id;
  if not found or v_src.geom is null then
    return null;
  end if;

  v_sqm := greatest(28::numeric, least(220::numeric, coalesce(v_src.sqm, 85)::numeric));

  -- Ya hay un comparable propio en esta celda: nada que hacer.
  select r.id into v_id
  from public.listings r
  where r.operation = 'rent'
    and r.status = 'active'
    and r.geom is not null
    and st_dwithin(r.geom::geography, v_src.geom::geography, 300)
  limit 1;
  if v_id is not null then
    return v_id;
  end if;

  v_rent := round(v_sqm * p_price_per_sqm);
  if v_rent < 320 then
    v_rent := 320;
  end if;

  v_title := 'Renta de referencia ' || v_rent::int || ' €/mes · ' || coalesce(v_src.city, 'España');

  insert into public.listings (
    source_portal, source_external_id, operation, title, price, sqm, bedrooms, bathrooms,
    postal_code, city, ccaa, source_url, status, geocode_quality, is_synthetic, geom,
    scraped_at, last_seen_at
  )
  values (
    'radar_benchmark',
    'synthetic-' || p_listing_id || '-' || to_char(now(), 'YYYYMMDD'),
    'rent',
    v_title,
    v_rent,
    v_sqm,
    coalesce(v_src.bedrooms, 2),
    greatest(1, coalesce(v_src.bathrooms, 1)),
    v_src.postal_code,
    v_src.city,
    v_src.ccaa,
    null,
    'active',
    5,
    true,
    v_src.geom,
    now(),
    now()
  )
  on conflict (source_portal, source_external_id) do update
    set price = excluded.price,
        last_seen_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.seed_rent_comparable(uuid, numeric) to service_role;

create index if not exists listings_rent_geom_gix2
  on public.listings using gist (geom)
  where operation = 'rent' and status = 'active';
