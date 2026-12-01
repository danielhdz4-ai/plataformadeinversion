-- Leads de captación propietarios e inversores patrimoniales (prompt 09).
-- RLS sin políticas para cliente: inserción vía service_role en API.

create table if not exists public.owner_leads (
  id uuid primary key default gen_random_uuid(),
  asset_type text not null,
  municipality text not null,
  postal_code text,
  neighborhood text,
  surface_m2 numeric,
  condition text,
  occupancy text,
  expected_price numeric,
  urgency text,
  cadastral_ref text,
  description text,
  name text not null,
  email text not null check (email = lower(email)),
  phone text,
  consent_privacy boolean not null default false,
  consent_teaser boolean not null default false,
  source_page text,
  utm jsonb,
  status text not null default 'nuevo' check (
    status in ('nuevo','contactado','valoracion','presentado','negociacion','cerrado','descartado')
  ),
  admin_notes text,
  next_contact_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.investor_leads (
  id uuid primary key default gen_random_uuid(),
  asset_types text[] not null default '{}',
  zone text,
  ticket_min numeric,
  ticket_max numeric,
  yield_target text,
  profile_type text,
  name text not null,
  email text not null check (email = lower(email)),
  phone text,
  consent_privacy boolean not null default false,
  source_page text,
  status text not null default 'nuevo' check (
    status in ('nuevo','contactado','calificado','activo','pausado','descartado')
  ),
  admin_notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.lead_teaser_tokens (
  id uuid primary key default gen_random_uuid(),
  owner_lead_id uuid not null references public.owner_leads(id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists owner_leads_created_at_idx on public.owner_leads (created_at desc);
create index if not exists investor_leads_created_at_idx on public.investor_leads (created_at desc);
create index if not exists lead_teaser_tokens_token_idx on public.lead_teaser_tokens (token);

alter table public.owner_leads enable row level security;
alter table public.investor_leads enable row level security;
alter table public.lead_teaser_tokens enable row level security;