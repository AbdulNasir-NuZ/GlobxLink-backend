alter type public.app_role add value if not exists 'user';

create table public.auth_login_attempts (
  login_hash text not null,
  attempted_at timestamptz not null default now()
);

create index auth_login_attempts_lookup
  on public.auth_login_attempts (login_hash, attempted_at desc);
create index auth_login_attempts_expiry
  on public.auth_login_attempts (attempted_at);

alter table public.auth_login_attempts enable row level security;
revoke all on public.auth_login_attempts from anon, authenticated;

create or replace function public.record_auth_login_attempt(
  p_login_hash text,
  p_max_attempts integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_attempts integer;
begin
  if p_login_hash is null or p_login_hash !~ '^[a-f0-9]{64}$'
     or p_max_attempts < 1 or p_window_seconds < 1 then
    raise exception 'Invalid login rate-limit parameters';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_login_hash, 0));
  delete from public.auth_login_attempts
  where attempted_at < pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds);

  select count(*) into recent_attempts
  from public.auth_login_attempts
  where login_hash = p_login_hash
    and attempted_at >= pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds);

  if recent_attempts >= p_max_attempts then
    return false;
  end if;

  insert into public.auth_login_attempts (login_hash) values (p_login_hash);
  return true;
end;
$$;

revoke all on function public.record_auth_login_attempt(text, integer, integer) from public, anon, authenticated;
grant execute on function public.record_auth_login_attempt(text, integer, integer) to service_role;

do $$
declare
  target record;
begin
  for target in
    select n.nspname as table_schema, c.relname as table_name
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and c.relrowsecurity
      and c.relname not in ('profiles', 'notifications')
  loop
    execute format('drop policy if exists "internal users only" on %I.%I', target.table_schema, target.table_name);
    execute format(
      'create policy "internal users only" on %I.%I as restrictive for all to authenticated
       using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role::text <> ''user''))
       with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role::text <> ''user''))',
      target.table_schema,
      target.table_name
    );
  end loop;
end;
$$;

drop policy if exists "internal users only" on storage.objects;
create policy "internal users only" on storage.objects as restrictive for all to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active and p.role::text <> 'user'
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active and p.role::text <> 'user'
  )
);
