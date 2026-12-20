-- StockPilot 03: row level security and grants.
-- Tenant isolation lives here, in the database. A signed-in user can only read
-- or write rows belonging to the organisation in their own profile, so a
-- hand-crafted API call from another tenant returns nothing.

do $$
declare
  t text;
  tables text[] := array[
    'sp_profiles','sp_locations','sp_suppliers','sp_categories','sp_products',
    'sp_variants','sp_stock','sp_movements','sp_purchase_orders','sp_po_lines',
    'sp_stocktakes','sp_stocktake_lines','sp_audit'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (org_id = public.sp_current_org())', t || '_read', t);
  end loop;
end $$;

alter table public.sp_organisations enable row level security;
drop policy if exists sp_organisations_read on public.sp_organisations;
create policy sp_organisations_read on public.sp_organisations
  for select to authenticated using (id = public.sp_current_org());

drop policy if exists sp_organisations_update on public.sp_organisations;
create policy sp_organisations_update on public.sp_organisations
  for update to authenticated using (id = public.sp_current_org() and public.sp_can_manage());

-- Catalogue and configuration: managers write, everyone in the tenant reads.
do $$
declare
  t text;
  tables text[] := array['sp_locations','sp_suppliers','sp_categories','sp_products','sp_variants','sp_purchase_orders','sp_po_lines','sp_stocktakes','sp_stocktake_lines'];
begin
  foreach t in array tables loop
    execute format('drop policy if exists %I on public.%I', t || '_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (org_id = public.sp_current_org() and public.sp_can_manage()) with check (org_id = public.sp_current_org() and public.sp_can_manage())', t || '_write', t);
  end loop;
end $$;

-- Stock balances: staff may not edit a balance directly, only post a movement.
drop policy if exists sp_stock_write on public.sp_stock;
create policy sp_stock_write on public.sp_stock
  for all to authenticated
  using (org_id = public.sp_current_org() and public.sp_can_manage())
  with check (org_id = public.sp_current_org() and public.sp_can_manage());

-- The ledger is append-only: staff post movements, nobody edits or deletes them.
drop policy if exists sp_movements_insert on public.sp_movements;
create policy sp_movements_insert on public.sp_movements
  for insert to authenticated
  with check (org_id = public.sp_current_org() and public.sp_can_write());

-- Profiles: everyone sees the team; you may edit yourself; only owner/admin move roles.
drop policy if exists sp_profiles_update_self on public.sp_profiles;
create policy sp_profiles_update_self on public.sp_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and org_id = public.sp_current_org());

drop policy if exists sp_profiles_manage on public.sp_profiles;
create policy sp_profiles_manage on public.sp_profiles
  for update to authenticated
  using (org_id = public.sp_current_org() and public.sp_current_role() in ('owner','admin'))
  with check (org_id = public.sp_current_org());

-- Audit: any member writes, managers read (read policy above covers all members).
drop policy if exists sp_audit_insert on public.sp_audit;
create policy sp_audit_insert on public.sp_audit
  for insert to authenticated
  with check (org_id = public.sp_current_org());

-- Creating tables in the SQL editor does not grant table access to the
-- authenticated role; without these grants every query fails with
-- "permission denied for table ..." even though RLS is correct.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;
