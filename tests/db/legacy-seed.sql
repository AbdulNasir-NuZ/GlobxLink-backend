-- Data shaped like an existing project that already ran the first two
-- migrations: drifted parties (including on a closed transaction), an
-- organisation without a Phase 1 type, and an active self-signup.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'stranger@example.test');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';
insert into public.organizations (id, legal_name, name, phase1_type) values
  ('10000000-0000-0000-0000-0000000000a1', 'Old Buyer', 'Old Buyer', 'buyer'),
  ('10000000-0000-0000-0000-0000000000a2', 'New Buyer', 'New Buyer', 'buyer');
insert into public.organizations (id, name, organization_type) values ('10000000-0000-0000-0000-0000000000a3', 'Untyped', 'other');
update public.organizations set phase1_type = null where id = '10000000-0000-0000-0000-0000000000a3';
insert into public.transactions (id, title, status, buyer_id, internal_owner, created_by, updated_by) values
  ('20000000-0000-0000-0000-0000000000a1', 'Open deal', 'active', '10000000-0000-0000-0000-0000000000a1',
   '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1'),
  ('20000000-0000-0000-0000-0000000000a2', 'Closed deal', 'active', '10000000-0000-0000-0000-0000000000a1',
   '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1');
-- The old trigger moved buyer_id but left both buyer parties in place.
insert into public.transaction_parties (transaction_id, organization_id, role, created_by) values
  ('20000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-0000000000a2', 'buyer', '00000000-0000-0000-0000-0000000000a1'),
  ('20000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-0000000000a2', 'buyer', '00000000-0000-0000-0000-0000000000a1');
update public.transactions set status = 'closed', updated_by = '00000000-0000-0000-0000-0000000000a1'
where id = '20000000-0000-0000-0000-0000000000a2';
insert into public.transaction_checklist_items (transaction_id, name, is_mandatory)
values ('20000000-0000-0000-0000-0000000000a1', 'Legacy item', true);
