-- StockPilot 02: helpers and the functions the app calls.
-- The stock ledger is only ever written through sp_record_movement, so the
-- balance in sp_stock and the movement history can never drift apart.

create or replace function public.sp_current_org() returns uuid
language sql stable security definer set search_path = public as $$
  select org_id from public.sp_profiles where id = auth.uid() limit 1
$$;

create or replace function public.sp_current_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.sp_profiles where id = auth.uid() limit 1
$$;

create or replace function public.sp_can_manage() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.sp_current_role() in ('owner','admin','manager'), false)
$$;

create or replace function public.sp_can_write() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.sp_current_role() in ('owner','admin','manager','staff'), false)
$$;

-- New signup: organisation, owner profile, default location, audit line.
create or replace function public.sp_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_company text;
  v_name text;
begin
  v_company := coalesce(new.raw_user_meta_data->>'company', split_part(new.email, '@', 1) || ' workspace');
  v_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  insert into public.sp_organisations (name) values (v_company) returning id into v_org;
  insert into public.sp_profiles (id, org_id, full_name, email, role, colour)
  values (new.id, v_org, v_name, new.email, 'owner', '#2563EB');
  insert into public.sp_locations (org_id, name, code, kind, is_default)
  values (v_org, 'Main store', 'MAIN', 'store', true);
  insert into public.sp_audit (org_id, actor_id, action, target, detail)
  values (v_org, new.id, 'workspace.created', v_company, 'Organisation and default location created');
  return new;
end;
$$;

drop trigger if exists sp_on_auth_user_created on auth.users;
create trigger sp_on_auth_user_created after insert on auth.users
for each row execute function public.sp_handle_new_user();

create or replace function public.sp_record_movement(
  p_variant uuid,
  p_location uuid,
  p_kind text,
  p_qty int,
  p_reason text default 'other',
  p_reference text default null,
  p_note text default null,
  p_unit_cost numeric default null
) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid := public.sp_current_org();
  v_delta int;
  v_balance int;
begin
  if v_org is null then raise exception 'no organisation for this user'; end if;
  if p_qty is null or p_qty <= 0 then raise exception 'quantity must be positive'; end if;
  if p_kind not in ('in','out','adjust') then raise exception 'unknown movement kind %', p_kind; end if;
  if not exists (select 1 from public.sp_variants where id = p_variant and org_id = v_org) then
    raise exception 'variant not in your organisation';
  end if;

  insert into public.sp_stock (org_id, variant_id, location_id, quantity)
  values (v_org, p_variant, p_location, 0)
  on conflict (variant_id, location_id) do nothing;

  v_delta := case when p_kind = 'in' then p_qty when p_kind = 'out' then -p_qty else p_qty end;

  update public.sp_stock set quantity = quantity + v_delta, updated_at = now()
  where variant_id = p_variant and location_id = p_location
  returning quantity into v_balance;

  if v_balance < 0 then
    raise exception 'not enough stock: balance would be %', v_balance;
  end if;

  insert into public.sp_movements (org_id, variant_id, location_id, kind, quantity, reason, reference, note, unit_cost, balance_after, actor_id)
  values (v_org, p_variant, p_location, p_kind, p_qty, coalesce(p_reason,'other'), p_reference, p_note, p_unit_cost, v_balance, auth.uid());

  return v_balance;
end;
$$;

create or replace function public.sp_transfer_stock(p_variant uuid, p_from uuid, p_to uuid, p_qty int, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_org uuid := public.sp_current_org();
begin
  if p_from = p_to then raise exception 'pick two different locations'; end if;
  if v_org is null then raise exception 'no organisation for this user'; end if;
  perform public.sp_record_movement(p_variant, p_from, 'out', p_qty, 'transfer_out', 'transfer', p_note);
  perform public.sp_record_movement(p_variant, p_to, 'in', p_qty, 'transfer_in', 'transfer', p_note);
end;
$$;

create or replace function public.sp_receive_purchase_order(p_po uuid, p_location uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_org uuid := public.sp_current_org();
  v_number text;
  r record;
  v_count int := 0;
begin
  select number into v_number from public.sp_purchase_orders where id = p_po and org_id = v_org;
  if v_number is null then raise exception 'purchase order not in your organisation'; end if;
  for r in select * from public.sp_po_lines where po_id = p_po and quantity > received_qty loop
    perform public.sp_record_movement(r.variant_id, p_location, 'in', r.quantity - r.received_qty,
      'purchase_order', v_number, 'Received against purchase order', r.unit_cost);
    update public.sp_po_lines set received_qty = quantity where id = r.id;
    v_count := v_count + 1;
  end loop;
  update public.sp_purchase_orders set status = 'received', received_at = now() where id = p_po;
  insert into public.sp_audit (org_id, actor_id, action, target, detail)
  values (v_org, auth.uid(), 'po.received', v_number, v_count || ' lines received');
  return v_count;
end;
$$;

create or replace function public.sp_complete_stocktake(p_stocktake uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_org uuid := public.sp_current_org();
  v_loc uuid;
  r record;
  v_diff int;
  v_count int := 0;
begin
  select location_id into v_loc from public.sp_stocktakes where id = p_stocktake and org_id = v_org;
  if v_loc is null then raise exception 'stocktake not in your organisation'; end if;
  for r in select * from public.sp_stocktake_lines where stocktake_id = p_stocktake and counted is not null loop
    v_diff := r.counted - r.expected;
    if v_diff <> 0 then
      perform public.sp_record_movement(r.variant_id, v_loc, 'adjust', abs(v_diff),
        case when v_diff > 0 then 'stocktake_found' else 'stocktake_lost' end,
        'stocktake', 'Stocktake correction', null);
      v_count := v_count + 1;
    end if;
  end loop;
  update public.sp_stocktakes set status = 'completed', completed_at = now() where id = p_stocktake;
  insert into public.sp_audit (org_id, actor_id, action, target, detail)
  values (v_org, auth.uid(), 'stocktake.completed', p_stocktake::text, v_count || ' adjustments posted');
  return v_count;
end;
$$;
