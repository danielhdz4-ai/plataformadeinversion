-- Listado de usuarios Auth para la consola admin (service_role vía PostgREST).
-- Evita GoTrue listUsers ("Database error finding users" en algunos proyectos).

create or replace function public.admin_auth_users_snapshot()
returns table (
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  email_confirmed_at timestamptz,
  last_sign_in_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    u.id as user_id,
    u.email::text,
    trim(coalesce(u.raw_user_meta_data->>'full_name', '')) as full_name,
    u.created_at,
    u.email_confirmed_at,
    u.last_sign_in_at
  from auth.users as u
  order by u.created_at desc;
$$;

revoke all on function public.admin_auth_users_snapshot() from public, anon, authenticated;
grant execute on function public.admin_auth_users_snapshot() to service_role;

create or replace function public.admin_user_scan_stats()
returns table (
  user_id uuid,
  scan_count bigint,
  last_scan_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select s.user_id, count(*)::bigint, max(s.created_at)
  from public.scans as s
  group by s.user_id;
$$;

revoke all on function public.admin_user_scan_stats() from public, anon, authenticated;
grant execute on function public.admin_user_scan_stats() to service_role;