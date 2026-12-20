-- StockPilot 05: a second tenant, used to prove row-level isolation on the live build.
-- Rival account: rival-stock@example.com / RivalPass2026! - it must never see Northwind data.

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000','d0000000-0000-4000-8000-0000000000b1','authenticated','authenticated','rival-stock@example.com', extensions.crypt('RivalPass2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rival Owner","company":"Rival Stock"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(),'d0000000-0000-4000-8000-0000000000b1','d0000000-0000-4000-8000-0000000000b1','{"sub":"d0000000-0000-4000-8000-0000000000b1","email":"rival-stock@example.com","email_verified":true,"phone_verified":false}','email',now(),now(),now())
on conflict do nothing;

do $$
declare
  a2 uuid;
  loc uuid;
  sup uuid;
  cat uuid;
  prod uuid;
  var uuid;
begin
  select org_id into a2 from public.sp_profiles where id = 'd0000000-0000-4000-8000-0000000000b1';
  if a2 is null then return; end if;
  if exists (select 1 from public.sp_products where org_id = a2) then return; end if;
  update public.sp_organisations set name = 'Rival Stock', industry = 'Wholesale' where id = a2;
  update public.sp_locations set name = 'Rival depot', code = 'RD-1' where org_id = a2 and is_default;
  select id into loc from public.sp_locations where org_id = a2 and is_default;
  insert into public.sp_suppliers (org_id, name, contact_name, email) values (a2, 'Rival Supply', 'Nobody', 'no@rival.example') returning id into sup;
  insert into public.sp_categories (org_id, name) values (a2, 'Confidential line') returning id into cat;
  insert into public.sp_products (org_id, name, sku, barcode, category_id, supplier_id, cost, price, reorder_point, reorder_qty)
  values (a2, 'Rival secret widget', 'RIV-SECRET-001', '6999999999999', cat, sup, 999, 1499, 5, 10) returning id into prod;
  insert into public.sp_variants (org_id, product_id, name, sku, barcode, cost, price, reorder_point)
  values (a2, prod, 'Default', 'RIV-SECRET-001', '6999999999999', 999, 1499, 5) returning id into var;
  insert into public.sp_stock (org_id, variant_id, location_id, quantity) values (a2, var, loc, 777);
  insert into public.sp_movements (org_id, variant_id, location_id, kind, quantity, reason, reference, balance_after, actor_id)
  values (a2, var, loc, 'in', 777, 'opening', 'RIV-OPEN', 777, 'd0000000-0000-4000-8000-0000000000b1');
end $$;
