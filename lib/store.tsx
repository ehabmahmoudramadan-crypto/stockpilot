'use client';

import * as React from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabase, supabaseConfigured } from './supabase/client';
import type {
  AuditRow, Category, Location, Movement, MovementKind, Org, POLine, POStatus, Product, Profile,
  PurchaseOrder, Role, StockRow, Stocktake, StocktakeLine, Supplier, Variant,
} from './types';

type Row = Record<string, any>;

const num = (v: unknown) => Number(v ?? 0);
const ms = (v: string | null | undefined) => (v ? new Date(v).getTime() : 0);

export type DataState = {
  org: Org | null;
  me: Profile | null;
  profiles: Profile[];
  locations: Location[];
  suppliers: Supplier[];
  categories: Category[];
  products: Product[];
  variants: Variant[];
  stock: StockRow[];
  movements: Movement[];
  purchaseOrders: PurchaseOrder[];
  poLines: POLine[];
  stocktakes: Stocktake[];
  stocktakeLines: StocktakeLine[];
  audit: AuditRow[];
};

const empty: DataState = {
  org: null, me: null, profiles: [], locations: [], suppliers: [], categories: [], products: [],
  variants: [], stock: [], movements: [], purchaseOrders: [], poLines: [], stocktakes: [],
  stocktakeLines: [], audit: [],
};

type Ctx = {
  state: DataState;
  ready: boolean;
  error: string | null;
  session: Session | null;
  canManage: boolean;
  canWrite: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (input: { name: string; email: string; password: string; company: string }) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  seedDemo: () => Promise<{ error: string | null; inserted: number }>;
  variantById: (id: string) => Variant | undefined;
  productOf: (variantId: string) => Product | undefined;
  productById: (id: string | null) => Product | undefined;
  variantsOf: (productId: string) => Variant[];
  locationById: (id: string | null) => Location | undefined;
  supplierById: (id: string | null) => Supplier | undefined;
  categoryById: (id: string | null) => Category | undefined;
  stockAt: (variantId: string, locationId: string) => number;
  stockFor: (variantId: string) => number;
  reorderPointOf: (variantId: string) => number;
  unitCostOf: (variantId: string) => number;
  unitPriceOf: (variantId: string) => number;
  valueOf: (variantId: string) => number;
  isLow: (variantId: string) => boolean;
  lowStock: { variant: Variant; product: Product; qty: number; point: number }[];
  search: (query: string) => { variant: Variant; product: Product; qty: number }[];
  createProduct: (input: {
    name: string; sku: string; barcode: string; categoryId: string | null; supplierId: string | null;
    unit: string; cost: number; price: number; reorderPoint: number; reorderQty: number; description: string;
    variants: { name: string; sku: string; barcode: string; attributes?: Record<string, string> }[];
  }) => Promise<{ error: string | null }>;
  updateProduct: (id: string, patch: Partial<Product> & { variants?: { id?: string; name: string; sku: string; barcode: string }[] }) => Promise<{ error: string | null }>;
  recordMovement: (input: { variantId: string; locationId: string; kind: MovementKind; qty: number; reason: string; reference?: string; note?: string; unitCost?: number | null }) => Promise<{ error: string | null }>;
  transfer: (input: { variantId: string; from: string; to: string; qty: number; note?: string }) => Promise<{ error: string | null }>;
  saveLocation: (input: { id?: string; name: string; code: string; address: string; kind: Location['kind']; isDefault?: boolean }) => Promise<{ error: string | null }>;
  saveSupplier: (input: { id?: string; name: string; contactName: string; email: string; phone: string; leadTimeDays: number; notes: string }) => Promise<{ error: string | null }>;
  createPO: (input: { supplierId: string; expectedAt: string | null; notes: string; lines: { variantId: string; quantity: number; unitCost: number }[] }) => Promise<{ error: string | null }>;
  setPOStatus: (id: string, status: POStatus) => Promise<{ error: string | null }>;
  receivePO: (id: string, locationId: string) => Promise<{ error: string | null; received?: number }>;
  startStocktake: (locationId: string, note: string) => Promise<{ error: string | null; id?: string }>;
  setCount: (lineId: string, counted: number | null) => Promise<{ error: string | null }>;
  completeStocktake: (id: string) => Promise<{ error: string | null; adjusted?: number }>;
  updateSettings: (patch: Partial<Org>) => Promise<{ error: string | null }>;
  updateMemberRole: (id: string, role: Role) => Promise<{ error: string | null }>;
};

const SpContext = React.createContext<Ctx | null>(null);

const toProduct = (r: Row): Product => ({
  id: r.id, name: r.name, sku: r.sku, barcode: r.barcode ?? '', categoryId: r.category_id ?? null,
  supplierId: r.supplier_id ?? null, unit: r.unit ?? 'pcs', cost: num(r.cost), price: num(r.price),
  reorderPoint: num(r.reorder_point), reorderQty: num(r.reorder_qty), description: r.description ?? '',
  status: r.status ?? 'active', createdAt: ms(r.created_at),
});

const toVariant = (r: Row): Variant => ({
  id: r.id, productId: r.product_id, name: r.name, sku: r.sku, barcode: r.barcode ?? '',
  cost: r.cost === null ? null : num(r.cost), price: r.price === null ? null : num(r.price),
  reorderPoint: r.reorder_point === null ? null : num(r.reorder_point), attributes: r.attributes ?? {},
});

const toMovement = (r: Row): Movement => ({
  id: r.id, variantId: r.variant_id, locationId: r.location_id, kind: r.kind, quantity: num(r.quantity),
  reason: r.reason ?? 'other', reference: r.reference ?? '', note: r.note ?? '',
  unitCost: r.unit_cost === null ? null : num(r.unit_cost),
  balanceAfter: r.balance_after === null ? null : num(r.balance_after),
  actorId: r.actor_id ?? null, createdAt: ms(r.created_at),
});

export function SpProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<DataState>(empty);
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const supabase = React.useMemo(() => (supabaseConfigured ? getSupabase() : null), []);

  const load = React.useCallback(async (current: Session | null) => {
    if (!supabase) { setError('The backend is not configured for this build.'); setReady(true); return; }
    if (!current) { setState(empty); setReady(true); setError(null); return; }
    const q = (table: string, order?: string, ascending = true, limit?: number) => {
      let req = supabase.from(table).select('*');
      if (order) req = req.order(order, { ascending });
      if (limit) req = req.limit(limit);
      return req;
    };
    const [org, profiles, locations, suppliers, categories, products, variants, stock, movements, pos, poLines, takes, takeLines, audit] =
      await Promise.all([
        supabase.from('sp_organisations').select('*').limit(1).maybeSingle(),
        q('sp_profiles', 'created_at'),
        q('sp_locations', 'created_at'),
        q('sp_suppliers', 'name'),
        q('sp_categories', 'name'),
        q('sp_products', 'created_at', false),
        q('sp_variants', 'created_at'),
        q('sp_stock'),
        q('sp_movements', 'created_at', false, 1200),
        q('sp_purchase_orders', 'created_at', false),
        q('sp_po_lines'),
        q('sp_stocktakes', 'created_at', false),
        q('sp_stocktake_lines'),
        q('sp_audit', 'created_at', false, 200),
      ]);
    const first = [org, profiles, locations, products, variants, stock, movements].find((r) => r.error);
    if (first?.error) { setError(first.error.message); setReady(true); return; }
    const orgRow = org.data as Row | null;
    const meRow = ((profiles.data as Row[]) ?? []).find((p) => p.id === current.user.id);
    setState({
      org: orgRow ? {
        id: orgRow.id, name: orgRow.name, industry: orgRow.industry ?? 'Retail', currency: orgRow.currency ?? 'EGP',
        timezone: orgRow.timezone ?? 'Africa/Cairo', plan: orgRow.plan ?? 'Growth', lowStockBuffer: num(orgRow.low_stock_buffer),
      } : null,
      me: meRow ? {
        id: meRow.id, orgId: meRow.org_id, name: meRow.full_name ?? meRow.email ?? 'You', email: meRow.email ?? '',
        role: meRow.role as Role, colour: meRow.colour ?? '#2563EB', status: meRow.status ?? 'active',
      } : null,
      profiles: ((profiles.data as Row[]) ?? []).map((r) => ({
        id: r.id, orgId: r.org_id, name: r.full_name ?? r.email ?? 'Member', email: r.email ?? '',
        role: r.role as Role, colour: r.colour ?? '#2563EB', status: r.status ?? 'active',
      })),
      locations: ((locations.data as Row[]) ?? []).map((r) => ({
        id: r.id, name: r.name, code: r.code ?? '', address: r.address ?? '',
        kind: r.kind as Location['kind'], isDefault: Boolean(r.is_default),
      })),
      suppliers: ((suppliers.data as Row[]) ?? []).map((r) => ({
        id: r.id, name: r.name, contactName: r.contact_name ?? '', email: r.email ?? '', phone: r.phone ?? '',
        leadTimeDays: num(r.lead_time_days), notes: r.notes ?? '',
      })),
      categories: ((categories.data as Row[]) ?? []).map((r) => ({ id: r.id, name: r.name })),
      products: ((products.data as Row[]) ?? []).map(toProduct),
      variants: ((variants.data as Row[]) ?? []).map(toVariant),
      stock: ((stock.data as Row[]) ?? []).map((r) => ({
        variantId: r.variant_id, locationId: r.location_id, quantity: num(r.quantity), updatedAt: ms(r.updated_at),
      })),
      movements: ((movements.data as Row[]) ?? []).map(toMovement),
      purchaseOrders: ((pos.data as Row[]) ?? []).map((r) => ({
        id: r.id, supplierId: r.supplier_id ?? null, number: r.number, status: r.status as POStatus,
        expectedAt: r.expected_at ?? null, notes: r.notes ?? '', total: num(r.total), createdAt: ms(r.created_at),
        receivedAt: r.received_at ? ms(r.received_at) : null,
      })),
      poLines: ((poLines.data as Row[]) ?? []).map((r) => ({
        id: r.id, poId: r.po_id, variantId: r.variant_id, quantity: num(r.quantity),
        receivedQty: num(r.received_qty), unitCost: num(r.unit_cost),
      })),
      stocktakes: ((takes.data as Row[]) ?? []).map((r) => ({
        id: r.id, locationId: r.location_id, status: r.status as Stocktake['status'], note: r.note ?? '',
        createdAt: ms(r.created_at), completedAt: r.completed_at ? ms(r.completed_at) : null,
      })),
      stocktakeLines: ((takeLines.data as Row[]) ?? []).map((r) => ({
        id: r.id, stocktakeId: r.stocktake_id, variantId: r.variant_id, expected: num(r.expected),
        counted: r.counted === null ? null : num(r.counted),
      })),
      audit: ((audit.data as Row[]) ?? []).map((r) => ({
        id: r.id, actorId: r.actor_id ?? null, action: r.action, target: r.target ?? '', detail: r.detail ?? '',
        createdAt: ms(r.created_at),
      })),
    });
    setError(null);
    setReady(true);
  }, [supabase]);

  React.useEffect(() => {
    if (!supabase) { setError('The backend is not configured for this build.'); setReady(true); return; }
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      void load(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, next) => {
      setSession(next);
      void load(next);
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, [supabase, load]);

  const write = React.useCallback(async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
    const res = await Promise.resolve(fn());
    if (res?.error) { setError(res.error.message); return { error: res.error.message }; }
    await load(session);
    return { error: null };
  }, [load, session]);

  const ctx = React.useMemo<Ctx>(() => {
    const variantMap = new Map(state.variants.map((v) => [v.id, v]));
    const productMap = new Map(state.products.map((p) => [p.id, p]));
    const stockMap = new Map<string, number>();
    state.stock.forEach((s) => stockMap.set(s.variantId, (stockMap.get(s.variantId) ?? 0) + s.quantity));
    const stockAtMap = new Map(state.stock.map((s) => [`${s.variantId}:${s.locationId}`, s.quantity]));
    const variantById = (id: string) => variantMap.get(id);
    const productOf = (variantId: string) => {
      const v = variantMap.get(variantId);
      return v ? productMap.get(v.productId) : undefined;
    };
    const reorderPointOf = (variantId: string) => {
      const v = variantMap.get(variantId);
      if (!v) return 0;
      return v.reorderPoint ?? productOf(variantId)?.reorderPoint ?? 0;
    };
    const unitCostOf = (variantId: string) => {
      const v = variantMap.get(variantId);
      return v?.cost ?? productOf(variantId)?.cost ?? 0;
    };
    const unitPriceOf = (variantId: string) => {
      const v = variantMap.get(variantId);
      return v?.price ?? productOf(variantId)?.price ?? 0;
    };
    const stockFor = (variantId: string) => stockMap.get(variantId) ?? 0;
    const buffer = state.org?.lowStockBuffer ?? 0;
    const isLow = (variantId: string) => stockFor(variantId) <= reorderPointOf(variantId) + buffer;
    const lowStock = state.variants
      .map((variant) => ({ variant, product: productMap.get(variant.productId)!, qty: stockFor(variant.id), point: reorderPointOf(variant.id) }))
      .filter((r) => r.product && r.qty <= r.point + buffer)
      .sort((a, b) => a.qty - b.qty);

    return {
      state, ready, error, session,
      canManage: ['owner', 'admin', 'manager'].includes(state.me?.role ?? ''),
      canWrite: ['owner', 'admin', 'manager', 'staff'].includes(state.me?.role ?? ''),
      signIn: async (email, password) => {
        if (!supabase) return { error: 'Backend not configured' };
        const { error: e } = await supabase.auth.signInWithPassword({ email, password });
        return { error: e?.message ?? null };
      },
      signUp: async ({ name, email, password, company }) => {
        if (!supabase) return { error: 'Backend not configured', needsConfirm: false };
        const { data, error: e } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, company } } });
        if (e) return { error: e.message, needsConfirm: false };
        return { error: null, needsConfirm: !data.session };
      },
      signOut: async () => { if (supabase) await supabase.auth.signOut(); setState(empty); },
      reload: async () => load(session),
      seedDemo: async () => {
        if (!supabase) return { error: 'Backend not configured', inserted: 0 };
        const { data, error: e } = await supabase.rpc('sp_seed_demo');
        if (e) { setError(e.message); return { error: e.message, inserted: 0 }; }
        await load(session);
        return { error: null, inserted: num(data) };
      },
      variantById, productOf, stockAt: (v, l) => stockAtMap.get(`${v}:${l}`) ?? 0, stockFor,
      productById: (id) => (id ? productMap.get(id) : undefined),
      variantsOf: (productId) => state.variants.filter((v) => v.productId === productId),
      locationById: (id) => state.locations.find((l) => l.id === id),
      supplierById: (id) => state.suppliers.find((s) => s.id === id),
      categoryById: (id) => state.categories.find((c) => c.id === id),
      reorderPointOf, unitCostOf, unitPriceOf,
      valueOf: (variantId) => stockFor(variantId) * unitCostOf(variantId),
      isLow,
      lowStock,
      search: (query) => {
        const needle = query.trim().toLowerCase();
        return state.variants
          .map((variant) => ({ variant, product: productMap.get(variant.productId)!, qty: stockFor(variant.id) }))
          .filter((r) => r.product)
          .filter((r) => !needle || [r.product.name, r.product.sku, r.product.barcode, r.variant.sku, r.variant.barcode, r.variant.name]
            .some((field) => (field ?? '').toLowerCase().includes(needle)))
          .slice(0, 40);
      },
      createProduct: async (input) => {
        if (!supabase) return { error: 'Backend not configured' };
        const orgId = state.org?.id;
        if (!orgId) return { error: 'No workspace loaded' };
        const { data, error: e } = await supabase.from('sp_products').insert({
          org_id: orgId, name: input.name, sku: input.sku, barcode: input.barcode || null,
          category_id: input.categoryId, supplier_id: input.supplierId, unit: input.unit,
          cost: input.cost, price: input.price, reorder_point: input.reorderPoint,
          reorder_qty: input.reorderQty, description: input.description,
        }).select('id').single();
        if (e) { setError(e.message); return { error: e.message }; }
        const rows = (input.variants.length ? input.variants : [{ name: 'Default', sku: input.sku, barcode: input.barcode }])
          .map((v) => ({
            org_id: orgId, product_id: data.id, name: v.name, sku: v.sku, barcode: v.barcode || null,
            cost: input.cost, price: input.price, reorder_point: input.reorderPoint, attributes: v.attributes ?? {},
          }));
        const { error: ve } = await supabase.from('sp_variants').insert(rows);
        if (ve) { setError(ve.message); return { error: ve.message }; }
        await load(session);
        return { error: null };
      },
      updateProduct: async (id, patch) => {
        if (!supabase) return { error: 'Backend not configured' };
        const body: Row = {};
        if (patch.name !== undefined) body.name = patch.name;
        if (patch.barcode !== undefined) body.barcode = patch.barcode || null;
        if (patch.categoryId !== undefined) body.category_id = patch.categoryId;
        if (patch.supplierId !== undefined) body.supplier_id = patch.supplierId;
        if (patch.cost !== undefined) body.cost = patch.cost;
        if (patch.price !== undefined) body.price = patch.price;
        if (patch.reorderPoint !== undefined) body.reorder_point = patch.reorderPoint;
        if (patch.reorderQty !== undefined) body.reorder_qty = patch.reorderQty;
        if (patch.description !== undefined) body.description = patch.description;
        if (patch.status !== undefined) body.status = patch.status;
        const { error: e } = await supabase.from('sp_products').update(body).eq('id', id);
        if (e) { setError(e.message); return { error: e.message }; }
        await load(session);
        return { error: null };
      },
      recordMovement: async (input) => write(() => supabase!.rpc('sp_record_movement', {
        p_variant: input.variantId, p_location: input.locationId, p_kind: input.kind, p_qty: input.qty,
        p_reason: input.reason, p_reference: input.reference ?? null, p_note: input.note ?? null,
        p_unit_cost: input.unitCost ?? null,
      })),
      transfer: async (input) => write(() => supabase!.rpc('sp_transfer_stock', {
        p_variant: input.variantId, p_from: input.from, p_to: input.to, p_qty: input.qty, p_note: input.note ?? null,
      })),
      saveLocation: async (input) => {
        if (!supabase) return { error: 'Backend not configured' };
        const orgId = state.org?.id;
        if (!orgId) return { error: 'No workspace loaded' };
        const body = { org_id: orgId, name: input.name, code: input.code, address: input.address, kind: input.kind, is_default: input.isDefault ?? false };
        const res = input.id
          ? await supabase.from('sp_locations').update(body).eq('id', input.id)
          : await supabase.from('sp_locations').insert(body);
        if (res.error) { setError(res.error.message); return { error: res.error.message }; }
        await load(session);
        return { error: null };
      },
      saveSupplier: async (input) => {
        if (!supabase) return { error: 'Backend not configured' };
        const orgId = state.org?.id;
        if (!orgId) return { error: 'No workspace loaded' };
        const body = { org_id: orgId, name: input.name, contact_name: input.contactName, email: input.email, phone: input.phone, lead_time_days: input.leadTimeDays, notes: input.notes };
        const res = input.id
          ? await supabase.from('sp_suppliers').update(body).eq('id', input.id)
          : await supabase.from('sp_suppliers').insert(body);
        if (res.error) { setError(res.error.message); return { error: res.error.message }; }
        await load(session);
        return { error: null };
      },
      createPO: async (input) => {
        if (!supabase) return { error: 'Backend not configured' };
        const orgId = state.org?.id;
        if (!orgId) return { error: 'No workspace loaded' };
        const nextNumber = `PO-${1001 + state.purchaseOrders.length}`;
        const total = input.lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0);
        const { data, error: e } = await supabase.from('sp_purchase_orders').insert({
          org_id: orgId, supplier_id: input.supplierId, number: nextNumber, status: 'draft',
          expected_at: input.expectedAt, notes: input.notes, total,
        }).select('id').single();
        if (e) { setError(e.message); return { error: e.message }; }
        const { error: le } = await supabase.from('sp_po_lines').insert(input.lines.map((l) => ({
          org_id: orgId, po_id: data.id, variant_id: l.variantId, quantity: l.quantity, unit_cost: l.unitCost,
        })));
        if (le) { setError(le.message); return { error: le.message }; }
        await supabase.from('sp_audit').insert({ org_id: orgId, actor_id: state.me?.id, action: 'po.created', target: nextNumber, detail: `${input.lines.length} lines` });
        await load(session);
        return { error: null };
      },
      setPOStatus: async (id, status) => {
        if (!supabase) return { error: 'Backend not configured' };
        const { error: e } = await supabase.from('sp_purchase_orders').update({ status }).eq('id', id);
        if (e) { setError(e.message); return { error: e.message }; }
        await load(session);
        return { error: null };
      },
      receivePO: async (id, locationId) => {
        if (!supabase) return { error: 'Backend not configured' };
        const { data, error: e } = await supabase.rpc('sp_receive_purchase_order', { p_po: id, p_location: locationId });
        if (e) { setError(e.message); return { error: e.message }; }
        await load(session);
        return { error: null, received: num(data) };
      },
      startStocktake: async (locationId, note) => {
        if (!supabase) return { error: 'Backend not configured' };
        const orgId = state.org?.id;
        if (!orgId) return { error: 'No workspace loaded' };
        const { data, error: e } = await supabase.from('sp_stocktakes').insert({ org_id: orgId, location_id: locationId, note }).select('id').single();
        if (e) { setError(e.message); return { error: e.message }; }
        const lines = state.variants.map((v) => ({
          org_id: orgId, stocktake_id: data.id, variant_id: v.id,
          expected: state.stock.find((s) => s.variantId === v.id && s.locationId === locationId)?.quantity ?? 0,
        }));
        const { error: le } = await supabase.from('sp_stocktake_lines').insert(lines);
        if (le) { setError(le.message); return { error: le.message }; }
        await load(session);
        return { error: null, id: data.id };
      },
      setCount: async (lineId, counted) => {
        if (!supabase) return { error: 'Backend not configured' };
        const { error: e } = await supabase.from('sp_stocktake_lines').update({ counted }).eq('id', lineId);
        if (e) { setError(e.message); return { error: e.message }; }
        setState((prev) => ({ ...prev, stocktakeLines: prev.stocktakeLines.map((l) => (l.id === lineId ? { ...l, counted } : l)) }));
        return { error: null };
      },
      completeStocktake: async (id) => {
        if (!supabase) return { error: 'Backend not configured' };
        const { data, error: e } = await supabase.rpc('sp_complete_stocktake', { p_stocktake: id });
        if (e) { setError(e.message); return { error: e.message }; }
        await load(session);
        return { error: null, adjusted: num(data) };
      },
      updateSettings: async (patch) => {
        if (!supabase || !state.org) return { error: 'Backend not configured' };
        const body: Row = {};
        if (patch.name !== undefined) body.name = patch.name;
        if (patch.industry !== undefined) body.industry = patch.industry;
        if (patch.currency !== undefined) body.currency = patch.currency;
        if (patch.timezone !== undefined) body.timezone = patch.timezone;
        if (patch.plan !== undefined) body.plan = patch.plan;
        if (patch.lowStockBuffer !== undefined) body.low_stock_buffer = patch.lowStockBuffer;
        const { error: e } = await supabase.from('sp_organisations').update(body).eq('id', state.org.id);
        if (e) { setError(e.message); return { error: e.message }; }
        await load(session);
        return { error: null };
      },
      updateMemberRole: async (id, role) => {
        if (!supabase) return { error: 'Backend not configured' };
        const { error: e } = await supabase.from('sp_profiles').update({ role }).eq('id', id);
        if (e) { setError(e.message); return { error: e.message }; }
        await load(session);
        return { error: null };
      },
    };
  }, [state, ready, error, session, supabase, load, write]);

  return <SpContext.Provider value={ctx}>{children}</SpContext.Provider>;
}

export function useSp() {
  const ctx = React.useContext(SpContext);
  if (!ctx) throw new Error('useSp must be used inside SpProvider');
  return ctx;
}

export const DEMO = { email: 'demo@stockpilot.app', password: 'StockPilot2026!' };
