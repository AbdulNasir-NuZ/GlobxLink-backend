-- Corrective migration following the end-to-end review. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Checklist items: the API and the template-copy trigger write the legacy
--    "mandatory" column, which only existed on template items.
-- ---------------------------------------------------------------------------
alter table public.transaction_checklist_items
  add column if not exists mandatory boolean not null default false;
update public.transaction_checklist_items
set mandatory = is_mandatory
where mandatory is distinct from is_mandatory;

create or replace function public.phase1_sync_checklist_item()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.is_mandatory := coalesce(new.is_mandatory, false) or coalesce(new.mandatory, false);
    new.mandatory := new.is_mandatory;
    new.not_applicable_reason := coalesce(new.not_applicable_reason, new.na_reason);
    new.na_reason := coalesce(new.na_reason, new.not_applicable_reason);
  else
    if new.is_mandatory is distinct from old.is_mandatory then new.mandatory := new.is_mandatory;
    elsif new.mandatory is distinct from old.mandatory then new.is_mandatory := new.mandatory; end if;
    if new.not_applicable_reason is distinct from old.not_applicable_reason then new.na_reason := new.not_applicable_reason;
    elsif new.na_reason is distinct from old.na_reason then new.not_applicable_reason := new.na_reason; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_sync_checklist_item on public.transaction_checklist_items;
create trigger phase1_sync_checklist_item before insert or update on public.transaction_checklist_items
for each row execute function public.phase1_sync_checklist_item();

-- ---------------------------------------------------------------------------
-- 2. Issue history: the history row was written in a BEFORE INSERT trigger,
--    before the issue existed, so every issue insert failed its foreign key.
-- ---------------------------------------------------------------------------
create or replace function public.phase1_issue_reopen_count()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status is distinct from old.status
    and old.status in ('resolved','closed')
    and new.status not in ('resolved','closed') then
    new.reopen_count := coalesce(old.reopen_count, 0) + 1;
  end if;
  return new;
end;
$$;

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
    insert into public.issue_updates(issue_id, from_status, to_status, note, updated_by, created_by, update_text)
    values (new.id, old.status, new.status, 'Status changed', actor_value, actor_value, 'Status changed');
  end if;
  return null;
end;
$$;
drop trigger if exists phase1_issue_history on public.issues;
create trigger phase1_issue_history after insert or update on public.issues
for each row execute function public.phase1_issue_history();
drop trigger if exists phase1_issue_reopen_count on public.issues;
create trigger phase1_issue_reopen_count before update on public.issues
for each row execute function public.phase1_issue_reopen_count();

-- ---------------------------------------------------------------------------
-- 3. New accounts start inactive. An administrator activates them (the invite
--    API does this); a self-signup no longer gains read access to team data.
-- ---------------------------------------------------------------------------
alter table public.profiles alter column active set default false;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, active, display_name)
  values (new.id, 'viewer', false, coalesce(new.raw_user_meta_data->>'display_name', new.email));
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Reference counters were the only public table without row-level security.
-- ---------------------------------------------------------------------------
alter table public.transaction_reference_counters enable row level security;
revoke all on public.transaction_reference_counters from public, anon, authenticated;
alter table public.phase1_idempotency enable row level security;
revoke all on public.phase1_idempotency from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Transaction lifecycle.
--      draft     -> active, cancelled
--      active    -> on_hold, completed, cancelled
--      on_hold   -> active, cancelled
--      completed -> closed, active (reopen)
--      cancelled, closed are final; a closed transaction is read-only.
--    Mandatory checklist items gate both completion and closure.
-- ---------------------------------------------------------------------------
create or replace function public.phase1_transaction_insert_gate()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status not in ('draft','active') then
    raise exception 'New transactions must start as draft or active';
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_transaction_insert_gate on public.transactions;
create trigger phase1_transaction_insert_gate before insert on public.transactions
for each row execute function public.phase1_transaction_insert_gate();

create or replace function public.phase1_transaction_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor_value uuid;
  event_title text;
  allowed text[];
  ignored text[] := array['archived_at','updated_by','updated_at'];
begin
  if old.status = 'closed' and new.status = 'closed'
    and (to_jsonb(new) - ignored) is distinct from (to_jsonb(old) - ignored) then
    raise exception 'A closed transaction is read-only';
  end if;

  if new.status is distinct from old.status then
    allowed := case old.status
      when 'draft' then array['active','cancelled']
      when 'active' then array['on_hold','completed','cancelled']
      when 'on_hold' then array['active','cancelled']
      when 'completed' then array['closed','active']
      when 'cancelled' then array[]::text[]
      when 'closed' then array[]::text[]
      else array['draft','active','on_hold','completed','cancelled','closed']
    end;
    if not (new.status = any(allowed)) then
      raise exception 'A transaction cannot move from % to %', old.status, new.status;
    end if;
    if new.status in ('completed','closed') and exists (
      select 1 from public.transaction_checklist_items item
      where item.transaction_id = new.id
        and item.is_mandatory
        and item.status not in ('done','not_applicable')
    ) then
      raise exception 'Mandatory checklist items must be done or marked not applicable before the transaction is completed or closed';
    end if;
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

-- Working records cannot be added to a cancelled transaction, or added or
-- changed once the transaction is closed. Documents, timeline events and
-- decisions stay open so the record can still be corrected and evidenced.
create or replace function public.phase1_closed_transaction_gate()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  transaction_id_value uuid;
  transaction_status text;
begin
  if tg_op = 'DELETE' then transaction_id_value := old.transaction_id;
  else transaction_id_value := new.transaction_id; end if;
  if transaction_id_value is not null then
    select status into transaction_status from public.transactions where id = transaction_id_value;
    if transaction_status = 'closed' then
      raise exception 'Records cannot be changed after the transaction is closed';
    end if;
    if tg_op = 'INSERT' and transaction_status = 'cancelled' then
      raise exception 'Records cannot be added to a cancelled transaction';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'transaction_parties','transaction_checklist_items','milestones','tasks',
    'issues','inspections','verifications','assessments'
  ] loop
    execute format('drop trigger if exists phase1_closed_transaction_gate on public.%1$I', table_name);
    execute format('create trigger phase1_closed_transaction_gate before insert or update on public.%1$I for each row execute function public.phase1_closed_transaction_gate()', table_name);
  end loop;
end $$;
drop trigger if exists phase1_closed_transaction_gate on public.milestone_dependencies;
create trigger phase1_closed_transaction_gate before insert or update or delete on public.milestone_dependencies
for each row execute function public.phase1_closed_transaction_gate();

-- ---------------------------------------------------------------------------
-- 6. Parties: keep transactions.buyer_id / supplier_id and the party list in
--    step in both directions, and let a wrongly added party be archived.
-- ---------------------------------------------------------------------------
alter table public.transaction_parties
  add column if not exists archived_at timestamptz;

create or replace function public.phase1_sync_party_to_transaction()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor_value uuid := coalesce(new.updated_by, new.created_by);
begin
  if new.role not in ('buyer','supplier') then return new; end if;

  if tg_op = 'UPDATE' and old.archived_at is null and new.archived_at is not null then
    if new.role = 'buyer' then
      update public.transactions set buyer_id = null, updated_by = coalesce(actor_value, updated_by)
      where id = new.transaction_id and buyer_id = new.organization_id;
    else
      update public.transactions set supplier_id = null, updated_by = coalesce(actor_value, updated_by)
      where id = new.transaction_id and supplier_id = new.organization_id;
    end if;
    return new;
  end if;

  if new.archived_at is null and (tg_op = 'INSERT' or old.archived_at is not null) then
    if new.role = 'buyer' then
      update public.transactions set buyer_id = new.organization_id, updated_by = coalesce(actor_value, updated_by)
      where id = new.transaction_id and buyer_id is distinct from new.organization_id;
    else
      update public.transactions set supplier_id = new.organization_id, updated_by = coalesce(actor_value, updated_by)
      where id = new.transaction_id and supplier_id is distinct from new.organization_id;
    end if;
    update public.transaction_parties set archived_at = now(), updated_by = actor_value
    where transaction_id = new.transaction_id and role = new.role
      and id <> new.id and archived_at is null;
  end if;
  return new;
end;
$$;
drop trigger if exists phase1_sync_party_to_transaction on public.transaction_parties;
create trigger phase1_sync_party_to_transaction after insert or update on public.transaction_parties
for each row execute function public.phase1_sync_party_to_transaction();

create or replace function public.phase1_sync_transaction_to_parties()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.buyer_id is distinct from old.buyer_id then
    if new.buyer_id is not null then
      insert into public.transaction_parties (transaction_id, organization_id, role, created_by, updated_by)
      values (new.id, new.buyer_id, 'buyer', new.updated_by, new.updated_by)
      on conflict (transaction_id, organization_id, role)
      do update set archived_at = null, updated_by = excluded.updated_by
      where transaction_parties.archived_at is not null;
    end if;
    update public.transaction_parties set archived_at = now(), updated_by = new.updated_by
    where transaction_id = new.id and role = 'buyer' and archived_at is null
      and organization_id is distinct from new.buyer_id;
  end if;
  if new.supplier_id is distinct from old.supplier_id then
    if new.supplier_id is not null then
      insert into public.transaction_parties (transaction_id, organization_id, role, created_by, updated_by)
      values (new.id, new.supplier_id, 'supplier', new.updated_by, new.updated_by)
      on conflict (transaction_id, organization_id, role)
      do update set archived_at = null, updated_by = excluded.updated_by
      where transaction_parties.archived_at is not null;
    end if;
    update public.transaction_parties set archived_at = now(), updated_by = new.updated_by
    where transaction_id = new.id and role = 'supplier' and archived_at is null
      and organization_id is distinct from new.supplier_id;
  end if;
  return null;
end;
$$;
drop trigger if exists phase1_sync_transaction_to_parties on public.transactions;
create trigger phase1_sync_transaction_to_parties after update of buyer_id, supplier_id on public.transactions
for each row execute function public.phase1_sync_transaction_to_parties();

-- Repair any drift that already exists: only the party matching the
-- transaction's buyer/supplier stays active. Closed transactions are frozen
-- and keep their recorded parties.
update public.transaction_parties p
set archived_at = now()
from public.transactions t
where t.id = p.transaction_id and p.archived_at is null and t.status <> 'closed'
  and ((p.role = 'buyer' and p.organization_id is distinct from t.buyer_id)
    or (p.role = 'supplier' and p.organization_id is distinct from t.supplier_id));

-- ---------------------------------------------------------------------------
-- 7. A milestone dependency is an edge with no state of its own, so a wrong
--    one can be removed. The removal is still written to the audit log.
-- ---------------------------------------------------------------------------
drop trigger if exists phase1_no_hard_delete on public.milestone_dependencies;
drop trigger if exists phase1_audit_milestone_dependencies_delete on public.milestone_dependencies;
create trigger phase1_audit_milestone_dependencies_delete after delete on public.milestone_dependencies
for each row execute function public.phase1_audit_row();

-- ---------------------------------------------------------------------------
-- 8. Viewers no longer see restricted document metadata.
-- ---------------------------------------------------------------------------
drop policy if exists "team read documents" on public.documents;
create policy "team read documents" on public.documents
for select to authenticated using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active
      and (p.role in ('admin','operations') or not coalesce(documents.is_restricted, documents.restricted, true))
  )
);

-- ---------------------------------------------------------------------------
-- 9. Organisations created without a Phase 1 type (the admin form) could never
--    be used as a buyer or supplier.
-- ---------------------------------------------------------------------------
create or replace function public.phase1_org_default_type()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.phase1_type is null then
    new.phase1_type := case lower(coalesce(new.organization_type, ''))
      when 'buyer' then 'buyer'::public.phase1_org_type
      when 'supplier' then 'supplier'::public.phase1_org_type
      when 'logistics' then 'logistics'::public.phase1_org_type
      when 'inspection' then 'inspection'::public.phase1_org_type
      when 'inspection_partner' then 'inspection'::public.phase1_org_type
      when 'bank' then 'bank_financial'::public.phase1_org_type
      when 'bank_financial' then 'bank_financial'::public.phase1_org_type
      else 'other'::public.phase1_org_type end;
  end if;
  return new;
end;
$$;
-- Named to sort before phase1_sync_legacy_fields, which copies the type back.
drop trigger if exists phase1_org_default_type on public.organizations;
create trigger phase1_org_default_type before insert or update on public.organizations
for each row execute function public.phase1_org_default_type();
update public.organizations set organization_type = organization_type where phase1_type is null;

-- ---------------------------------------------------------------------------
-- 10. Storage and enquiry intake.
-- ---------------------------------------------------------------------------
-- Direct (signed) uploads bypass the API, so the bucket enforces the type list.
update storage.buckets
set file_size_limit = 20971520,
    public = false,
    allowed_mime_types = array[
      'application/pdf','image/jpeg','image/png','image/webp','image/gif',
      'video/mp4','video/quicktime','text/plain','text/csv',
      'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
where id = 'trade-documents';

-- The enquiry rate limit counts recent rows per source address.
create index if not exists public_enquiries_source_ip_idx
  on public.public_enquiries (source_ip, created_at desc);
