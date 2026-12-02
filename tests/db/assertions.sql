-- Behavioural checks for the migrations. Any failed check raises and stops the run.
\set ON_ERROR_STOP on
-- Results are reported through NOTICE lines; hide the empty result grids.
\o /dev/null
\set admin '00000000-0000-0000-0000-000000000001'
\set viewer '00000000-0000-0000-0000-000000000002'
\set signup '00000000-0000-0000-0000-000000000003'
\set buyer1 '10000000-0000-0000-0000-000000000001'
\set buyer2 '10000000-0000-0000-0000-000000000002'
\set supplier1 '10000000-0000-0000-0000-000000000003'
\set t1 '20000000-0000-0000-0000-000000000001'
\set t2 '20000000-0000-0000-0000-000000000002'
\set t3 '20000000-0000-0000-0000-000000000003'

create function public.t_ok(condition boolean, label text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'FAILED: %', label; end if;
  raise notice 'ok - %', label;
end $$;

create function public.t_fails(statement text, pattern text, label text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlerrm !~* pattern then
      raise exception 'FAILED: % (unexpected error: %)', label, sqlerrm;
    end if;
    raise notice 'ok - %', label;
    return;
  end;
  raise exception 'FAILED: % (statement succeeded)', label;
end $$;

-- ---------------------------------------------------------------- accounts
insert into auth.users (id, email) values
  (:'admin', 'admin@example.test'), (:'viewer', 'viewer@example.test'), (:'signup', 'signup@example.test');
select public.t_ok((select count(*) = 3 from public.profiles where role = 'viewer' and not active),
  'new accounts start as inactive viewers');
update public.profiles set role = 'admin', active = true where id = :'admin';
update public.profiles set active = true where id = :'viewer';
select public.t_fails(
  format('update public.profiles set active = false where id = %L', :'admin'),
  'last active administrator', 'the last active administrator cannot be suspended');

-- ----------------------------------------------------------- organisations
-- The admin form sends only the legacy columns.
insert into public.organizations (id, name, organization_type) values (:'buyer1', 'Buyer One', 'buyer');
insert into public.organizations (id, legal_name, name, phase1_type) values
  (:'buyer2', 'Buyer Two', 'Buyer Two', 'buyer'), (:'supplier1', 'Supplier One', 'Supplier One', 'supplier');
select public.t_ok((select phase1_type = 'buyer' and legal_name = 'Buyer One' from public.organizations where id = :'buyer1'),
  'an organisation created with legacy columns gets its Phase 1 type');

-- ------------------------------------------------------------ transactions
insert into public.transactions (id, title, product, status, transaction_ref, reference, buyer_id, internal_owner, created_by, updated_by)
values (:'t1', 'Cotton', 'Cotton', 'active', null, null, :'buyer1', :'admin', :'admin', :'admin');
select public.t_ok((select reference ~ '^GXL-[0-9]{4}-0001$' and transaction_ref = reference from public.transactions where id = :'t1'),
  'a transaction gets a generated reference');
select public.t_ok((select count(*) = 1 from public.transaction_parties where transaction_id = :'t1' and role = 'buyer' and organization_id = :'buyer1'),
  'the buyer is seeded as a party');
select public.t_fails(
  format('insert into public.transactions (title, status, internal_owner, created_by, updated_by, buyer_id, actual_completion_date) values (%L, %L, %L, %L, %L, %L, current_date)',
    'Backdated', 'completed', :'admin', :'admin', :'admin', :'buyer1'),
  'must start as draft or active', 'a transaction cannot be created already completed');
select public.t_fails(
  format('insert into public.transactions (title, status, internal_owner, created_by, updated_by) values (%L, %L, %L, %L, %L)',
    'No buyer', 'active', :'admin', :'admin', :'admin'),
  'phase1_active_requires_buyer_owner', 'an active transaction needs a buyer');

-- ------------------------------------------------------------------ issues
insert into public.issues (id, transaction_id, title, category, priority, next_action, due_date, status, severity, created_by, updated_by)
values ('30000000-0000-0000-0000-000000000001', :'t1', 'Late shipment', 'shipment', 'high', 'Call carrier', current_date + 7, 'open', 'high', :'admin', :'admin');
select public.t_ok((select count(*) = 1 from public.issue_updates where issue_id = '30000000-0000-0000-0000-000000000001' and to_status = 'open'),
  'creating an issue records its first history entry');
update public.issues set status = 'resolved', resolution_notes = 'Carrier confirmed', resolved_at = now(), updated_by = :'admin'
where id = '30000000-0000-0000-0000-000000000001';
update public.issues set status = 'investigating', resolved_at = null, updated_by = :'admin'
where id = '30000000-0000-0000-0000-000000000001';
select public.t_ok((select reopen_count = 1 from public.issues where id = '30000000-0000-0000-0000-000000000001'),
  'reopening an issue increments its reopen count');
select public.t_ok((select count(*) = 3 from public.issue_updates where issue_id = '30000000-0000-0000-0000-000000000001'),
  'each issue status change is recorded');
select public.t_fails(
  $$update public.issue_updates set note = 'edited'$$, 'append-only', 'issue history is append-only');

-- -------------------------------------------------------------- checklists
-- The API sends both the legacy and the Phase 1 mandatory flag.
insert into public.transaction_checklist_items (id, transaction_id, name, stage, is_mandatory, mandatory, created_by, updated_by)
values ('40000000-0000-0000-0000-000000000001', :'t1', 'Commercial invoice', 'verify', true, true, :'admin', :'admin');
select public.t_ok((select is_mandatory and mandatory from public.transaction_checklist_items where id = '40000000-0000-0000-0000-000000000001'),
  'a checklist item can be created');
select public.t_ok((select count(*) = 1 from public.notifications where recipient_id = :'admin' and notification_type = 'mandatory_checklist_item'),
  'an open mandatory item notifies the transaction owner');

select public.create_checklist_template_version(null, 'Standard', null, null, :'admin',
  '[{"name":"Registration","is_mandatory":true,"stage":"verify"},{"name":"Photos","is_mandatory":false,"stage":"track"}]'::jsonb) is not null as template_created \gset
insert into public.transactions (id, title, status, internal_owner, created_by, updated_by, checklist_template_id)
select :'t2', 'From template', 'draft', :'admin', :'admin', :'admin', id from public.checklist_templates where name = 'Standard';
select public.t_ok((select count(*) = 2 and count(*) filter (where is_mandatory and mandatory) = 1 from public.transaction_checklist_items where transaction_id = :'t2'),
  'a transaction created from a template copies its checklist');

-- --------------------------------------------------------------- lifecycle
select public.t_fails(
  format('update public.transactions set status = %L, updated_by = %L where id = %L', 'completed', :'admin', :'t2'),
  'cannot move from draft to completed', 'draft cannot jump to completed');
select public.t_fails(
  format('update public.transactions set status = %L, actual_completion_date = current_date, updated_by = %L where id = %L', 'completed', :'admin', :'t1'),
  'Mandatory checklist items', 'completion is blocked while a mandatory item is open');
select public.t_fails(
  format('update public.transaction_checklist_items set status = %L where id = %L', 'not_applicable', '40000000-0000-0000-0000-000000000001'),
  'phase1_checklist_na_has_reason', 'not applicable needs a reason');
update public.transaction_checklist_items set status = 'not_applicable', not_applicable_reason = 'Buyer waived', updated_by = :'admin'
where id = '40000000-0000-0000-0000-000000000001';
select public.t_fails(
  format('update public.transactions set status = %L, updated_by = %L where id = %L', 'completed', :'admin', :'t1'),
  'phase1_completed_requires_date', 'completion needs a completion date');
update public.transactions set status = 'completed', actual_completion_date = current_date, updated_by = :'admin' where id = :'t1';
select public.t_fails(
  format('update public.transactions set status = %L, updated_by = %L where id = %L', 'draft', :'admin', :'t1'),
  'cannot move from completed to draft', 'completed cannot go back to draft');
select public.t_ok((select count(*) = 1 from public.transaction_events where transaction_id = :'t1' and event_type = 'status_change'),
  'a status change is written to the timeline');

-- ----------------------------------------------------- parties stay in step
-- t3 is a fresh active transaction so the party checks are independent of the lifecycle above.
insert into public.transactions (id, title, status, buyer_id, supplier_id, internal_owner, created_by, updated_by)
values (:'t3', 'Sesame', 'active', :'buyer1', :'supplier1', :'admin', :'admin', :'admin');
insert into public.transaction_parties (transaction_id, organization_id, role, created_by)
values (:'t3', :'buyer2', 'buyer', :'admin');
select public.t_ok((select buyer_id = :'buyer2' from public.transactions where id = :'t3'),
  'adding a buyer party updates the transaction buyer');
select public.t_ok((select count(*) = 1 and bool_and(organization_id = :'buyer2') from public.transaction_parties
  where transaction_id = :'t3' and role = 'buyer' and archived_at is null),
  'only one buyer party stays active');
update public.transactions set buyer_id = :'buyer1', updated_by = :'admin' where id = :'t3';
select public.t_ok((select count(*) = 1 and bool_and(organization_id = :'buyer1') from public.transaction_parties
  where transaction_id = :'t3' and role = 'buyer' and archived_at is null),
  'changing the transaction buyer re-activates and archives the matching parties');
select public.t_fails(
  format('insert into public.transaction_parties (transaction_id, organization_id, role) values (%L, %L, %L)', :'t3', :'supplier1', 'buyer'),
  'classified as a buyer', 'a supplier organisation cannot be added as buyer');
select public.t_fails(
  format('update public.transaction_parties set archived_at = now() where transaction_id = %L and role = %L and archived_at is null', :'t3', 'buyer'),
  'phase1_active_requires_buyer_owner', 'the buyer of an active transaction cannot be archived away');
update public.transaction_parties set archived_at = now(), updated_by = :'admin'
where transaction_id = :'t3' and role = 'supplier' and archived_at is null;
select public.t_ok((select supplier_id is null from public.transactions where id = :'t3'),
  'archiving the supplier party clears the transaction supplier');
select public.t_fails(
  format('delete from public.transaction_parties where transaction_id = %L', :'t3'),
  'Hard deletes are disabled', 'parties cannot be hard deleted');

-- ------------------------------------------------- milestones and dependencies
insert into public.milestones (id, transaction_id, name, title, created_by, updated_by) values
  ('50000000-0000-0000-0000-000000000001', :'t3', 'Production', 'Production', :'admin', :'admin'),
  ('50000000-0000-0000-0000-000000000002', :'t3', 'Shipment', 'Shipment', :'admin', :'admin');
insert into public.milestone_dependencies (transaction_id, milestone_id, depends_on_id, created_by)
values (:'t3', '50000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', :'admin');
select public.t_fails(
  format('insert into public.milestone_dependencies (transaction_id, milestone_id, depends_on_id) values (%L, %L, %L)',
    :'t3', '50000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000002'),
  'cycle', 'a dependency cycle is rejected');
delete from public.milestone_dependencies where milestone_id = '50000000-0000-0000-0000-000000000002';
select public.t_ok((select count(*) = 0 from public.milestone_dependencies), 'a wrong dependency can be removed');
select public.t_ok((select count(*) = 1 from public.audit_log where entity_type = 'milestone_dependencies' and action = 'deleted'),
  'removing a dependency is audited');

-- ------------------------------------------------- closed and cancelled records
update public.transactions set status = 'closed', updated_by = :'admin' where id = :'t1';
select public.t_fails(
  format('update public.transactions set title = %L, updated_by = %L where id = %L', 'Renamed', :'admin', :'t1'),
  'read-only', 'a closed transaction cannot be edited');
select public.t_fails(
  format('update public.transactions set status = %L, updated_by = %L where id = %L', 'active', :'admin', :'t1'),
  'cannot move from closed to active', 'a closed transaction cannot be reopened');
update public.transactions set archived_at = now(), updated_by = :'admin' where id = :'t1';
select public.t_ok((select archived_at is not null from public.transactions where id = :'t1'), 'a closed transaction can still be archived');
select public.t_fails(
  format('insert into public.tasks (transaction_id, title, created_by) values (%L, %L, %L)', :'t1', 'Too late', :'admin'),
  'after the transaction is closed', 'tasks cannot be added to a closed transaction');
select public.t_fails(
  format('update public.issues set next_action = %L where transaction_id = %L', 'Changed', :'t1'),
  'after the transaction is closed', 'issues on a closed transaction cannot be changed');

select public.t_fails(
  format('update public.transactions set status = %L, updated_by = %L where id = %L', 'cancelled', :'admin', :'t2'),
  'phase1_cancelled_requires_reason', 'cancelling needs a reason');
update public.transactions set status = 'cancelled', cancellation_reason = 'Buyer withdrew', updated_by = :'admin' where id = :'t2';
select public.t_fails(
  format('update public.transactions set status = %L, updated_by = %L where id = %L', 'active', :'admin', :'t2'),
  'cannot move from cancelled to active', 'a cancelled transaction cannot be reactivated');
select public.t_fails(
  format('insert into public.tasks (transaction_id, title, created_by) values (%L, %L, %L)', :'t2', 'Too late', :'admin'),
  'cancelled transaction', 'tasks cannot be added to a cancelled transaction');

-- ---------------------------------------------------- documents and versions
select (public.create_document_version(null, :'t3', null, 'invoice', 'Invoice', :'t3' || '/a-invoice.pdf', 'application/pdf',
  1024, repeat('a', 64), 'Supplier', null, :'admin', true, null, null)).document_key as doc_key \gset
select (public.create_document_version(:'doc_key', :'t3', null, 'invoice', 'Invoice v2', :'t3' || '/b-invoice.pdf', 'application/pdf',
  2048, repeat('b', 64), 'Supplier', null, :'admin', true, null, null)).version_number as doc_version \gset
select public.t_ok(:doc_version = 2, 'a second upload under the same key becomes version 2');
select public.t_ok((select review_status = 'superseded' from public.documents where document_key = :'doc_key' and version_number = 1),
  'the previous document version is superseded');
select (public.create_document_version(null, :'t3', null, 'photo_video', 'Photo', :'t3' || '/c-photo.png', 'image/png',
  512, repeat('c', 64), 'Supplier', null, :'admin', false, null, null)).id is not null as open_doc \gset

-- ------------------------------------------------------- row-level security
insert into public.public_enquiries (type, name, email, message, source_ip)
values ('contact', 'Jane Doe', 'jane@example.test', 'Hello, I have a question.', '203.0.113.9');
select public.t_ok(
  (select count(*) = 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = 'transaction_reference_counters' and c.relrowsecurity)
  and not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  'every public table has row-level security enabled');

set role authenticated;
select set_config('request.jwt.claim.sub', :'signup', false) is not null as _ \gset
select public.t_ok((select count(*) = 0 from public.public_enquiries), 'an unactivated signup cannot read enquiries');
select public.t_ok((select count(*) = 0 from public.transactions), 'an unactivated signup cannot read transactions');
select public.t_ok((select count(*) = 0 from public.documents), 'an unactivated signup cannot read documents');
select public.t_fails($$select * from public.transaction_reference_counters$$, 'permission denied',
  'API roles cannot read the reference counters');
select public.t_fails($$update public.transaction_reference_counters set last_value = 1$$, 'permission denied',
  'API roles cannot reset the reference counters');
-- Attempted self-promotion: row-level security makes this touch no rows (checked below).
update public.profiles set role = 'admin', active = true where id = :'signup';

select set_config('request.jwt.claim.sub', :'viewer', false) is not null as _ \gset
select public.t_ok((select count(*) = 1 from public.public_enquiries), 'an active viewer can read enquiries');
select public.t_ok((select count(*) = 1 and bool_and(not is_restricted) from public.documents),
  'a viewer sees only unrestricted documents');
select public.t_fails(
  format('insert into public.organizations (legal_name, name) values (%L, %L)', 'Nope', 'Nope'),
  'row-level security', 'a viewer cannot create organisations');

select set_config('request.jwt.claim.sub', :'admin', false) is not null as _ \gset
select public.t_ok((select count(*) = 3 from public.documents), 'an administrator sees restricted documents');
reset role;
select set_config('request.jwt.claim.sub', '', false) is not null as _ \gset

select public.t_ok((select role = 'viewer' and not active from public.profiles where id = :'signup'),
  'a signup cannot promote or activate itself');

\echo ALL DATABASE CHECKS PASSED
