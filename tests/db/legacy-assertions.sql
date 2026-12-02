\set ON_ERROR_STOP on
\o /dev/null
do $$
begin
  if (select count(*) from public.transaction_parties
      where transaction_id = '20000000-0000-0000-0000-0000000000a1' and role = 'buyer' and archived_at is null) <> 1 then
    raise exception 'FAILED: drifted buyer parties were not repaired on an open transaction';
  end if;
  if (select count(*) from public.transaction_parties
      where transaction_id = '20000000-0000-0000-0000-0000000000a2' and archived_at is null) <> 2 then
    raise exception 'FAILED: parties of a closed transaction were changed';
  end if;
  if (select phase1_type from public.organizations where id = '10000000-0000-0000-0000-0000000000a3') is distinct from 'other' then
    raise exception 'FAILED: an untyped organisation was not given a Phase 1 type';
  end if;
  if not (select mandatory from public.transaction_checklist_items where name = 'Legacy item') then
    raise exception 'FAILED: the legacy mandatory flag was not backfilled';
  end if;
  raise notice 'ok - existing data is repaired by the corrective migration';
end $$;
\echo LEGACY DATA CHECKS PASSED
