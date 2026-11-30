create extension if not exists pgcrypto;

create type app_role as enum ('admin', 'operations', 'viewer');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role app_role not null default 'viewer',
  active boolean not null default true,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.public_enquiries (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('contact', 'provider_request', 'assessment_request')),
  name text not null,
  email text not null,
  company text not null default '',
  phone text not null default '',
  country text not null default '',
  subject text not null default '',
  message text not null,
  product text not null default '',
  quantity text not null default '',
  corridor text not null default '',
  consent boolean not null default false,
  status text not null default 'new' check (status in ('new', 'reviewing', 'qualified', 'closed', 'declined')),
  source_ip text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organization_type text not null default 'other',
  country text,
  contact_email text,
  phone text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id),
  name text not null,
  email text,
  phone text,
  role_title text,
  primary_contact boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  enquiry_id uuid references public.public_enquiries(id),
  corridor text,
  sector text,
  product text,
  buyer_id uuid references public.organizations(id),
  supplier_id uuid references public.organizations(id),
  stage text not null default 'verify',
  status text not null default 'active',
  internal_owner uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id) on delete cascade,
  name text not null,
  storage_path text not null,
  category text,
  source_party text,
  review_status text not null default 'received',
  restricted boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id) on delete cascade,
  name text not null,
  planned_date date,
  status text not null default 'pending',
  responsible_party text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id) on delete cascade,
  title text not null,
  owner uuid references public.profiles(id),
  due_date timestamptz,
  priority text not null default 'normal',
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, active, display_name)
  values (new.id, 'viewer', true, coalesce(new.raw_user_meta_data->>'display_name', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.public_enquiries enable row level security;
alter table public.organizations enable row level security;
alter table public.contacts enable row level security;
alter table public.transactions enable row level security;
alter table public.documents enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.audit_log enable row level security;

create policy "profiles read self" on public.profiles
for select to authenticated using (id = auth.uid());

create policy "team read enquiries" on public.public_enquiries
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "operations manage enquiries" on public.public_enquiries
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create policy "team read operational data" on public.organizations
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "team manage organizations" on public.organizations
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create policy "team read transactions" on public.transactions
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "operations manage transactions" on public.transactions
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

insert into storage.buckets (id, name, public)
values ('trade-documents', 'trade-documents', false)
on conflict (id) do nothing;

create policy "team read contacts" on public.contacts
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "operations manage contacts" on public.contacts
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create policy "team read documents" on public.documents
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "operations manage documents" on public.documents
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create policy "team read milestones" on public.milestones
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "operations manage milestones" on public.milestones
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create policy "team read tasks" on public.tasks
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "operations manage tasks" on public.tasks
for all to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create policy "admin read audit" on public.audit_log
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role = 'admin')
);
create policy "team insert audit" on public.audit_log
for insert to authenticated with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);

create policy "trade documents access" on storage.objects
for select to authenticated using (
  bucket_id = 'trade-documents'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.active)
);
create policy "trade documents manage" on storage.objects
for all to authenticated using (
  bucket_id = 'trade-documents'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
) with check (
  bucket_id = 'trade-documents'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations'))
);

create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  version integer not null default 1,
  product text,
  quantity text,
  quality text,
  packaging text,
  labelling text,
  documentation text,
  delivery text,
  change_reason text,
  created_at timestamptz not null default now()
);

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  evidence_type text not null check (evidence_type in ('provider-stated', 'globxlink-checked', 'partner-assessed')),
  subject text not null,
  method text,
  result text,
  evidence_date date,
  limitations text,
  source text,
  created_at timestamptz not null default now()
);

create table public.checklist_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  corridor text,
  sector text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.checklist_template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.checklist_templates(id) on delete cascade,
  name text not null,
  mandatory boolean not null default false,
  sort_order integer not null default 0
);

create table public.transaction_checklist_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  name text not null,
  status text not null default 'open',
  na_reason text,
  document_id uuid references public.documents(id),
  created_at timestamptz not null default now()
);

create table public.transaction_events (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  track text not null check (track in ('transaction', 'goods')),
  event_type text not null,
  event_date timestamptz,
  recorded_at timestamptz not null default now(),
  source text,
  description text not null
);

create table public.inspections (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  inspection_type text not null check (inspection_type in ('basic', 'specialist')),
  scope text,
  findings text,
  limitations text,
  report_path text,
  inspected_at date,
  created_at timestamptz not null default now()
);

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id) on delete cascade,
  title text not null,
  severity text not null default 'medium',
  owner uuid references public.profiles(id),
  next_action text,
  deadline date,
  status text not null default 'open',
  resolution text,
  created_at timestamptz not null default now()
);

create table public.issue_updates (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  update_text text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid references public.transactions(id) on delete cascade,
  decision text not null,
  rationale text,
  decided_by uuid references public.profiles(id),
  decided_at timestamptz not null default now()
);

alter table public.requirements enable row level security;
alter table public.verifications enable row level security;
alter table public.checklist_templates enable row level security;
alter table public.checklist_template_items enable row level security;
alter table public.transaction_checklist_items enable row level security;
alter table public.transaction_events enable row level security;
alter table public.inspections enable row level security;
alter table public.issues enable row level security;
alter table public.issue_updates enable row level security;
alter table public.decisions enable row level security;

create policy "team read phase1 modules" on public.requirements
for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active));
create policy "team manage phase1 modules" on public.requirements
for all to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin', 'operations')));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'verifications','checklist_templates','checklist_template_items',
    'transaction_checklist_items','transaction_events','inspections',
    'issues','issue_updates','decisions'
  ] loop
    execute format(
      'create policy "team read %1$s" on public.%1$I for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active))',
      table_name
    );
    execute format(
      'create policy "team manage %1$s" on public.%1$I for all to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in (''admin'', ''operations''))) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in (''admin'', ''operations'')))',
      table_name
    );
  end loop;
end $$;
