-- StockPilot 04: the demo workspace (Northwind Coffee) and its team accounts.
-- Run after 03_rls.sql, then open the app and press "Load demo data"
-- (or call select public.sp_seed_demo() while signed in as the demo owner).
-- Accounts: demo@stockpilot.app (owner), manager@, staff@, viewer@stockpilot.app
-- Password for all four: StockPilot2026!

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
values
 ('00000000-0000-0000-0000-000000000000','d0000000-0000-4000-8000-000000000001','authenticated','authenticated','demo@stockpilot.app', extensions.crypt('StockPilot2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Omar Fathy","company":"Northwind Coffee"}', now(), now(), '', '', '', ''),
 ('00000000-0000-0000-0000-000000000000','d0000000-0000-4000-8000-000000000002','authenticated','authenticated','manager@stockpilot.app', extensions.crypt('StockPilot2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Salma Adel","company":"Northwind Coffee"}', now(), now(), '', '', '', ''),
 ('00000000-0000-0000-0000-000000000000','d0000000-0000-4000-8000-000000000003','authenticated','authenticated','staff@stockpilot.app', extensions.crypt('StockPilot2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Youssef Tarek","company":"Northwind Coffee"}', now(), now(), '', '', '', ''),
 ('00000000-0000-0000-0000-000000000000','d0000000-0000-4000-8000-000000000004','authenticated','authenticated','viewer@stockpilot.app', extensions.crypt('StockPilot2026!', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Nour Hassan","company":"Northwind Coffee"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values
 (gen_random_uuid(),'d0000000-0000-4000-8000-000000000001','d0000000-0000-4000-8000-000000000001','{"sub":"d0000000-0000-4000-8000-000000000001","email":"demo@stockpilot.app","email_verified":true,"phone_verified":false}','email',now(),now(),now()),
 (gen_random_uuid(),'d0000000-0000-4000-8000-000000000002','d0000000-0000-4000-8000-000000000002','{"sub":"d0000000-0000-4000-8000-000000000002","email":"manager@stockpilot.app","email_verified":true,"phone_verified":false}','email',now(),now(),now()),
 (gen_random_uuid(),'d0000000-0000-4000-8000-000000000003','d0000000-0000-4000-8000-000000000003','{"sub":"d0000000-0000-4000-8000-000000000003","email":"staff@stockpilot.app","email_verified":true,"phone_verified":false}','email',now(),now(),now()),
 (gen_random_uuid(),'d0000000-0000-4000-8000-000000000004','d0000000-0000-4000-8000-000000000004','{"sub":"d0000000-0000-4000-8000-000000000004","email":"viewer@stockpilot.app","email_verified":true,"phone_verified":false}','email',now(),now(),now())
on conflict do nothing;

-- The signup trigger gave each account its own organisation. Keep the owner's
-- one as the shared demo workspace and move the other three profiles into it.
do $$
declare
  v_org uuid;
  u record;
  v_shell uuid;
begin
  select org_id into v_org from public.sp_profiles where id = 'd0000000-0000-4000-8000-000000000001';
  if v_org is null then return; end if;
  for u in select * from (values
      ('d0000000-0000-4000-8000-000000000002','Salma Adel','manager@stockpilot.app','manager','#0D9488'),
      ('d0000000-0000-4000-8000-000000000003','Youssef Tarek','staff@stockpilot.app','staff','#7C3AED'),
      ('d0000000-0000-4000-8000-000000000004','Nour Hassan','viewer@stockpilot.app','viewer','#D97706')
    ) as t(id, full_name, email, role, colour)
  loop
    select org_id into v_shell from public.sp_profiles where id = u.id::uuid;
    update public.sp_profiles set org_id = v_org, full_name = u.full_name, email = u.email, role = u.role, colour = u.colour
    where id = u.id::uuid;
    if v_shell is not null and v_shell <> v_org then
      delete from public.sp_organisations where id = v_shell;
    end if;
  end loop;
  update public.sp_profiles set role = 'owner', colour = '#2563EB' where id = 'd0000000-0000-4000-8000-000000000001';
end $$;

create or replace function public.sp_seed_demo() returns int
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid := public.sp_current_org();
  v_main uuid; v_wh uuid; v_van uuid;
  v_locs uuid[];
  v_supp uuid[]; v_cat uuid[];
  v_prod uuid; v_var uuid; v_po uuid;
  p record;
  i int := 0; j int; k int;
  v_qty int; v_delta int; v_bal int; v_day int; v_kind text; v_reason text;
  v_count int := 0;
begin
  if v_org is null then raise exception 'no organisation for this user'; end if;
  if exists (select 1 from public.sp_products where org_id = v_org) then
    return 0;
  end if;

  update public.sp_organisations set name = 'Northwind Coffee', industry = 'Specialty coffee retail',
    currency = 'EGP', plan = 'Growth', low_stock_buffer = 0 where id = v_org;

  update public.sp_locations set name = 'Main store', code = 'MAIN', kind = 'store',
    address = '12 Talaat Harb St, Cairo', is_default = true
  where org_id = v_org and is_default;
  select id into v_main from public.sp_locations where org_id = v_org and is_default limit 1;

  insert into public.sp_locations (org_id, name, code, kind, address)
  values (v_org, 'Giza warehouse', 'WH-GZ', 'warehouse', 'Plot 44, 6th of October City') returning id into v_wh;
  insert into public.sp_locations (org_id, name, code, kind, address)
  values (v_org, 'Delivery van 1', 'VAN-1', 'van', 'Nasr City route') returning id into v_van;
  v_locs := array[v_main, v_wh, v_van];

  insert into public.sp_categories (org_id, name) values
    (v_org,'Coffee & beans'),(v_org,'Brew gear'),(v_org,'Packaging'),(v_org,'Syrups'),(v_org,'Snacks'),(v_org,'Cleaning');
  select array_agg(id order by name) into v_cat from public.sp_categories where org_id = v_org;

  insert into public.sp_suppliers (org_id, name, contact_name, email, phone, lead_time_days, notes) values
    (v_org,'Delta Roasters','Hana Adel','hana@deltaroasters.eg','+20 100 111 2233',5,'Weekly Tuesday delivery'),
    (v_org,'Nile Packaging Co.','Mostafa Kamal','orders@nilepack.eg','+20 100 222 3344',10,'Minimum order 200 units'),
    (v_org,'Cairo Brew Supply','Rania Fouad','rania@cairobrew.eg','+20 100 333 4455',7,'Imports La Marzocco parts'),
    (v_org,'Sweet Leaf Syrups','Karim Nabil','karim@sweetleaf.eg','+20 100 444 5566',14,'Flavour of the month programme'),
    (v_org,'CleanPro Egypt','Yara Samir','yara@cleanpro.eg','+20 100 555 6677',3,'Consumables, monthly invoice');
  select array_agg(id order by name) into v_supp from public.sp_suppliers where org_id = v_org;

  for p in
    select * from (values
      ('Ethiopia Yirgacheffe 1kg','COF-YIR-1K','6221031100017',1,1,'kg',520,780,12,24,2),
      ('Brazil Santos 1kg','COF-SAN-1K','6221031100024',1,1,'kg',430,650,15,30,2),
      ('House blend 250g','COF-HSE-250','6221031100031',1,1,'bag',95,160,40,80,3),
      ('Decaf Colombia 1kg','COF-DEC-1K','6221031100048',1,1,'kg',560,820,8,16,1),
      ('Colombia Huila 1kg','COF-HUI-1K','6221031100055',1,1,'kg',480,720,14,28,1),
      ('Kenya AA 1kg','COF-KEN-1K','6221031100062',1,1,'kg',610,890,9,18,1),
      ('V60 dripper 02','BRW-V60-02','6221031200016',2,3,'pcs',310,520,6,12,1),
      ('Chemex 6-cup','BRW-CHM-06','6221031200023',2,3,'pcs',780,1250,4,8,1),
      ('Burr grinder Pro','BRW-GRD-PR','6221031200030',2,3,'pcs',2400,3600,3,6,1),
      ('Digital scale 3kg','BRW-SCL-3K','6221031200047',2,3,'pcs',420,700,8,16,1),
      ('Tamper 58mm','BRW-TMP-58','6221031200061',2,3,'pcs',260,430,5,10,1),
      ('Paper filters 100','BRW-FLT-100','6221031200054',2,2,'pack',60,110,30,60,1),
      ('Kraft cup 8oz (50)','PKG-CUP-08','6221031300015',3,2,'pack',48,85,60,120,2),
      ('Kraft cup 12oz (50)','PKG-CUP-12','6221031300022',3,2,'pack',55,95,50,100,2),
      ('Cup lid 90mm (50)','PKG-LID-90','6221031300039',3,2,'pack',32,60,40,80,1),
      ('Takeaway bag small','PKG-BAG-SM','6221031300046',3,2,'pack',70,120,25,50,1),
      ('Bean bag valve 500g','PKG-VLV-500','6221031300053',3,2,'pack',120,210,20,40,1),
      ('Cold brew bottle 1L','PKG-CBB-1L','6221031300060',3,2,'pcs',90,160,22,44,1),
      ('Vanilla syrup 750ml','SYR-VAN-750','6221031400014',4,4,'bottle',140,240,18,36,1),
      ('Caramel syrup 750ml','SYR-CAR-750','6221031400021',4,4,'bottle',140,240,18,36,1),
      ('Hazelnut syrup 750ml','SYR-HAZ-750','6221031400038',4,4,'bottle',145,250,12,24,1),
      ('Pump for syrup','SYR-PMP-01','6221031400045',4,4,'pcs',65,120,10,20,1),
      ('Date bar 40g','SNK-DAT-040','6221031500013',5,1,'pcs',18,35,80,160,1),
      ('Almond biscotti','SNK-ALM-001','6221031500020',5,1,'pcs',22,40,60,120,1),
      ('Croissant (frozen)','SNK-CRS-001','6221031500037',5,1,'pcs',12,28,100,200,1),
      ('Espresso machine cleaner','CLN-ESP-500','6221031600012',6,5,'bottle',210,340,6,12,1),
      ('Group head brush','CLN-BRS-01','6221031600029',6,5,'pcs',45,85,10,20,1),
      ('Microfibre cloth (3)','CLN-MFB-03','6221031600036',6,5,'pack',55,95,14,28,1)
    ) as t(name, sku, barcode, cat_i, supp_i, unit, cost, price, reorder, reorder_qty, variants)
  loop
    i := i + 1;
    insert into public.sp_products (org_id, name, sku, barcode, category_id, supplier_id, unit, cost, price, reorder_point, reorder_qty, description)
    values (v_org, p.name, p.sku, p.barcode, v_cat[p.cat_i], v_supp[p.supp_i], p.unit, p.cost, p.price, p.reorder, p.reorder_qty,
      'Demo catalogue item for the Northwind Coffee pilot workspace.')
    returning id into v_prod;

    for j in 1..p.variants loop
      insert into public.sp_variants (org_id, product_id, name, sku, barcode, cost, price, reorder_point, attributes)
      values (v_org, v_prod,
        case when p.variants = 1 then 'Default' else (array['Small','Medium','Large'])[j] end,
        p.sku || case when p.variants = 1 then '' else '-' || j end,
        p.barcode || case when p.variants = 1 then '' else j::text end,
        round(p.cost * (1 + (j-1) * 0.25), 2), round(p.price * (1 + (j-1) * 0.25), 2), p.reorder,
        case when p.variants = 1 then '{}'::jsonb else jsonb_build_object('size', (array['S','M','L'])[j]) end)
      returning id into v_var;

      for k in 1..3 loop
        v_qty := case when k = 1 then p.reorder * 2 else greatest(p.reorder, 4) end + (i * 3 + j * 5 + k * 7) % 11;
        insert into public.sp_stock (org_id, variant_id, location_id, quantity, updated_at)
        values (v_org, v_var, v_locs[k], v_qty, now() - ((i + k) % 30) * interval '1 day');
        insert into public.sp_movements (org_id, variant_id, location_id, kind, quantity, reason, reference, note, unit_cost, balance_after, actor_id, created_at)
        values (v_org, v_var, v_locs[k], 'in', v_qty, 'opening', 'OPEN-' || p.sku, 'Opening balance', p.cost, v_qty, auth.uid(), now() - (45 - (i % 5)) * interval '1 day');
        v_count := v_count + 1;
      end loop;

      -- sales and receiving history over the last six weeks
      for k in 1..6 loop
        v_day := 40 - (k * 6) - (i % 4);
        v_kind := case when k % 3 = 0 then 'in' else 'out' end;
        v_reason := case when v_kind = 'in' then (array['purchase_order','return','transfer_in'])[1 + (i + k) % 3]
                         else (array['sale','waste','transfer_out','sample'])[1 + (i * 2 + k) % 4] end;
        v_qty := 1 + (i * 7 + k * 13) % 9;
        select quantity into v_bal from public.sp_stock where variant_id = v_var and location_id = v_locs[1 + (k % 3)];
        if v_kind = 'out' and v_bal < v_qty then v_qty := greatest(v_bal, 0); end if;
        if v_qty > 0 then
          v_delta := case when v_kind = 'in' then v_qty else -v_qty end;
          update public.sp_stock set quantity = quantity + v_delta, updated_at = now() - v_day * interval '1 day'
          where variant_id = v_var and location_id = v_locs[1 + (k % 3)];
          insert into public.sp_movements (org_id, variant_id, location_id, kind, quantity, reason, reference, note, unit_cost, balance_after, actor_id, created_at)
          values (v_org, v_var, v_locs[1 + (k % 3)], v_kind, v_qty, v_reason,
            case when v_kind = 'in' then 'PO-10' || (k % 3) else 'SALE-' || lpad(((i * 6 + k) % 900)::text, 4, '0') end,
            null, p.cost, v_bal + v_delta, auth.uid(), now() - v_day * interval '1 day' - ((i + k) % 9) * interval '1 hour');
          v_count := v_count + 1;
        end if;
      end loop;
    end loop;
  end loop;

  -- three purchase orders in different states
  insert into public.sp_purchase_orders (org_id, supplier_id, number, status, expected_at, notes, total, created_at, received_at)
  values (v_org, v_supp[1], 'PO-1001', 'received', current_date - 20, 'Weekly beans, received at the warehouse', 0, now() - 22 * interval '1 day', now() - 20 * interval '1 day')
  returning id into v_po;
  insert into public.sp_po_lines (org_id, po_id, variant_id, quantity, received_qty, unit_cost)
  select v_org, v_po, v.id, 24, 24, coalesce(v.cost, 0) from public.sp_variants v
  join public.sp_products pr on pr.id = v.product_id
  where pr.org_id = v_org and pr.sku in ('COF-YIR-1K','COF-SAN-1K') and v.name = 'Default';
  update public.sp_purchase_orders set total = (select coalesce(sum(quantity * unit_cost),0) from public.sp_po_lines where po_id = v_po) where id = v_po;

  insert into public.sp_purchase_orders (org_id, supplier_id, number, status, expected_at, notes, total, created_at)
  values (v_org, v_supp[2], 'PO-1002', 'sent', current_date + 3, 'Cups and lids for the weekend rush', 0, now() - 4 * interval '1 day')
  returning id into v_po;
  insert into public.sp_po_lines (org_id, po_id, variant_id, quantity, unit_cost)
  select v_org, v_po, v.id, 100, coalesce(v.cost, 0) from public.sp_variants v
  join public.sp_products pr on pr.id = v.product_id
  where pr.org_id = v_org and pr.sku in ('PKG-CUP-08','PKG-CUP-12','PKG-LID-90') and v.name = 'Default';
  update public.sp_purchase_orders set total = (select coalesce(sum(quantity * unit_cost),0) from public.sp_po_lines where po_id = v_po) where id = v_po;

  insert into public.sp_purchase_orders (org_id, supplier_id, number, status, expected_at, notes, total, created_at)
  values (v_org, v_supp[4], 'PO-1003', 'draft', current_date + 9, 'Syrup restock, waiting on Karim to confirm flavours', 0, now() - 1 * interval '1 day')
  returning id into v_po;
  insert into public.sp_po_lines (org_id, po_id, variant_id, quantity, unit_cost)
  select v_org, v_po, v.id, 24, coalesce(v.cost, 0) from public.sp_variants v
  join public.sp_products pr on pr.id = v.product_id
  where pr.org_id = v_org and pr.sku in ('SYR-VAN-750','SYR-CAR-750') and v.name = 'Default';
  update public.sp_purchase_orders set total = (select coalesce(sum(quantity * unit_cost),0) from public.sp_po_lines where po_id = v_po) where id = v_po;

  -- one finished stocktake with two corrections
  insert into public.sp_stocktakes (org_id, location_id, status, note, created_at, completed_at)
  values (v_org, v_main, 'completed', 'Month-end count at the main store', now() - 12 * interval '1 day', now() - 11 * interval '1 day')
  returning id into v_po;
  insert into public.sp_stocktake_lines (org_id, stocktake_id, variant_id, expected, counted)
  select v_org, v_po, s.variant_id, s.quantity, greatest(s.quantity - 1, 0)
  from public.sp_stock s join public.sp_variants v on v.id = s.variant_id
  where s.org_id = v_org and s.location_id = v_main and s.quantity > 0
  order by v.sku limit 8;

  insert into public.sp_audit (org_id, actor_id, action, target, detail, created_at) values
    (v_org, auth.uid(), 'workspace.seeded', 'Northwind Coffee', 'Demo catalogue, locations, suppliers and 6 weeks of movement', now() - 45 * interval '1 day'),
    (v_org, auth.uid(), 'po.received', 'PO-1001', '2 lines received into Giza warehouse', now() - 20 * interval '1 day'),
    (v_org, auth.uid(), 'stocktake.completed', 'Month-end count', '8 lines counted, 2 corrections posted', now() - 11 * interval '1 day');

  return v_count;
end;
$$;

