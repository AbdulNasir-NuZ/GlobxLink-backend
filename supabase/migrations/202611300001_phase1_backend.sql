create extension if not exists pgcrypto;

do $$ begin create type public.phase1_corridor as enum ('turkiye_to_africa', 'africa_to_turkiye', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_org_type as enum ('buyer', 'supplier', 'logistics', 'inspection', 'bank_financial', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_org_status as enum ('active', 'inactive', 'under_review');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_requirement_category as enum ('product', 'quantity', 'quality', 'packaging', 'labelling', 'documentation', 'delivery', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_requirement_status as enum ('draft', 'awaiting_confirmation', 'confirmed', 'superseded');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_evidence_origin as enum ('supplier_provided', 'third_party_source', 'globxlink_checked');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_check_category as enum ('legal_identity', 'representative_authority', 'address', 'bank_details', 'references', 'capability', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_check_result as enum ('confirmed', 'partially_confirmed', 'not_confirmed', 'unable_to_verify');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_document_type as enum ('registration', 'invoice', 'contract', 'specification', 'packing_list', 'certificate', 'inspection_report', 'shipping_document', 'photo_video', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_document_review as enum ('not_reviewed', 'under_review', 'accepted_for_record', 'rejected', 'superseded');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_checklist_status as enum ('open', 'done', 'not_applicable');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_assessment_section as enum ('confirmed', 'unconfirmed', 'missing', 'concern', 'dependency', 'recommended_action', 'next_step');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_milestone_category as enum ('verification', 'commercial', 'production', 'payment', 'documentation', 'inspection', 'shipment', 'delivery', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_milestone_status as enum ('not_started', 'in_progress', 'awaiting_external_party', 'completed', 'delayed', 'cancelled');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_priority as enum ('low', 'normal', 'high', 'critical');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_task_status as enum ('open', 'in_progress', 'awaiting_response', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_timeline_track as enum ('transaction', 'goods');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_event_source as enum ('internal', 'buyer', 'supplier', 'carrier', 'logistics', 'inspector', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_goods_step as enum ('production_ready', 'quantity_packaging_check', 'loading_sealed', 'departed', 'in_transit', 'transshipment', 'customs_update', 'arrived', 'delivered', 'condition_event');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_inspection_type as enum ('basic_globxlink_check', 'specialist_partner_inspection');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_inspection_outcome as enum ('meets_checked_criteria', 'discrepancy_identified', 'inconclusive', 'not_completed');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_issue_category as enum ('quality', 'quantity', 'documentation', 'payment', 'production', 'shipment', 'communication', 'other');
exception when duplicate_object then null; end $$;
do $$ begin create type public.phase1_issue_status as enum ('open', 'investigating', 'awaiting_external_party', 'escalated', 'resolved', 'closed');
exception when duplicate_object then null; end $$;

-- Keep the existing application tables and rows intact. These columns provide
-- the richer Phase 1 model while legacy screens continue using their current names.
alter table public.organizations
  add column if not exists legal_name text,
  add column if not exists trading_name text,
  add column if not exists country_code char(2),
  add column if not exists city text,
  add column if not exists registration_number text,
  add column if not exists website text,
  add column if not exists address text,
  add column if not exists sector text,
  add column if not exists phase1_type public.phase1_org_type,
  add column if not exists phase1_status public.phase1_org_status not null default 'under_review',
  add column if not exists notes text,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);

update public.organizations
set legal_name = coalesce(legal_name, name),
    phase1_type = coalesce(phase1_type, case organization_type
      when 'buyer' then 'buyer'::public.phase1_org_type
      when 'supplier' then 'supplier'::public.phase1_org_type
      when 'logistics' then 'logistics'::public.phase1_org_type
      when 'inspection' then 'inspection'::public.phase1_org_type
      when 'bank' then 'bank_financial'::public.phase1_org_type
      when 'bank_financial' then 'bank_financial'::public.phase1_org_type
      else 'other'::public.phase1_org_type end)
where legal_name is null or phase1_type is null;
alter table public.organizations alter column legal_name set not null;

alter table public.contacts
  add column if not exists full_name text,
  add column if not exists position text,
  add column if not exists preferred_language text,
  add column if not exists is_primary boolean,
  add column if not exists notes text,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);

update public.contacts
set full_name = coalesce(full_name, name),
    is_primary = coalesce(is_primary, primary_contact, false),
    position = coalesce(position, role_title)
where full_name is null or is_primary is null or position is null;
alter table public.contacts alter column full_name set not null;

with ranked_primary as (
  select id, row_number() over (partition by organization_id order by created_at, id) as rn
  from public.contacts
  where coalesce(is_primary, primary_contact, false)
)
update public.contacts c set is_primary = false, primary_contact = false
from ranked_primary r
where c.id = r.id and r.rn > 1;

create unique index if not exists contacts_one_primary_per_org
  on public.contacts (organization_id)
  where coalesce(is_primary, primary_contact, false);

create sequence if not exists public.transaction_ref_seq;
create table if not exists public.transaction_reference_counters (
  reference_year integer primary key,
  last_value bigint not null check (last_value > 0)
);

create or replace function public.next_transaction_reference()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  ref_year integer := extract(year from now() at time zone 'utc')::integer;
  ref_number bigint;
begin
  insert into public.transaction_reference_counters (reference_year, last_value)
  values (ref_year, 1)
  on conflict (reference_year)
  do update set last_value = transaction_reference_counters.last_value + 1
  returning last_value into ref_number;
  return 'GXL-' || ref_year::text || '-' || lpad(ref_number::text, 4, '0');
end;
$$;

alter table public.transactions
  add column if not exists transaction_ref text,
  add column if not exists title text,
  add column if not exists origin_country text,
  add column if not exists destination_country text,
  add column if not exists corridor_direction public.phase1_corridor,
  add column if not exists product_name text,
  add column if not exists quantity numeric(18,3),
  add column if not exists quantity_unit text,
  add column if not exists currency char(3),
  add column if not exists estimated_value numeric(18,2),
  add column if not exists current_stage text,
  add column if not exists actual_completion_date date,
  add column if not exists cancellation_reason text,
  add column if not exists start_date date,
  add column if not exists target_completion_date date,
  add column if not exists archived_at timestamptz,
  add column if not exists checklist_template_id uuid references public.checklist_templates(id),
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id),
  add column if not exists idempotency_key text;

update public.transactions
set transaction_ref = coalesce(transaction_ref, reference),
    title = coalesce(title, nullif(product, ''), 'Untitled transaction'),
    product_name = coalesce(product_name, product),
    current_stage = coalesce(current_stage, stage),
    corridor_direction = coalesce(corridor_direction, case lower(coalesce(corridor, ''))
      when 'türkiye to africa' then 'turkiye_to_africa'::public.phase1_corridor
      when 'turkiye_to_africa' then 'turkiye_to_africa'::public.phase1_corridor
      when 'turkey to africa' then 'turkiye_to_africa'::public.phase1_corridor
      when 'africa to türkiye' then 'africa_to_turkiye'::public.phase1_corridor
      when 'africa_to_turkiye' then 'africa_to_turkiye'::public.phase1_corridor
      when 'africa to turkey' then 'africa_to_turkiye'::public.phase1_corridor
      else 'other'::public.phase1_corridor end)
where transaction_ref is null or title is null or product_name is null or current_stage is null;

update public.transactions
set status = 'draft'
where status in ('active','on_hold') and (buyer_id is null or internal_owner is null);

alter table public.transactions alter column status set default 'draft';
alter table public.transactions alter column current_stage set default 'verify';
alter table public.transactions
  alter column corridor_direction set default 'other',
  alter column corridor_direction set not null;
alter table public.transactions alter column title set not null;
alter table public.transactions alter column transaction_ref set not null;

create unique index if not exists transactions_transaction_ref_unique on public.transactions(transaction_ref);
create unique index if not exists transactions_idempotency_key_unique
  on public.transactions(idempotency_key) where idempotency_key is not null;

insert into public.transaction_reference_counters (reference_year, last_value)
select substring(reference from '^GXL-([0-9]{4})-[0-9]+$')::integer,
       max(substring(reference from 'GXL-[0-9]{4}-([0-9]+)$')::bigint)
from public.transactions
where reference ~ '^GXL-[0-9]{4}-[0-9]+$'
group by substring(reference from '^GXL-([0-9]{4})-[0-9]+$')::integer
on conflict (reference_year) do update
set last_value = greatest(transaction_reference_counters.last_value, excluded.last_value);

create or replace function public.assign_transaction_reference()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.transaction_ref is null or trim(new.transaction_ref) = '' then
    new.transaction_ref := public.next_transaction_reference();
  end if;
  if new.reference is null or trim(new.reference) = '' then
    new.reference := new.transaction_ref;
  end if;
  if new.title is null or trim(new.title) = '' then
    new.title := coalesce(nullif(new.product, ''), 'Untitled transaction');
  end if;
  if new.current_stage is null then
    new.current_stage := new.stage;
  end if;
  if new.stage is null or new.stage = '' then
    new.stage := new.current_stage;
  end if;
  if new.product_name is null then
    new.product_name := new.product;
  end if;
  if new.product is null then
    new.product := new.product_name;
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_assign_reference on public.transactions;
create trigger transactions_assign_reference
before insert on public.transactions
for each row execute function public.assign_transaction_reference();

create table if not exists public.transaction_parties (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id),
  organization_id uuid not null references public.organizations(id),
  role text not null check (role in ('buyer','supplier','agent','logistics','inspector','other')),
  contact_id uuid references public.contacts(id),
  responsibility text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (transaction_id, organization_id, role)
);
alter table public.transaction_parties
  add column if not exists updated_by uuid references public.profiles(id);
insert into public.transaction_parties (transaction_id, organization_id, role)
select t.id, t.buyer_id, 'buyer' from public.transactions t
where t.buyer_id is not null
on conflict (transaction_id, organization_id, role) do nothing;
insert into public.transaction_parties (transaction_id, organization_id, role)
select t.id, t.supplier_id, 'supplier' from public.transactions t
where t.supplier_id is not null
on conflict (transaction_id, organization_id, role) do nothing;

alter table public.requirements
  add column if not exists requirement_key uuid,
  add column if not exists category public.phase1_requirement_category,
  add column if not exists description text,
  add column if not exists expected_value text,
  add column if not exists tolerance text,
  add column if not exists unit text,
  add column if not exists source text,
  add column if not exists phase1_status public.phase1_requirement_status,
  add column if not exists confirmed_by text,
  add column if not exists confirmed_at timestamptz,
  add column if not exists change_approved_by text,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);

update public.requirements
set requirement_key = coalesce(requirement_key, gen_random_uuid()),
    description = coalesce(nullif(description, ''), nullif(concat_ws('; ',
      nullif(product, ''), nullif(quantity, ''), nullif(quality, ''),
      nullif(packaging, ''), nullif(labelling, ''), nullif(documentation, ''),
      nullif(delivery, '')), ''), 'Legacy requirement'),
    category = coalesce(category, 'other'::public.phase1_requirement_category),
    source = coalesce(source, 'legacy record'),
    phase1_status = coalesce(phase1_status, 'draft'::public.phase1_requirement_status)
where requirement_key is null or description is null or category is null or source is null or phase1_status is null;

alter table public.requirements alter column requirement_key set not null;
alter table public.requirements alter column description set not null;
alter table public.requirements alter column category set not null;
alter table public.requirements alter column source set not null;
alter table public.requirements alter column phase1_status set default 'draft';
create unique index if not exists requirements_key_version_unique on public.requirements(requirement_key, version);
create unique index if not exists requirements_one_current_version
  on public.requirements(requirement_key) where phase1_status <> 'superseded';

create or replace function public.phase1_requirement_write_gate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  transaction_status text;
  versioning_rpc boolean := coalesce(current_setting('app.phase1_requirement_version', true), '') = 'on';
begin
  select status into transaction_status from public.transactions where id = new.transaction_id;
  if not found then raise exception 'Transaction not found'; end if;
  if not versioning_rpc and transaction_status in ('completed','cancelled','closed') then
    raise exception 'Requirements cannot be changed after the transaction is closed';
  end if;
  if tg_op = 'INSERT' then
    if not versioning_rpc and new.version <> 1 then
      raise exception 'New requirement records must start at version 1';
    end if;
    new.created_by := coalesce(new.created_by, auth.uid());
  elsif not versioning_rpc and old.phase1_status in ('confirmed','superseded') then
    raise exception 'Confirmed requirements must be changed through a new version';
  end if;
  new.updated_by := coalesce(new.updated_by, auth.uid());
  return new;
end;
$$;
drop trigger if exists phase1_requirement_write_gate on public.requirements;
create trigger phase1_requirement_write_gate before insert or update on public.requirements
for each row execute function public.phase1_requirement_write_gate();

alter table public.verifications
  add column if not exists organization_id uuid references public.organizations(id),
  add column if not exists check_category public.phase1_check_category,
  add column if not exists claim_checked text,
  add column if not exists evidence_origin public.phase1_evidence_origin,
  add column if not exists evidence_document_id uuid references public.documents(id),
  add column if not exists evidence_source text,
  add column if not exists verification_method text,
  add column if not exists check_result public.phase1_check_result,
  add column if not exists checked_by uuid references public.profiles(id),
  add column if not exists checked_at timestamptz,
  add column if not exists review_date date,
  add column if not exists created_by uuid references public.profiles(id);
alter table public.verifications alter column transaction_id drop not null;

update public.verifications
set claim_checked = coalesce(claim_checked, subject),
    evidence_source = coalesce(evidence_source, source, 'Legacy record'),
    verification_method = coalesce(verification_method, method, 'Not recorded'),
    checked_at = coalesce(checked_at, evidence_date::timestamptz, created_at),
    check_category = coalesce(check_category, 'other'),
    evidence_origin = coalesce(evidence_origin, case evidence_type
      when 'provider-stated' then 'supplier_provided'::public.phase1_evidence_origin
      when 'partner-assessed' then 'third_party_source'::public.phase1_evidence_origin
      else 'globxlink_checked'::public.phase1_evidence_origin end),
    check_result = coalesce(check_result, case lower(coalesce(result, ''))
      when 'confirmed' then 'confirmed'::public.phase1_check_result
      when 'partially_confirmed' then 'partially_confirmed'::public.phase1_check_result
      when 'partially confirmed' then 'partially_confirmed'::public.phase1_check_result
      when 'not_confirmed' then 'not_confirmed'::public.phase1_check_result
      when 'not confirmed' then 'not_confirmed'::public.phase1_check_result
      else 'unable_to_verify'::public.phase1_check_result end)
where claim_checked is null or evidence_source is null or verification_method is null
  or checked_at is null or check_category is null or evidence_origin is null or check_result is null;
update public.verifications v
set checked_by = coalesce(v.checked_by, v.created_by, t.internal_owner),
    created_by = coalesce(v.created_by, t.internal_owner)
from public.transactions t
where t.id = v.transaction_id and (v.checked_by is null or v.created_by is null);
create or replace function public.phase1_sync_verification_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.claim_checked := coalesce(new.claim_checked, new.subject);
    new.subject := coalesce(new.subject, new.claim_checked);
    new.evidence_source := coalesce(new.evidence_source, new.source, 'Not recorded');
    new.source := coalesce(new.source, new.evidence_source);
    new.verification_method := coalesce(new.verification_method, new.method, 'Not recorded');
    new.method := coalesce(new.method, new.verification_method);
    new.checked_at := coalesce(new.checked_at, new.evidence_date::timestamptz, now());
    new.evidence_date := coalesce(new.evidence_date, new.checked_at::date);
    new.check_category := coalesce(new.check_category, 'other');
    new.evidence_origin := coalesce(new.evidence_origin, case new.evidence_type
      when 'provider-stated' then 'supplier_provided'::public.phase1_evidence_origin
      when 'partner-assessed' then 'third_party_source'::public.phase1_evidence_origin
      else 'globxlink_checked'::public.phase1_evidence_origin end);
    new.check_result := coalesce(new.check_result, case lower(coalesce(new.result, ''))
      when 'confirmed' then 'confirmed'::public.phase1_check_result
      when 'partially_confirmed' then 'partially_confirmed'::public.phase1_check_result
      when 'partially confirmed' then 'partially_confirmed'::public.phase1_check_result
      when 'not_confirmed' then 'not_confirmed'::public.phase1_check_result
      when 'not confirmed' then 'not_confirmed'::public.phase1_check_result
      else 'unable_to_verify'::public.phase1_check_result end);
    new.result := coalesce(new.result, new.check_result::text);
    new.checked_by := coalesce(new.checked_by, new.created_by, auth.uid(),
      (select internal_owner from public.transactions where id = new.transaction_id));
    new.created_by := coalesce(new.created_by, auth.uid(), new.checked_by);
  else
    if new.claim_checked is distinct from old.claim_checked then new.subject := new.claim_checked;
    elsif new.subject is distinct from old.subject then new.claim_checked := new.subject; end if;
    if new.evidence_source is distinct from old.evidence_source then new.source := new.evidence_source;
    elsif new.source is distinct from old.source then new.evidence_source := new.source; end if;
    if new.verification_method is distinct from old.verification_method then new.method := new.verification_method;
    elsif new.method is distinct from old.method then new.verification_method := new.method; end if;
    if new.check_result is distinct from old.check_result then new.result := new.check_result::text;
    elsif new.result is distinct from old.result then
      new.check_result := case lower(new.result)
        when 'confirmed' then 'confirmed'::public.phase1_check_result
        when 'partially_confirmed' then 'partially_confirmed'::public.phase1_check_result
        when 'partially confirmed' then 'partially_confirmed'::public.phase1_check_result
        when 'not_confirmed' then 'not_confirmed'::public.phase1_check_result
        when 'not confirmed' then 'not_confirmed'::public.phase1_check_result
        else 'unable_to_verify'::public.phase1_check_result end;
    end if;
    if new.checked_at is distinct from old.checked_at then new.evidence_date := new.checked_at::date;
    elsif new.evidence_date is distinct from old.evidence_date then new.checked_at := new.evidence_date::timestamptz; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_sync_verification_fields on public.verifications;
create trigger phase1_sync_verification_fields before insert or update on public.verifications
for each row execute function public.phase1_sync_verification_fields();
alter table public.verifications
  alter column check_category set not null,
  alter column claim_checked set not null,
  alter column evidence_origin set not null,
  alter column evidence_source set not null,
  alter column verification_method set not null,
  alter column check_result set not null,
  alter column checked_at set not null;
alter table public.verifications
  add constraint phase1_verification_actor_required
  check (checked_by is not null) not valid;

alter table public.checklist_templates
  add column if not exists version integer not null default 1,
  add column if not exists is_active boolean not null default true,
  add column if not exists template_key uuid,
  add column if not exists created_by uuid references public.profiles(id);
update public.checklist_templates set template_key = gen_random_uuid() where template_key is null;
alter table public.checklist_templates alter column template_key set not null;
create unique index if not exists checklist_template_key_version_unique
  on public.checklist_templates(template_key, version);
alter table public.checklist_template_items
  add column if not exists stage text not null default 'verify',
  add column if not exists guidance text,
  add column if not exists is_mandatory boolean not null default false,
  add column if not exists required_document_type public.phase1_document_type,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.checklist_template_items set is_mandatory = mandatory where mandatory is distinct from is_mandatory;
update public.checklist_templates set is_active = active where is_active is distinct from active;

alter table public.transaction_checklist_items
  add column if not exists template_item_id uuid references public.checklist_template_items(id),
  add column if not exists stage text not null default 'verify',
  add column if not exists is_mandatory boolean not null default false,
  add column if not exists required_document_type public.phase1_document_type,
  add column if not exists not_applicable_reason text,
  add column if not exists evidence_document_id uuid references public.documents(id),
  add column if not exists completed_by uuid references public.profiles(id),
  add column if not exists completed_at timestamptz,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.transaction_checklist_items
set not_applicable_reason = coalesce(not_applicable_reason, na_reason),
    evidence_document_id = coalesce(evidence_document_id, document_id),
    is_mandatory = coalesce(is_mandatory, false)
where na_reason is not null or document_id is not null;

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id),
  version integer not null default 1 check (version > 0),
  prepared_by uuid not null references public.profiles(id),
  issued_at timestamptz,
  summary text,
  created_at timestamptz not null default now(),
  unique (transaction_id, version)
);
create table if not exists public.assessment_items (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id),
  section public.phase1_assessment_section not null,
  description text not null,
  responsible_party text,
  linked_task_id uuid references public.tasks(id),
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id)
);

alter table public.documents
  add column if not exists organization_id uuid references public.organizations(id),
  add column if not exists inspection_id uuid,
  add column if not exists document_date date,
  add column if not exists document_key uuid,
  add column if not exists version_number integer not null default 1,
  add column if not exists document_name text,
  add column if not exists storage_key text,
  add column if not exists document_type public.phase1_document_type,
  add column if not exists mime_type text,
  add column if not exists size_bytes bigint,
  add column if not exists sha256 char(64),
  add column if not exists uploaded_by uuid references public.profiles(id),
  add column if not exists uploaded_at timestamptz,
  add column if not exists is_restricted boolean,
  add column if not exists expiry_date date,
  add column if not exists notes text,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.documents
set document_key = coalesce(document_key, gen_random_uuid()),
    document_name = coalesce(document_name, name),
    storage_key = coalesce(storage_key, storage_path),
    document_type = coalesce(document_type, case lower(coalesce(category, ''))
      when 'registration' then 'registration'::public.phase1_document_type
      when 'invoice' then 'invoice'::public.phase1_document_type
      when 'contract' then 'contract'::public.phase1_document_type
      when 'specification' then 'specification'::public.phase1_document_type
      when 'packing_list' then 'packing_list'::public.phase1_document_type
      when 'packing list' then 'packing_list'::public.phase1_document_type
      when 'certificate' then 'certificate'::public.phase1_document_type
      when 'inspection_report' then 'inspection_report'::public.phase1_document_type
      when 'inspection report' then 'inspection_report'::public.phase1_document_type
      when 'shipping_document' then 'shipping_document'::public.phase1_document_type
      when 'shipping document' then 'shipping_document'::public.phase1_document_type
      when 'photo_video' then 'photo_video'::public.phase1_document_type
      else 'other'::public.phase1_document_type end),
    is_restricted = coalesce(is_restricted, restricted, true),
    uploaded_at = coalesce(uploaded_at, created_at),
    source_party = coalesce(source_party, 'Legacy record')
where document_key is null or document_name is null or storage_key is null
  or document_type is null or is_restricted is null or uploaded_at is null or source_party is null;
alter table public.documents alter column document_key set not null;
alter table public.documents alter column document_name set not null;
alter table public.documents alter column storage_key set not null;
alter table public.documents
  alter column document_type set not null,
  alter column source_party set not null;
create unique index if not exists documents_storage_key_unique on public.documents(storage_key);
create unique index if not exists documents_key_version_unique on public.documents(document_key, version_number);
create index if not exists documents_transaction_idx on public.documents(transaction_id, uploaded_at desc);
create index if not exists documents_organization_idx on public.documents(organization_id, uploaded_at desc);

alter table public.milestones
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists category public.phase1_milestone_category,
  add column if not exists responsible_org_id uuid references public.organizations(id),
  add column if not exists internal_owner_id uuid references public.profiles(id),
  add column if not exists due_date date,
  add column if not exists completed_at timestamptz,
  add column if not exists phase1_status public.phase1_milestone_status,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.milestones
set title = coalesce(title, name),
    due_date = coalesce(due_date, planned_date),
    phase1_status = coalesce(phase1_status, case status
      when 'pending' then 'not_started'::public.phase1_milestone_status
      when 'in_progress' then 'in_progress'::public.phase1_milestone_status
      when 'awaiting_external_party' then 'awaiting_external_party'::public.phase1_milestone_status
      when 'completed' then 'completed'::public.phase1_milestone_status
      when 'delayed' then 'delayed'::public.phase1_milestone_status
      when 'cancelled' then 'cancelled'::public.phase1_milestone_status
      else 'not_started'::public.phase1_milestone_status end),
    completed_at = coalesce(completed_at, case when status = 'completed' then updated_at else null end),
    category = coalesce(category, 'other'::public.phase1_milestone_category)
where title is null or due_date is null or phase1_status is null or category is null;

alter table public.tasks
  add column if not exists description text,
  add column if not exists milestone_id uuid references public.milestones(id),
  add column if not exists responsible_org_id uuid references public.organizations(id),
  add column if not exists assigned_user_id uuid references public.profiles(id),
  add column if not exists due_on date,
  add column if not exists phase1_status public.phase1_task_status,
  add column if not exists completed_at timestamptz,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.tasks
set assigned_user_id = coalesce(assigned_user_id, owner),
    due_on = coalesce(due_on, due_date::date),
    phase1_status = coalesce(phase1_status, case status
      when 'open' then 'open'::public.phase1_task_status
      when 'in_progress' then 'in_progress'::public.phase1_task_status
      when 'awaiting_response' then 'awaiting_response'::public.phase1_task_status
      when 'completed' then 'completed'::public.phase1_task_status
      when 'cancelled' then 'cancelled'::public.phase1_task_status
      else 'open'::public.phase1_task_status end),
    completed_at = coalesce(completed_at, case when status = 'completed' then updated_at else null end)
where assigned_user_id is null or due_on is null or phase1_status is null;

create table if not exists public.milestone_dependencies (
  transaction_id uuid not null references public.transactions(id),
  milestone_id uuid not null,
  depends_on_id uuid not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (milestone_id, depends_on_id),
  check (milestone_id <> depends_on_id),
  foreign key (milestone_id) references public.milestones(id),
  foreign key (depends_on_id) references public.milestones(id)
);

alter table public.transaction_events
  add column if not exists goods_step public.phase1_goods_step,
  add column if not exists title text,
  add column if not exists source_type public.phase1_event_source,
  add column if not exists source_reference text,
  add column if not exists evidence_document_id uuid references public.documents(id),
  add column if not exists recorded_by uuid references public.profiles(id),
  add column if not exists corrects_event_id uuid references public.transaction_events(id);
update public.transaction_events
set title = coalesce(title, event_type, 'Transaction update'),
    source_type = coalesce(source_type, case source
      when 'buyer' then 'buyer'::public.phase1_event_source
      when 'supplier' then 'supplier'::public.phase1_event_source
      when 'carrier' then 'carrier'::public.phase1_event_source
      when 'logistics' then 'logistics'::public.phase1_event_source
      when 'inspector' then 'inspector'::public.phase1_event_source
      else 'internal'::public.phase1_event_source end),
    event_date = coalesce(event_date, recorded_at),
    recorded_by = coalesce(recorded_by, (select t.internal_owner from public.transactions t where t.id = transaction_events.transaction_id))
where title is null or source_type is null or event_date is null or recorded_by is null;
update public.transaction_events set event_type = 'other'
where event_type not in (
  'stage_change','status_change','milestone_update','document_received','inspection',
  'shipment_update','issue_raised','decision','specification_change','payment_milestone_status','other'
);
create or replace function public.phase1_sync_transaction_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.title := coalesce(nullif(trim(new.title), ''), new.event_type, 'Transaction update');
  new.event_date := coalesce(new.event_date, new.recorded_at, now());
  new.recorded_at := coalesce(new.recorded_at, now());
  new.source_type := coalesce(new.source_type, case lower(coalesce(new.source, ''))
    when 'buyer' then 'buyer'::public.phase1_event_source
    when 'supplier' then 'supplier'::public.phase1_event_source
    when 'carrier' then 'carrier'::public.phase1_event_source
    when 'logistics' then 'logistics'::public.phase1_event_source
    when 'inspector' then 'inspector'::public.phase1_event_source
    else 'internal'::public.phase1_event_source end);
  new.source := coalesce(new.source, new.source_type::text);
  new.recorded_by := coalesce(new.recorded_by, auth.uid(),
    (select internal_owner from public.transactions where id = new.transaction_id));
  if new.corrects_event_id is not null and not exists (
    select 1 from public.transaction_events
    where id = new.corrects_event_id and transaction_id = new.transaction_id
  ) then
    raise exception 'Correction events must reference an event from the same transaction';
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_sync_transaction_event on public.transaction_events;
create trigger phase1_sync_transaction_event before insert on public.transaction_events
for each row execute function public.phase1_sync_transaction_event();
alter table public.transaction_events
  alter column title set not null,
  alter column event_date set not null,
  alter column source_type set not null,
  add constraint phase1_event_type_valid check (event_type in (
    'stage_change','status_change','milestone_update','document_received','inspection',
    'shipment_update','issue_raised','decision','specification_change','payment_milestone_status','other'
  )) not valid;
create index if not exists transaction_events_timeline_idx on public.transaction_events(transaction_id, event_date desc, recorded_at desc);

alter table public.inspections
  add column if not exists phase1_type public.phase1_inspection_type,
  add column if not exists inspection_scope text,
  add column if not exists inspection_criteria text,
  add column if not exists goods_description text,
  add column if not exists inspector_org_id uuid references public.organizations(id),
  add column if not exists inspector_name text,
  add column if not exists inspection_location text,
  add column if not exists scheduled_date date,
  add column if not exists outcome public.phase1_inspection_outcome,
  add column if not exists report_document_id uuid references public.documents(id),
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.inspections
set phase1_type = coalesce(phase1_type, case inspection_type
      when 'specialist' then 'specialist_partner_inspection'::public.phase1_inspection_type
      else 'basic_globxlink_check'::public.phase1_inspection_type end),
    inspection_scope = coalesce(inspection_scope, scope, 'Legacy inspection'),
    created_by = coalesce(created_by, (select t.internal_owner from public.transactions t where t.id = inspections.transaction_id))
where phase1_type is null or inspection_scope is null or created_by is null;
update public.inspections
set scope = coalesce(scope, inspection_scope),
    inspection_scope = coalesce(inspection_scope, scope, 'Legacy inspection');
update public.inspections set phase1_type = 'basic_globxlink_check'
where phase1_type = 'basic_globxlink_check' and inspection_type = 'basic';
update public.inspections set phase1_type = 'specialist_partner_inspection'
where phase1_type = 'specialist_partner_inspection' and inspection_type = 'specialist';
alter table public.inspections
  alter column scope set not null,
  alter column inspection_scope set not null;
alter table public.documents
  add constraint documents_inspection_id_fkey foreign key (inspection_id) references public.inspections(id);

alter table public.issues
  add column if not exists category public.phase1_issue_category,
  add column if not exists priority public.phase1_priority,
  add column if not exists internal_owner_id uuid references public.profiles(id),
  add column if not exists responsible_org_id uuid references public.organizations(id),
  add column if not exists next_action text,
  add column if not exists due_date date,
  add column if not exists resolved_at timestamptz,
  add column if not exists resolution_notes text,
  add column if not exists reopen_count integer not null default 0,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.issues
set internal_owner_id = coalesce(internal_owner_id, owner),
    created_by = coalesce(created_by, owner),
    priority = coalesce(priority, case severity
      when 'critical' then 'critical'::public.phase1_priority
      when 'high' then 'high'::public.phase1_priority
      when 'low' then 'low'::public.phase1_priority
      else 'normal'::public.phase1_priority end),
    next_action = coalesce(next_action, nullif(next_action, ''), 'Review and determine next action'),
    due_date = coalesce(due_date, deadline, current_date),
    resolution_notes = coalesce(resolution_notes, resolution),
    resolved_at = coalesce(resolved_at, case when status in ('resolved','closed') then created_at end),
    category = coalesce(category, 'other'::public.phase1_issue_category)
where internal_owner_id is null or next_action is null or due_date is null or category is null or created_by is null;
update public.issues
set resolution_notes = coalesce(resolution_notes, nullif(resolution, ''), 'Legacy closed issue; resolution details were not recorded'),
    resolved_at = coalesce(resolved_at, created_at)
where status in ('resolved','closed') and coalesce(trim(resolution_notes), '') = '';

alter table public.issue_updates
  add column if not exists from_status text,
  add column if not exists to_status text,
  add column if not exists note text,
  add column if not exists updated_by uuid references public.profiles(id);
update public.issue_updates
set note = coalesce(note, update_text),
    updated_by = coalesce(updated_by, created_by)
where note is null or updated_by is null;

alter table public.decisions
  add column if not exists decision_title text,
  add column if not exists decision_description text,
  add column if not exists decision_maker text,
  add column if not exists decision_date timestamptz,
  add column if not exists reason text,
  add column if not exists related_issue_id uuid references public.issues(id),
  add column if not exists evidence_document_id uuid references public.documents(id),
  add column if not exists recorded_by uuid references public.profiles(id),
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists updated_by uuid references public.profiles(id);
update public.decisions
set decision_title = coalesce(decision_title, decision),
    decision_description = coalesce(decision_description, decision),
    decision_maker = coalesce(decision_maker, 'Legacy record'),
    decision_date = coalesce(decision_date, decided_at),
    reason = coalesce(reason, rationale, 'Not recorded'),
    recorded_by = coalesce(recorded_by, decided_by),
    created_by = coalesce(created_by, decided_by),
    updated_by = coalesce(updated_by, decided_by)
where decision_title is null or decision_description is null or decision_maker is null
  or decision_date is null or reason is null or created_by is null or updated_by is null;

create or replace function public.phase1_copy_checklist_template()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.checklist_template_id is not null then
    if not exists (
      select 1 from public.checklist_templates
      where id = new.checklist_template_id and is_active
    ) then
      raise exception 'Checklist template is missing or inactive';
    end if;
    insert into public.transaction_checklist_items (
      transaction_id, template_item_id, stage, name, is_mandatory, mandatory,
      required_document_type, created_by
    )
    select new.id, item.id, item.stage, item.name, item.is_mandatory,
      item.is_mandatory, item.required_document_type, new.created_by
    from public.checklist_template_items item
    where item.template_id = new.checklist_template_id
    order by item.sort_order, item.id;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_copy_checklist_template on public.transactions;
create trigger phase1_copy_checklist_template after insert on public.transactions
for each row execute function public.phase1_copy_checklist_template();

create or replace function public.phase1_seed_transaction_parties()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.buyer_id is not null then
    insert into public.transaction_parties (transaction_id, organization_id, role, created_by)
    values (new.id, new.buyer_id, 'buyer', new.created_by)
    on conflict (transaction_id, organization_id, role) do nothing;
  end if;
  if new.supplier_id is not null then
    insert into public.transaction_parties (transaction_id, organization_id, role, created_by)
    values (new.id, new.supplier_id, 'supplier', new.created_by)
    on conflict (transaction_id, organization_id, role) do nothing;
  end if;
  return new;
end;
$$;
create or replace function public.phase1_sync_party_to_transaction()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'buyer' then
    update public.transactions set buyer_id = new.organization_id, updated_by = new.created_by
    where id = new.transaction_id and buyer_id is distinct from new.organization_id;
  elsif new.role = 'supplier' then
    update public.transactions set supplier_id = new.organization_id, updated_by = new.created_by
    where id = new.transaction_id and supplier_id is distinct from new.organization_id;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_seed_transaction_parties on public.transactions;
create trigger phase1_seed_transaction_parties after insert on public.transactions
for each row execute function public.phase1_seed_transaction_parties();
drop trigger if exists phase1_sync_party_to_transaction on public.transaction_parties;
create trigger phase1_sync_party_to_transaction after insert on public.transaction_parties
for each row execute function public.phase1_sync_party_to_transaction();

alter table public.audit_log
  add column if not exists previous_value jsonb,
  add column if not exists new_value jsonb,
  add column if not exists at timestamptz;
update public.audit_log
set at = coalesce(at, created_at),
    new_value = coalesce(new_value, details)
where at is null or new_value is null;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id),
  notification_type text not null,
  title text not null,
  body text not null,
  transaction_id uuid references public.transactions(id),
  entity_type text,
  entity_id uuid,
  dedupe_key text unique,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_recipient_unread_idx
  on public.notifications(recipient_id, created_at desc) where read_at is null;

create table if not exists public.phase1_idempotency (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id),
  idempotency_key text not null,
  operation text not null,
  response_body jsonb,
  created_at timestamptz not null default now(),
  unique (actor_id, idempotency_key, operation)
);

create or replace function public.phase1_audit_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  before_row jsonb;
  after_row jsonb;
  row_data jsonb;
  entity_id_value uuid;
  actor_value uuid;
  action_value text;
begin
  if tg_op = 'DELETE' then
    before_row := to_jsonb(old);
    row_data := before_row;
  else
    after_row := to_jsonb(new);
    row_data := after_row;
    if tg_op = 'UPDATE' then before_row := to_jsonb(old); end if;
  end if;

  entity_id_value := coalesce(
    nullif(row_data->>'id', '')::uuid,
    nullif(row_data->>'milestone_id', '')::uuid
  );
  actor_value := coalesce(
    auth.uid(),
    nullif(coalesce(row_data->>'updated_by', row_data->>'created_by', row_data->>'recorded_by',
      row_data->>'checked_by', row_data->>'uploaded_by', row_data->>'completed_by',
      row_data->>'prepared_by'), '')::uuid
  );
  action_value := case
    when tg_op = 'INSERT' then 'created'
    when tg_op = 'DELETE' then 'deleted'
    when row_data ? 'archived_at' and (row_data->>'archived_at') is distinct from (before_row->>'archived_at') then 'archived'
    when row_data ? 'status' and (row_data->>'status') is distinct from (before_row->>'status') then 'status_changed'
    when row_data ? 'phase1_status' and (row_data->>'phase1_status') is distinct from (before_row->>'phase1_status') then 'status_changed'
    else 'updated'
  end;
  insert into public.audit_log (actor_id, entity_type, entity_id, action, details, previous_value, new_value, at)
  values (actor_value, tg_table_name, entity_id_value, action_value, '{}'::jsonb, before_row, after_row, now());
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function public.phase1_touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.phase1_sync_legacy_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'organizations' then
    if tg_op = 'INSERT' then
      new.legal_name := coalesce(new.legal_name, new.name);
      new.name := coalesce(new.name, new.legal_name);
    elsif new.legal_name is distinct from old.legal_name then
      new.name := new.legal_name;
    elsif new.name is distinct from old.name then
      new.legal_name := new.name;
    end if;
    if new.phase1_type is not null then
      new.organization_type := case new.phase1_type
        when 'bank_financial' then 'bank_financial'
        else new.phase1_type::text end;
    end if;
  elsif tg_table_name = 'contacts' then
    if tg_op = 'INSERT' then
      new.full_name := coalesce(new.full_name, new.name);
      new.name := coalesce(new.name, new.full_name);
      new.position := coalesce(new.position, new.role_title);
      new.role_title := coalesce(new.role_title, new.position);
      new.is_primary := coalesce(new.is_primary, new.primary_contact, false);
      new.primary_contact := new.is_primary;
    else
      if new.full_name is distinct from old.full_name then new.name := new.full_name;
      elsif new.name is distinct from old.name then new.full_name := new.name; end if;
      if new.position is distinct from old.position then new.role_title := new.position;
      elsif new.role_title is distinct from old.role_title then new.position := new.role_title; end if;
      if new.is_primary is distinct from old.is_primary then new.primary_contact := new.is_primary;
      elsif new.primary_contact is distinct from old.primary_contact then new.is_primary := new.primary_contact; end if;
    end if;
  elsif tg_table_name = 'transactions' then
    if tg_op = 'INSERT' then
      new.reference := coalesce(new.transaction_ref, new.reference);
      new.transaction_ref := coalesce(new.transaction_ref, new.reference);
      new.stage := coalesce(new.current_stage, new.stage);
      new.current_stage := coalesce(new.current_stage, new.stage);
      new.product := coalesce(new.product_name, new.product);
      new.product_name := coalesce(new.product_name, new.product);
      if new.corridor_direction is null or (
        new.corridor_direction = 'other' and lower(coalesce(new.corridor, '')) in
          ('türkiye to africa', 'turkiye_to_africa', 'turkey to africa',
           'africa to türkiye', 'africa_to_turkiye', 'africa to turkey')
      ) then
        new.corridor_direction := case lower(coalesce(new.corridor, ''))
          when 'türkiye to africa' then 'turkiye_to_africa'::public.phase1_corridor
          when 'turkiye_to_africa' then 'turkiye_to_africa'::public.phase1_corridor
          when 'africa to türkiye' then 'africa_to_turkiye'::public.phase1_corridor
          when 'africa_to_turkiye' then 'africa_to_turkiye'::public.phase1_corridor
          else 'other'::public.phase1_corridor end;
      end if;
      new.corridor := case new.corridor_direction
        when 'turkiye_to_africa' then 'Türkiye to Africa'
        when 'africa_to_turkiye' then 'Africa to Türkiye'
        else coalesce(nullif(new.corridor, ''), 'Other') end;
    else
      if new.transaction_ref is distinct from old.transaction_ref then new.reference := new.transaction_ref;
      elsif new.reference is distinct from old.reference then new.transaction_ref := new.reference; end if;
      if new.current_stage is distinct from old.current_stage then new.stage := new.current_stage;
      elsif new.stage is distinct from old.stage then new.current_stage := new.stage; end if;
      if new.product_name is distinct from old.product_name then new.product := new.product_name;
      elsif new.product is distinct from old.product then new.product_name := new.product; end if;
      if new.corridor_direction is distinct from old.corridor_direction then
        new.corridor := case new.corridor_direction
          when 'turkiye_to_africa' then 'Türkiye to Africa'
          when 'africa_to_turkiye' then 'Africa to Türkiye'
          else 'Other' end;
      elsif new.corridor is distinct from old.corridor then
        new.corridor_direction := case lower(coalesce(new.corridor, ''))
          when 'türkiye to africa' then 'turkiye_to_africa'::public.phase1_corridor
          when 'turkiye_to_africa' then 'turkiye_to_africa'::public.phase1_corridor
          when 'africa to türkiye' then 'africa_to_turkiye'::public.phase1_corridor
          when 'africa_to_turkiye' then 'africa_to_turkiye'::public.phase1_corridor
          else 'other'::public.phase1_corridor end;
      end if;
    end if;
  elsif tg_table_name = 'checklist_templates' then
    if tg_op = 'INSERT' then
      new.is_active := coalesce(new.is_active, new.active, true);
      new.active := new.is_active;
    elsif new.is_active is distinct from old.is_active then
      new.active := new.is_active;
    elsif new.active is distinct from old.active then
      new.is_active := new.active;
    end if;
  elsif tg_table_name = 'documents' then
    if tg_op = 'INSERT' then
      new.document_name := coalesce(new.document_name, new.name);
      new.name := coalesce(new.name, new.document_name);
      new.storage_key := coalesce(new.storage_key, new.storage_path);
      new.storage_path := coalesce(new.storage_path, new.storage_key);
      new.is_restricted := coalesce(new.is_restricted, new.restricted, true);
      new.restricted := new.is_restricted;
      new.document_type := coalesce(new.document_type, case lower(coalesce(new.category, ''))
        when 'registration' then 'registration'::public.phase1_document_type
        when 'invoice' then 'invoice'::public.phase1_document_type
        when 'contract' then 'contract'::public.phase1_document_type
        when 'specification' then 'specification'::public.phase1_document_type
        when 'packing_list' then 'packing_list'::public.phase1_document_type
        when 'certificate' then 'certificate'::public.phase1_document_type
        when 'inspection_report' then 'inspection_report'::public.phase1_document_type
        when 'shipping_document' then 'shipping_document'::public.phase1_document_type
        when 'photo_video' then 'photo_video'::public.phase1_document_type
        else 'other'::public.phase1_document_type end);
      new.category := coalesce(new.category, new.document_type::text);
      new.source_party := coalesce(new.source_party, 'Internal upload');
    else
      if new.document_name is distinct from old.document_name then new.name := new.document_name;
      elsif new.name is distinct from old.name then new.document_name := new.name; end if;
      if new.storage_key is distinct from old.storage_key then new.storage_path := new.storage_key;
      elsif new.storage_path is distinct from old.storage_path then new.storage_key := new.storage_path; end if;
      if new.is_restricted is distinct from old.is_restricted then new.restricted := new.is_restricted;
      elsif new.restricted is distinct from old.restricted then new.is_restricted := new.restricted; end if;
    end if;
  elsif tg_table_name = 'milestones' then
    if tg_op = 'INSERT' then
      new.title := coalesce(new.title, new.name);
      new.name := coalesce(new.name, new.title);
      new.due_date := coalesce(new.due_date, new.planned_date);
      new.planned_date := coalesce(new.planned_date, new.due_date);
      new.phase1_status := coalesce(new.phase1_status, case new.status
        when 'pending' then 'not_started'::public.phase1_milestone_status
        else new.status::public.phase1_milestone_status end);
      new.status := case new.phase1_status
        when 'not_started' then 'pending'
        else new.phase1_status::text end;
    else
      if new.title is distinct from old.title then new.name := new.title;
      elsif new.name is distinct from old.name then new.title := new.name; end if;
      if new.due_date is distinct from old.due_date then new.planned_date := new.due_date;
      elsif new.planned_date is distinct from old.planned_date then new.due_date := new.planned_date; end if;
      if new.phase1_status is distinct from old.phase1_status then
        new.status := case new.phase1_status
          when 'not_started' then 'pending'
          else new.phase1_status::text end;
      elsif new.status is distinct from old.status then
        new.phase1_status := case new.status
          when 'pending' then 'not_started'::public.phase1_milestone_status
          else new.status::public.phase1_milestone_status end;
      end if;
    end if;
  elsif tg_table_name = 'tasks' then
    if tg_op = 'INSERT' then
      new.owner := coalesce(new.assigned_user_id, new.owner);
      new.assigned_user_id := coalesce(new.assigned_user_id, new.owner);
      new.due_on := coalesce(new.due_on, new.due_date::date);
      if new.due_on is not null then new.due_date := new.due_on::timestamptz; end if;
      new.phase1_status := coalesce(new.phase1_status, new.status::public.phase1_task_status);
      new.status := new.phase1_status::text;
    else
      if new.assigned_user_id is distinct from old.assigned_user_id then new.owner := new.assigned_user_id;
      elsif new.owner is distinct from old.owner then new.assigned_user_id := new.owner; end if;
      if new.due_on is distinct from old.due_on then new.due_date := new.due_on::timestamptz;
      elsif new.due_date is distinct from old.due_date then new.due_on := new.due_date::date; end if;
      if new.phase1_status is distinct from old.phase1_status then new.status := new.phase1_status::text;
      elsif new.status is distinct from old.status then new.phase1_status := new.status::public.phase1_task_status; end if;
    end if;
  elsif tg_table_name = 'inspections' then
    if tg_op = 'INSERT' then
      new.inspection_scope := coalesce(new.inspection_scope, new.scope);
      new.scope := coalesce(new.scope, new.inspection_scope);
      new.inspection_type := coalesce(new.inspection_type, case new.phase1_type
        when 'specialist_partner_inspection' then 'specialist'
        else 'basic' end);
      if new.phase1_type is null then
        new.phase1_type := case new.inspection_type
          when 'specialist' then 'specialist_partner_inspection'::public.phase1_inspection_type
          else 'basic_globxlink_check'::public.phase1_inspection_type end;
      end if;
    elsif new.phase1_type is distinct from old.phase1_type then
      new.inspection_type := case new.phase1_type
        when 'specialist_partner_inspection' then 'specialist'
        else 'basic' end;
    elsif new.inspection_type is distinct from old.inspection_type then
      new.phase1_type := case new.inspection_type
        when 'specialist' then 'specialist_partner_inspection'::public.phase1_inspection_type
        else 'basic_globxlink_check'::public.phase1_inspection_type end;
    end if;
    if tg_op = 'UPDATE' then
      if new.inspection_scope is distinct from old.inspection_scope then new.scope := new.inspection_scope;
      elsif new.scope is distinct from old.scope then new.inspection_scope := new.scope; end if;
    end if;
  end if;
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['profiles','public_enquiries','organizations','contacts','transactions','documents','milestones','tasks','checklist_templates','inspections'] loop
    execute format('drop trigger if exists phase1_sync_legacy_fields on public.%1$I', table_name);
    execute format('create trigger phase1_sync_legacy_fields before insert or update on public.%1$I for each row execute function public.phase1_sync_legacy_fields()', table_name);
  end loop;
  foreach table_name in array array['profiles','organizations','contacts','milestones','tasks'] loop
    execute format('drop trigger if exists phase1_touch_updated_at on public.%1$I', table_name);
    execute format('create trigger phase1_touch_updated_at before update on public.%1$I for each row execute function public.phase1_touch_updated_at()', table_name);
  end loop;
end $$;

create or replace function public.phase1_transaction_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor_value uuid;
  event_title text;
begin
  if new.status = 'completed' and exists (
    select 1 from public.transaction_checklist_items item
    where item.transaction_id = new.id
      and item.is_mandatory
      and item.status not in ('done','not_applicable')
  ) then
    raise exception 'Mandatory checklist items must be completed before closing the transaction';
  end if;
  if new.current_stage is distinct from old.current_stage or new.status is distinct from old.status then
    actor_value := coalesce(auth.uid(), new.updated_by);
    if actor_value is null then
      raise exception 'Changing transaction stage or status requires an authenticated actor';
    end if;
    event_title := format('Stage %s → %s; status %s → %s',
      old.current_stage, new.current_stage, old.status, new.status);
    insert into public.transaction_events
      (transaction_id, track, event_type, title, description, event_date, recorded_at, recorded_by, source_type)
    values
      (new.id, 'transaction', case when new.current_stage is distinct from old.current_stage then 'stage_change' else 'status_change' end,
       event_title, event_title, now(), now(), actor_value, 'internal');
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.phase1_validate_transaction_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.internal_owner is not null
    and (tg_op = 'INSERT' or new.internal_owner is distinct from old.internal_owner)
    and not exists (
      select 1 from public.profiles
      where id = new.internal_owner and active and role in ('admin','operations')
    ) then
    raise exception 'Transaction owner must be an active admin or operations user';
  end if;
  if new.buyer_id is not null
    and (tg_op = 'INSERT' or new.buyer_id is distinct from old.buyer_id)
    and not exists (
      select 1 from public.organizations
      where id = new.buyer_id and phase1_type = 'buyer'
    ) then
    raise exception 'Transaction buyer must be an organization classified as a buyer';
  end if;
  if new.supplier_id is not null
    and (tg_op = 'INSERT' or new.supplier_id is distinct from old.supplier_id)
    and not exists (
      select 1 from public.organizations
      where id = new.supplier_id and phase1_type = 'supplier'
    ) then
    raise exception 'Transaction supplier must be an organization classified as a supplier';
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_validate_transaction_owner on public.transactions;
create trigger phase1_validate_transaction_owner before insert or update on public.transactions
for each row execute function public.phase1_validate_transaction_owner();

create or replace function public.phase1_validate_task_assignment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.assigned_user_id is not null and not exists (
    select 1 from public.profiles
    where id = new.assigned_user_id and active and role in ('admin','operations')
  ) then
    raise exception 'Task assignee must be an active admin or operations user';
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_validate_task_assignment on public.tasks;
create trigger phase1_validate_task_assignment before insert or update on public.tasks
for each row execute function public.phase1_validate_task_assignment();

create or replace function public.phase1_issue_history()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor_value uuid;
begin
  actor_value := coalesce(auth.uid(), new.updated_by, new.internal_owner_id, new.owner);
  if tg_op = 'INSERT' then
    insert into public.issue_updates(issue_id, from_status, to_status, note, updated_by, created_by, update_text)
    values (new.id, null, coalesce(new.status, 'open'), 'Issue created', actor_value, actor_value, 'Issue created');
  elsif new.status is distinct from old.status then
    if new.status = 'open' and old.status in ('resolved','closed') then
      new.reopen_count := old.reopen_count + 1;
    end if;
    insert into public.issue_updates(issue_id, from_status, to_status, note, updated_by, created_by, update_text)
    values (new.id, old.status, new.status, 'Status changed', actor_value, actor_value, 'Status changed');
  end if;
  return new;
end;
$$;

create or replace function public.phase1_forbid_mutation()
returns trigger language plpgsql as $$
begin
  raise exception '% is append-only; add a correction record instead', tg_table_name;
end;
$$;

create or replace function public.phase1_forbid_hard_delete()
returns trigger language plpgsql as $$
begin
  raise exception 'Hard deletes are disabled for %. Archive or close the record instead', tg_table_name;
end;
$$;

create or replace function public.phase1_forbid_profile_delete()
returns trigger language plpgsql as $$
begin
  raise exception 'Profiles cannot be deleted; suspend the account instead';
end;
$$;

drop trigger if exists phase1_transaction_change on public.transactions;
create trigger phase1_transaction_change before update on public.transactions
for each row execute function public.phase1_transaction_change();
drop trigger if exists phase1_issue_history on public.issues;
create trigger phase1_issue_history before insert or update on public.issues
for each row execute function public.phase1_issue_history();
drop trigger if exists phase1_events_append_only on public.transaction_events;
create trigger phase1_events_append_only before update or delete on public.transaction_events
for each row execute function public.phase1_forbid_mutation();
drop trigger if exists phase1_audit_append_only on public.audit_log;
create trigger phase1_audit_append_only before update or delete on public.audit_log
for each row execute function public.phase1_forbid_mutation();
drop trigger if exists phase1_issue_updates_append_only on public.issue_updates;
create trigger phase1_issue_updates_append_only before update or delete on public.issue_updates
for each row execute function public.phase1_forbid_mutation();
drop trigger if exists phase1_profile_no_delete on public.profiles;
create trigger phase1_profile_no_delete before delete on public.profiles
for each row execute function public.phase1_forbid_profile_delete();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles','public_enquiries','organizations','contacts','transactions','transaction_parties','requirements','verifications',
    'checklist_templates','checklist_template_items','transaction_checklist_items','assessments',
    'assessment_items','documents','milestones','milestone_dependencies','tasks','inspections',
    'issues','decisions'
  ] loop
    execute format('drop trigger if exists phase1_audit_%1$s on public.%1$I', table_name);
    execute format('create trigger phase1_audit_%1$s after insert or update on public.%1$I for each row execute function public.phase1_audit_row()', table_name);
  end loop;
  foreach table_name in array array[
    'public_enquiries','organizations','contacts','transactions','transaction_parties','requirements','verifications',
    'checklist_templates','checklist_template_items','transaction_checklist_items','assessments',
    'assessment_items','documents','milestones','milestone_dependencies','tasks','inspections',
    'issues','decisions'
  ] loop
    execute format('drop trigger if exists phase1_no_hard_delete on public.%1$I', table_name);
    execute format('create trigger phase1_no_hard_delete before delete on public.%1$I for each row execute function public.phase1_forbid_hard_delete()', table_name);
  end loop;
end $$;

create or replace function public.create_requirement_version(
  p_transaction_id uuid,
  p_requirement_key uuid,
  p_category public.phase1_requirement_category,
  p_description text,
  p_expected_value text,
  p_tolerance text,
  p_unit text,
  p_source text,
  p_change_reason text,
  p_change_approved_by text,
  p_actor uuid
) returns public.requirements
language plpgsql security definer set search_path = public as $$
declare
  current_requirement public.requirements%rowtype;
  created_requirement public.requirements%rowtype;
begin
  if p_actor is null or not exists (
    select 1 from public.profiles where id = p_actor and active and role in ('admin','operations')
  ) then raise exception 'Not authorized'; end if;
  if coalesce(trim(p_change_reason), '') = '' or coalesce(trim(p_change_approved_by), '') = '' then
    raise exception 'A version change requires a reason and approver';
  end if;
  select * into current_requirement from public.requirements
  where requirement_key = p_requirement_key and phase1_status <> 'superseded'
  for update;
  if not found or current_requirement.transaction_id <> p_transaction_id then
    raise exception 'Current requirement version not found';
  end if;
  if current_requirement.phase1_status <> 'confirmed' then
    raise exception 'Only a confirmed requirement can be versioned';
  end if;
  perform set_config('app.phase1_requirement_version', 'on', true);
  update public.requirements set phase1_status = 'superseded', updated_by = p_actor
  where id = current_requirement.id;
  insert into public.requirements (
    transaction_id, requirement_key, version, category, description, expected_value, tolerance, unit,
    source, phase1_status, change_reason, change_approved_by, created_by
  ) values (
    p_transaction_id, p_requirement_key, current_requirement.version + 1, p_category, p_description,
    p_expected_value, p_tolerance, p_unit, p_source, 'draft', p_change_reason, p_change_approved_by, p_actor
  ) returning * into created_requirement;
  return created_requirement;
end;
$$;

create or replace function public.create_document_version(
  p_document_key uuid,
  p_transaction_id uuid,
  p_organization_id uuid,
  p_document_type public.phase1_document_type,
  p_document_name text,
  p_storage_key text,
  p_mime_type text,
  p_size_bytes bigint,
  p_sha256 char(64),
  p_source_party text,
  p_document_date date,
  p_uploaded_by uuid,
  p_is_restricted boolean,
  p_expiry_date date,
  p_notes text
) returns public.documents
language plpgsql security definer set search_path = public as $$
declare
  next_version integer;
  result_row public.documents%rowtype;
begin
  if p_uploaded_by is null or not exists (
    select 1 from public.profiles where id = p_uploaded_by and active and role in ('admin','operations')
  ) then raise exception 'Not authorized'; end if;
  if p_transaction_id is null and p_organization_id is null then
    raise exception 'Document must belong to a transaction or organization';
  end if;
  if p_size_bytes <= 0 or p_size_bytes > 20971520 then raise exception 'Document size is invalid'; end if;
  if p_document_key is not null and exists (
    select 1 from public.documents
    where document_key = p_document_key
      and (transaction_id is distinct from p_transaction_id
        or organization_id is distinct from p_organization_id)
  ) then
    raise exception 'A document version must belong to the same transaction or organization';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce(p_document_key::text, p_storage_key), 0));
  if p_document_key is not null then
    select coalesce(max(version_number), 0) + 1 into next_version
    from public.documents where document_key = p_document_key;
  else
    p_document_key := gen_random_uuid();
    next_version := 1;
  end if;
  if next_version > 1 then
    update public.documents set review_status = 'superseded', updated_by = p_uploaded_by
    where document_key = p_document_key and version_number = next_version - 1;
  end if;
  insert into public.documents (
    document_key, version_number, transaction_id, organization_id, document_type, document_name,
    name, storage_key, storage_path, mime_type, size_bytes, sha256, source_party, document_date,
    uploaded_by, uploaded_at, review_status, is_restricted, restricted, expiry_date, notes, created_by, updated_by
  ) values (
    p_document_key, next_version, p_transaction_id, p_organization_id, p_document_type, p_document_name,
    p_document_name, p_storage_key, p_storage_key, p_mime_type, p_size_bytes, p_sha256, p_source_party,
    p_document_date, p_uploaded_by, now(), 'not_reviewed', coalesce(p_is_restricted, true),
    coalesce(p_is_restricted, true), p_expiry_date, p_notes, p_uploaded_by, p_uploaded_by
  ) returning * into result_row;
  return result_row;
end;
$$;

create or replace function public.create_phase1_assessment(
  p_transaction_id uuid,
  p_actor uuid,
  p_summary text,
  p_issued boolean,
  p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  next_version integer;
  assessment_row public.assessments%rowtype;
  item jsonb;
  inserted_items jsonb := '[]'::jsonb;
  inserted_item public.assessment_items%rowtype;
begin
  if p_actor is null or not exists (
    select 1 from public.profiles where id = p_actor and active and role in ('admin','operations')
  ) then raise exception 'Not authorized'; end if;
  if coalesce(jsonb_typeof(p_items), '') <> 'array' or jsonb_array_length(p_items) > 250 then
    raise exception 'Assessment items must be an array of at most 250 entries';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_transaction_id::text, 1));
  select coalesce(max(version), 0) + 1 into next_version
  from public.assessments where transaction_id = p_transaction_id;
  insert into public.assessments(transaction_id, version, prepared_by, issued_at, summary)
  values (p_transaction_id, next_version, p_actor, case when p_issued then now() else null end, p_summary)
  returning * into assessment_row;

  for item in select value from jsonb_array_elements(p_items) loop
    insert into public.assessment_items (
      assessment_id, section, description, responsible_party, linked_task_id, sort_order, created_by
    ) values (
      assessment_row.id,
      (item->>'section')::public.phase1_assessment_section,
      trim(item->>'description'),
      nullif(trim(item->>'responsible_party'), ''),
      nullif(item->>'linked_task_id', '')::uuid,
      coalesce(nullif(item->>'sort_order', '')::integer, 0),
      p_actor
    ) returning * into inserted_item;
    inserted_items := inserted_items || to_jsonb(inserted_item);
  end loop;
  return jsonb_build_object('assessment', to_jsonb(assessment_row), 'items', inserted_items);
end;
$$;

create or replace function public.create_organization_contact(
  p_organization_id uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_position text,
  p_preferred_language text,
  p_is_primary boolean,
  p_notes text,
  p_actor uuid
) returns public.contacts
language plpgsql security definer set search_path = public as $$
declare
  contact_row public.contacts%rowtype;
begin
  if p_actor is null or not exists (
    select 1 from public.profiles where id = p_actor and active and role in ('admin','operations')
  ) then raise exception 'Not authorized'; end if;
  if p_is_primary then
    update public.contacts set is_primary = false, primary_contact = false, updated_by = p_actor
    where organization_id = p_organization_id and coalesce(is_primary, primary_contact, false);
  end if;
  insert into public.contacts (
    organization_id, name, full_name, email, phone, role_title, position,
    preferred_language, primary_contact, is_primary, notes, created_by, updated_by
  ) values (
    p_organization_id, trim(p_name), trim(p_name), nullif(trim(p_email), ''),
    nullif(trim(p_phone), ''), nullif(trim(p_position), ''), nullif(trim(p_position), ''),
    nullif(trim(p_preferred_language), ''), coalesce(p_is_primary, false),
    coalesce(p_is_primary, false), p_notes, p_actor, p_actor
  ) returning * into contact_row;
  return contact_row;
end;
$$;

create or replace function public.set_primary_organization_contact(
  p_contact_id uuid,
  p_actor uuid
) returns public.contacts
language plpgsql security definer set search_path = public as $$
declare
  organization_id_value uuid;
  contact_row public.contacts%rowtype;
begin
  if p_actor is null or not exists (
    select 1 from public.profiles where id = p_actor and active and role in ('admin','operations')
  ) then raise exception 'Not authorized'; end if;
  select organization_id into organization_id_value from public.contacts where id = p_contact_id for update;
  if not found then raise exception 'Contact not found'; end if;
  update public.contacts set is_primary = false, primary_contact = false, updated_by = p_actor
  where organization_id = organization_id_value and coalesce(is_primary, primary_contact, false);
  update public.contacts set is_primary = true, primary_contact = true, updated_by = p_actor
  where id = p_contact_id returning * into contact_row;
  return contact_row;
end;
$$;

create or replace function public.create_checklist_template_version(
  p_template_key uuid,
  p_name text,
  p_corridor text,
  p_sector text,
  p_actor uuid,
  p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  template_key_value uuid := coalesce(p_template_key, gen_random_uuid());
  next_version integer := 1;
  template_row public.checklist_templates%rowtype;
  item jsonb;
  item_row public.checklist_template_items%rowtype;
  inserted_items jsonb := '[]'::jsonb;
begin
  if p_actor is null or not exists (
    select 1 from public.profiles where id = p_actor and active and role = 'admin'
  ) then raise exception 'Not authorized'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Template name is required'; end if;
  if coalesce(jsonb_typeof(p_items), '') <> 'array' or jsonb_array_length(p_items) > 250 then
    raise exception 'Template items must be an array of at most 250 entries';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(template_key_value::text, 2));
  if p_template_key is not null then
    select * into template_row from public.checklist_templates
    where template_key = template_key_value and is_active
    order by version desc limit 1 for update;
    if not found then raise exception 'Active checklist template version not found'; end if;
    next_version := template_row.version + 1;
    update public.checklist_templates set is_active = false, active = false
    where template_key = template_key_value and is_active;
  end if;
  insert into public.checklist_templates (
    template_key, version, name, corridor, sector, active, is_active, created_by
  ) values (
    template_key_value, next_version, trim(p_name), nullif(trim(p_corridor), ''),
    nullif(trim(p_sector), ''), true, true, p_actor
  ) returning * into template_row;
  for item in select value from jsonb_array_elements(p_items) loop
    insert into public.checklist_template_items (
      template_id, name, mandatory, is_mandatory, stage, guidance, required_document_type, created_by, updated_by
    ) values (
      template_row.id, trim(item->>'name'),
      coalesce((item->>'is_mandatory')::boolean, false),
      coalesce((item->>'is_mandatory')::boolean, false),
      coalesce(nullif(trim(item->>'stage'), ''), 'verify'),
      nullif(trim(item->>'guidance'), ''),
      nullif(item->>'required_document_type', '')::public.phase1_document_type,
      p_actor, p_actor
    ) returning * into item_row;
    inserted_items := inserted_items || to_jsonb(item_row);
  end loop;
  return jsonb_build_object('template', to_jsonb(template_row), 'items', inserted_items);
end;
$$;

create or replace function public.phase1_check_milestone_dependency()
returns trigger language plpgsql set search_path = public as $$
declare
  cycle_found boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.transaction_id::text, 3));
  if new.milestone_id = new.depends_on_id then raise exception 'A milestone cannot depend on itself'; end if;
  if not exists(select 1 from public.milestones where id = new.milestone_id and transaction_id = new.transaction_id)
     or not exists(select 1 from public.milestones where id = new.depends_on_id and transaction_id = new.transaction_id) then
    raise exception 'Dependencies must belong to the same transaction';
  end if;
  with recursive dependency_path(id) as (
    select new.depends_on_id
    union
    select d.depends_on_id
    from public.milestone_dependencies d
    join dependency_path p on d.milestone_id = p.id
  )
  select exists(select 1 from dependency_path where id = new.milestone_id) into cycle_found;
  if cycle_found then raise exception 'Milestone dependency would create a cycle'; end if;
  return new;
end;
$$;
drop trigger if exists phase1_check_milestone_dependency on public.milestone_dependencies;
create trigger phase1_check_milestone_dependency before insert or update on public.milestone_dependencies
for each row execute function public.phase1_check_milestone_dependency();

create or replace function public.phase1_notify_task_assignment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.assigned_user_id is not null
    and (tg_op = 'INSERT' or new.assigned_user_id is distinct from old.assigned_user_id) then
    insert into public.notifications (recipient_id, notification_type, title, body, transaction_id, entity_type, entity_id, dedupe_key)
    values (new.assigned_user_id, 'task_assigned', 'Task assigned', new.title, new.transaction_id,
      'task', new.id, 'task-assigned:' || new.id::text || ':' || new.assigned_user_id::text || ':' || coalesce(new.updated_at::text, now()::text))
    on conflict (dedupe_key) do nothing;
  end if;
  return new;
end;
$$;

create or replace function public.phase1_notify_mandatory_checklist()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  owner_id uuid;
begin
  if new.is_mandatory and new.status = 'open' then
    select internal_owner into owner_id from public.transactions where id = new.transaction_id;
    if owner_id is not null then
      insert into public.notifications (
        recipient_id, notification_type, title, body, transaction_id, entity_type, entity_id, dedupe_key
      ) values (
        owner_id, 'mandatory_checklist_item', 'Mandatory checklist item is open', new.name,
        new.transaction_id, 'checklist_item', new.id, 'mandatory-checklist:' || new.id::text
      ) on conflict (dedupe_key) do nothing;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_mandatory_checklist_notification on public.transaction_checklist_items;
create trigger phase1_mandatory_checklist_notification after insert on public.transaction_checklist_items
for each row execute function public.phase1_notify_mandatory_checklist();

alter table public.transactions
  add constraint phase1_active_requires_buyer_owner
    check (status not in ('active','on_hold','completed') or (buyer_id is not null and internal_owner is not null)) not valid,
  add constraint phase1_completed_requires_date
    check (status <> 'completed' or actual_completion_date is not null) not valid,
  add constraint phase1_cancelled_requires_reason
    check (status <> 'cancelled' or coalesce(trim(cancellation_reason), '') <> '') not valid;
alter table public.milestones
  add constraint phase1_milestone_completed_has_timestamp
    check (phase1_status <> 'completed' or completed_at is not null) not valid;
alter table public.tasks
  add constraint phase1_task_completed_has_timestamp
    check (phase1_status <> 'completed' or completed_at is not null) not valid;
alter table public.issues
  add constraint phase1_issue_resolution_has_notes
    check (status not in ('resolved','closed') or
      (resolved_at is not null and coalesce(trim(resolution_notes), '') <> '')) not valid;
alter table public.transaction_checklist_items
  add constraint phase1_checklist_na_has_reason
    check (status <> 'not_applicable' or coalesce(trim(not_applicable_reason), trim(na_reason), '') <> '') not valid,
  add constraint phase1_checklist_done_has_actor_date
    check (status <> 'done' or (completed_by is not null and completed_at is not null)) not valid,
  add constraint phase1_checklist_document_evidence
    check (status <> 'done' or required_document_type is null or evidence_document_id is not null) not valid;
alter table public.requirements
  add constraint phase1_requirement_version_positive check (version > 0) not valid,
  add constraint phase1_confirmed_requirement_has_actor_date
    check (phase1_status <> 'confirmed' or (confirmed_by is not null and confirmed_at is not null)) not valid,
  add constraint phase1_changed_requirement_explained
    check (version = 1 or (coalesce(trim(change_reason), '') <> '' and coalesce(trim(change_approved_by), '') <> '')) not valid;
alter table public.documents
  add constraint phase1_document_version_positive check (version_number > 0) not valid,
  add constraint phase1_document_belongs_to_record check (transaction_id is not null or organization_id is not null) not valid,
  add constraint phase1_document_size_positive check (size_bytes is null or size_bytes > 0) not valid;
alter table public.transaction_events
  add constraint phase1_goods_events_need_step check (track <> 'goods' or goods_step is not null) not valid;
alter table public.inspections
  add constraint phase1_partner_inspection_named
    check (phase1_type <> 'specialist_partner_inspection' or inspector_org_id is not null) not valid;
alter table public.documents
  alter column is_restricted set default true,
  alter column is_restricted set not null;

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active and role = 'admin');
$$;

create or replace function public.phase1_keep_active_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.active and old.role = 'admin' and (not new.active or new.role <> 'admin') then
    perform pg_advisory_xact_lock(hashtextextended('phase1-active-admin-count', 0));
    if not exists (
      select 1 from public.profiles
      where id <> old.id and active and role = 'admin'
    ) then
      raise exception 'Cannot suspend last active administrator';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_keep_active_admin on public.profiles;
create trigger phase1_keep_active_admin before update of role, active on public.profiles
for each row execute function public.phase1_keep_active_admin();

update storage.buckets set file_size_limit = 20971520, public = false where id = 'trade-documents';

revoke all on function public.next_transaction_reference() from public, anon, authenticated;
revoke all on function public.create_requirement_version(uuid, uuid, public.phase1_requirement_category, text, text, text, text, text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.create_document_version(uuid, uuid, uuid, public.phase1_document_type, text, text, text, bigint, char(64), text, date, uuid, boolean, date, text) from public, anon, authenticated;
revoke all on function public.create_phase1_assessment(uuid, uuid, text, boolean, jsonb) from public, anon, authenticated;
revoke all on function public.create_organization_contact(uuid, text, text, text, text, text, boolean, text, uuid) from public, anon, authenticated;
revoke all on function public.set_primary_organization_contact(uuid, uuid) from public, anon, authenticated;
revoke all on function public.create_checklist_template_version(uuid, text, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.is_active_admin() from public, anon;
grant execute on function public.is_active_admin() to authenticated;
grant execute on function public.create_requirement_version(uuid, uuid, public.phase1_requirement_category, text, text, text, text, text, text, text, uuid) to service_role;
grant execute on function public.create_document_version(uuid, uuid, uuid, public.phase1_document_type, text, text, text, bigint, char(64), text, date, uuid, boolean, date, text) to service_role;
grant execute on function public.create_phase1_assessment(uuid, uuid, text, boolean, jsonb) to service_role;
grant execute on function public.create_organization_contact(uuid, text, text, text, text, text, boolean, text, uuid) to service_role;
grant execute on function public.set_primary_organization_contact(uuid, uuid) to service_role;
grant execute on function public.create_checklist_template_version(uuid, text, text, text, uuid, jsonb) to service_role;
drop trigger if exists phase1_task_assignment_notification on public.tasks;
create trigger phase1_task_assignment_notification after insert or update on public.tasks
for each row execute function public.phase1_notify_task_assignment();

create or replace view public.v_overdue_tasks with (security_invoker = true) as
select t.*, x.reference as transaction_reference
from public.tasks t join public.transactions x on x.id = t.transaction_id
where coalesce(t.phase1_status::text, t.status) not in ('completed','cancelled')
  and coalesce(t.due_on, t.due_date::date) < current_date;

create or replace view public.v_upcoming_milestones with (security_invoker = true) as
select m.*, x.reference as transaction_reference
from public.milestones m join public.transactions x on x.id = m.transaction_id
where coalesce(m.phase1_status::text, m.status) not in ('completed','cancelled')
  and coalesce(m.due_date, m.planned_date) between current_date and current_date + 14;

create or replace view public.v_missing_mandatory_documents with (security_invoker = true) as
select c.*, x.reference as transaction_reference
from public.transaction_checklist_items c join public.transactions x on x.id = c.transaction_id
where c.is_mandatory and c.status = 'open' and c.required_document_type is not null
  and x.status in ('active','on_hold');

create or replace view public.v_expired_documents with (security_invoker = true) as
select d.* from public.documents d
where d.expiry_date < current_date and d.review_status <> 'superseded';

create or replace view public.v_open_issues with (security_invoker = true) as
select i.*, x.reference as transaction_reference from public.issues i
join public.transactions x on x.id = i.transaction_id
where i.status not in ('resolved','closed')
order by case i.severity when 'critical' then 1 when 'high' then 2 when 'normal' then 3 when 'medium' then 3 else 4 end, i.due_date;

create or replace view public.v_awaiting_external with (security_invoker = true) as
select 'milestone'::text as kind, id, transaction_id, coalesce(title, name) as title, coalesce(due_date, planned_date) as due_date
from public.milestones where coalesce(phase1_status::text, status) = 'awaiting_external_party'
union all
select 'task', id, transaction_id, title, coalesce(due_on, due_date::date)
from public.tasks where coalesce(phase1_status::text, status) = 'awaiting_response'
union all
select 'issue', id, transaction_id, title, due_date
from public.issues where status = 'awaiting_external_party';

create or replace view public.v_timeline with (security_invoker = true) as
select e.*, (e.recorded_at - e.event_date) > interval '24 hours' as entered_late
from public.transaction_events e order by e.event_date;

-- Private files remain inaccessible to viewers when a matching document is restricted.
drop policy if exists "trade documents access" on storage.objects;
drop policy if exists "trade documents manage" on storage.objects;
create policy "trade documents permitted read" on storage.objects
for select to authenticated using (
  bucket_id = 'trade-documents'
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active
      and (
        p.role in ('admin','operations')
        or exists (
          select 1 from public.documents d
          where d.storage_path = storage.objects.name
            and not coalesce(d.is_restricted, d.restricted, true)
        )
      )
  )
);
create policy "trade documents operations manage" on storage.objects
for all to authenticated using (
  bucket_id = 'trade-documents'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin','operations'))
) with check (
  bucket_id = 'trade-documents'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin','operations'))
);

alter table public.notifications enable row level security;
alter table public.transaction_parties enable row level security;
alter table public.milestone_dependencies enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_items enable row level security;
alter table public.phase1_idempotency enable row level security;

create policy "users read own notifications" on public.notifications
for select to authenticated using (recipient_id = auth.uid());
create policy "users update own notifications" on public.notifications
for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "team read transaction parties" on public.transaction_parties
for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active));
create policy "operations manage transaction parties" on public.transaction_parties
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin','operations')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin','operations')));

do $$
declare
  table_name text;
begin
  foreach table_name in array array['milestone_dependencies','assessments','assessment_items'] loop
    execute format('drop policy if exists "team read %1$s" on public.%1$I', table_name);
    execute format('drop policy if exists "team manage %1$s" on public.%1$I', table_name);
    execute format(
      'create policy "team read %1$s" on public.%1$I for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active))',
      table_name
    );
    execute format(
      'create policy "operations manage %1$s" on public.%1$I for all to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in (''admin'',''operations''))) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in (''admin'',''operations'')))',
      table_name
    );
  end loop;
end $$;

drop policy if exists "team insert audit" on public.audit_log;
drop policy if exists "team manage phase1 modules" on public.requirements;
drop policy if exists "team manage checklist_templates" on public.checklist_templates;
drop policy if exists "team manage checklist_template_items" on public.checklist_template_items;
create policy "operations manage requirements" on public.requirements
for all to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin','operations')))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.active and p.role in ('admin','operations')));

create policy "admin manage checklist templates" on public.checklist_templates
for all to authenticated using (public.is_active_admin())
with check (public.is_active_admin());
create policy "admin manage checklist template items" on public.checklist_template_items
for all to authenticated using (public.is_active_admin())
with check (public.is_active_admin());

alter table public.profiles
  add column if not exists suspended_at timestamptz,
  add column if not exists updated_by uuid references public.profiles(id);
create policy "admin manage profiles" on public.profiles
for all to authenticated using (public.is_active_admin())
with check (public.is_active_admin());

create index if not exists transactions_status_stage_idx on public.transactions(status, current_stage);
create index if not exists transactions_owner_idx on public.transactions(internal_owner);
create index if not exists transactions_buyer_idx on public.transactions(buyer_id);
create index if not exists transactions_supplier_idx on public.transactions(supplier_id);
create index if not exists transactions_title_search_idx
  on public.transactions using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(product, '')));
create index if not exists organizations_name_search_idx
  on public.organizations using gin (to_tsvector('simple', coalesce(legal_name, name, '') || ' ' || coalesce(trading_name, '')));
create index if not exists documents_name_search_idx
  on public.documents using gin (to_tsvector('simple', coalesce(document_name, name, '')));
create index if not exists tasks_due_status_idx on public.tasks(due_on, phase1_status);
create index if not exists milestones_due_status_idx on public.milestones(due_date, phase1_status);
create index if not exists issues_status_severity_idx on public.issues(status, severity, due_date);
create index if not exists transaction_parties_org_idx on public.transaction_parties(organization_id, transaction_id);
