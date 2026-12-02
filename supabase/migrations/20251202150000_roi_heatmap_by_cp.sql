-- Mediana ROI bruto por CP dentro de un bbox (capa heatmap Explorar).
create or replace function public.roi_heatmap_by_cp_in_bbox(
  min_lng double precision,
  min_lat double precision,
  max_lng double precision,
  max_lat double precision,
  min_listings int default 3,
  max_rows int default 120
)
returns table (
  postal_code text,
  lat double precision,
  lng double precision,
  median_roi numeric,
  listing_count int
)
language sql
stable
security definer
set search_path = public
as $$
  with in_bbox as (
    select l.postal_code, li.roi_gross
    from public.listings l
    inner join public.listing_investment li on li.listing_id = l.id
    where l.status = 'active'
      and l.operation = 'sale'
      and l.lng between min_lng and max_lng
      and l.lat between min_lat and max_lat
      and l.postal_code ~ '^[0-9]{5}$'
      and li.roi_gross is not null
      and li.roi_gross > 0
      and li.roi_gross <= 25
  ),
  agg as (
    select
      postal_code,
      percentile_cont(0.5) within group (order by roi_gross) as median_roi,
      count(*)::int as listing_count
    from in_bbox
    group by postal_code
    having count(*) >= greatest(1, min_listings)
  )
  select
    a.postal_code,
    c.lat,
    c.lng,
    round(a.median_roi::numeric, 2) as median_roi,
    a.listing_count
  from agg a
  inner join public.cp_centroids c on c.postal_code = a.postal_code
  order by a.listing_count desc, a.median_roi desc nulls last
  limit greatest(1, max_rows);
$$;

grant execute on function public.roi_heatmap_by_cp_in_bbox(
  double precision,
  double precision,
  double precision,
  double precision,
  int,
  int
) to authenticated, anon, service_role;

comment on function public.roi_heatmap_by_cp_in_bbox is
  'Agrega ROI bruto mediano por CP para heatmap en mapa Explorar (requiere cp_centroids).';