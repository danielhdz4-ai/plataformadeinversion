-- Escáner: snapshot trazable en scan_results + tablas de alertas por email.

alter table public.scan_results
  add column if not exists rent_est numeric,
  add column if not exists rent_confidence text,
  add column if not exists comparables_count int,
  add column if not exists ranking_relaxed boolean not null default false;

comment on column public.scan_results.comparables_count is 'Nº comparables alquiler usados al rankear (listing_investment).';
comment on column public.scan_results.ranking_relaxed is 'true si el ranking amplió filtros por inventario vacío.';

-- Alertas email (antes solo en supabase/manual/alert_subscriptions.sql).
create table if not exists public.alert_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  email text not null,
  zone_type text not null default 'cp',
  postal_codes text[] not null default '{}',
  city_slug text,
  max_price numeric,
  min_sqm int,
  min_score int not null default 55,
  min_roi numeric,
  channel text not null default 'instant',
  frequency text not null default 'daily',
  paused boolean not null default false,
  unsubscribe_token uuid not null default gen_random_uuid(),
  last_sent_at timestamptz,
  last_listing_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists alert_subscriptions_user_idx on public.alert_subscriptions (user_id);
create unique index if not exists alert_subscriptions_token_idx on public.alert_subscriptions (unsubscribe_token);
create index if not exists alert_subscriptions_active_idx
  on public.alert_subscriptions (frequency, paused)
  where paused = false;

alter table public.alert_subscriptions enable row level security;

drop policy if exists "alerts own select" on public.alert_subscriptions;
create policy "alerts own select" on public.alert_subscriptions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "alerts own insert" on public.alert_subscriptions;
create policy "alerts own insert" on public.alert_subscriptions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "alerts own update" on public.alert_subscriptions;
create policy "alerts own update" on public.alert_subscriptions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "alerts own delete" on public.alert_subscriptions;
create policy "alerts own delete" on public.alert_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

create table if not exists public.alert_deliveries (
  id bigserial primary key,
  subscription_id uuid references public.alert_subscriptions (id) on delete cascade,
  email text,
  listing_ids uuid[] not null default '{}',
  sent_at timestamptz not null default now(),
  kind text not null default 'digest',
  status text not null default 'sent',
  batch bigint,
  error text
);

create index if not exists alert_deliveries_sub_idx on public.alert_deliveries (subscription_id, sent_at desc);

create or replace function public.alert_matches(
  p_postal_codes text[],
  p_city_slug text,
  p_max_price numeric,
  p_min_sqm int,
  p_min_score int,
  p_min_roi numeric,
  p_exclude_ids uuid[],
  p_limit int default 8
)
returns table (
  id uuid,
  title text,
  price numeric,
  sqm numeric,
  city text,
  postal_code text,
  source_portal text,
  source_url text,
  thumbnail_url text,
  opportunity_score int,
  discount_pct numeric,
  roi_gross numeric,
  price_drop_pct numeric,
  price_previous numeric,
  scraped_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select
    l.id,
    l.title,
    l.price,
    l.sqm,
    l.city,
    l.postal_code,
    l.source_portal,
    l.source_url,
    l.thumbnail_url,
    l.opportunity_score::int,
    l.opportunity_discount_pct,
    inv.roi_gross,
    l.price_drop_pct,
    l.price_previous,
    l.scraped_at
  from public.listings l
  left join public.listing_investment inv on inv.listing_id = l.id
  where l.operation = 'sale'
    and l.status = 'active'
    and l.is_opportunity = true
    and l.scraped_at > now() - interval '30 days'
    and (cardinality(p_postal_codes) = 0 or l.postal_code = any(p_postal_codes))
    and (p_city_slug is null or lower(l.city) = lower(replace(p_city_slug, '-', ' ')))
    and (p_max_price is null or l.price <= p_max_price)
    and (p_min_sqm is null or (l.sqm is not null and l.sqm >= p_min_sqm))
    and (p_min_score is null or coalesce(l.opportunity_score, 0) >= p_min_score)
    and (p_min_roi is null or (inv.roi_gross is not null and inv.roi_gross >= p_min_roi))
    and not (l.id = any(coalesce(p_exclude_ids, '{}'::uuid[])))
  order by coalesce(l.opportunity_score, 0) desc, l.price asc
  limit greatest(1, least(p_limit, 20));
$$;

grant execute on function public.alert_matches(text[], text, numeric, int, int, numeric, uuid[], int)
  to authenticated, anon, service_role;