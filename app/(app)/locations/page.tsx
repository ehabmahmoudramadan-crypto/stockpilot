'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Boxes, Pencil, Plus, Warehouse, Store, Truck } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCurrency, formatNumber } from '@/lib/utils';

const ICONS = { store: Store, warehouse: Warehouse, van: Truck, other: Boxes };

export default function LocationsPage() {
  const { state, saveLocation, canManage, stockFor, unitCostOf } = useSp();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="Locations"
        description="Stores, warehouses and vans. Stock is counted per location, so a transfer is two ledger rows, never a guess."
        actions={<Button onClick={() => { setEditing(null); setOpen(true); }} disabled={!canManage}><Plus className="h-4 w-4" /> New location</Button>}
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.locations.map((loc) => {
          const rows = state.stock.filter((s) => s.locationId === loc.id);
          const units = rows.reduce((s, r) => s + r.quantity, 0);
          const value = rows.reduce((s, r) => s + r.quantity * unitCostOf(r.variantId), 0);
          const skus = rows.filter((r) => r.quantity > 0).length;
          const Icon = ICONS[loc.kind] ?? Boxes;
          return (
            <div key={loc.id} className="lf-card p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-800"><Icon className="h-4 w-4" /></span>
                  <div>
                    <p className="flex items-center gap-1.5 text-[13px] font-semibold text-navy-800">
                      {loc.name} {loc.isDefault && <Badge variant="muted">Default</Badge>}
                    </p>
                    <p className="text-[11px] capitalize text-slate-500">{loc.kind} · {loc.code || 'no code'}</p>
                  </div>
                </div>
                {canManage && (
                  <Button variant="ghost" size="icon-sm" onClick={() => { setEditing(loc.id); setOpen(true); }} aria-label="Edit location"><Pencil className="h-3.5 w-3.5" /></Button>
                )}
              </div>
              {loc.address && <p className="mt-2 text-[11px] text-slate-500">{loc.address}</p>}
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Units</p><p className="text-[15px] font-semibold text-navy-800">{formatNumber(units)}</p></div>
                <div><p className="text-[10px] uppercase tracking-wide text-slate-400">SKUs</p><p className="text-[15px] font-semibold text-navy-800">{formatNumber(skus)}</p></div>
                <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Value</p><p className="text-[15px] font-semibold text-navy-800">{formatCurrency(value, state.org?.currency)}</p></div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="lf-card mt-4 p-5">
        <h2 className="text-[14px] font-semibold text-navy-800">How stock moves between locations</h2>
        <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-slate-500">
          A transfer writes a stock out at the origin and a stock in at the destination in the same action, so both balances and the ledger agree. Use it for warehouse to store, or store to van.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-600">
          {state.locations.map((loc) => (
            <span key={loc.id} className="rounded-full bg-slate-100 px-2.5 py-1">{loc.name}: {formatNumber(state.stock.filter((s) => s.locationId === loc.id).reduce((s, r) => s + r.quantity, 0))} units</span>
          ))}
        </div>
      </div>

      <LocationDialog open={open} onOpenChange={setOpen} locationId={editing} onSave={saveLocation} />
    </div>
  );
}

function LocationDialog({ open, onOpenChange, locationId, onSave }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  locationId: string | null;
  onSave: ReturnType<typeof useSp>['saveLocation'];
}) {
  const { state } = useSp();
  const existing = state.locations.find((l) => l.id === locationId);
  const [form, setForm] = React.useState({ name: '', code: '', address: '', kind: 'store', isDefault: false });
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setForm(existing ? { name: existing.name, code: existing.code, address: existing.address, kind: existing.kind, isDefault: existing.isDefault }
      : { name: '', code: '', address: '', kind: 'store', isDefault: false });
  }, [open, existing]);

  const submit = async () => {
    if (!form.name.trim()) { toast.error('Give the location a name'); return; }
    setBusy(true);
    const res = await onSave({ id: existing?.id, name: form.name.trim(), code: form.code, address: form.address, kind: form.kind as 'store', isDefault: form.isDefault });
    setBusy(false);
    if (res.error) { toast.error('Location not saved', { description: res.error }); return; }
    toast.success(existing ? 'Location updated' : 'Location added');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px]">
        <DialogHeader><DialogTitle>{existing ? 'Edit location' : 'New location'}</DialogTitle><DialogDescription>Stock, stocktakes and purchase orders all point at a location.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Name</Label><Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Giza warehouse" /></div>
          <div><Label>Code</Label><Input className="mt-1" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="WH-GZ" /></div>
          <div>
            <Label>Kind</Label>
            <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="store">Store</option><option value="warehouse">Warehouse</option><option value="van">Van</option><option value="other">Other</option>
            </select>
          </div>
          <div className="col-span-2"><Label>Address</Label><Input className="mt-1" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <label className="col-span-2 flex items-center gap-2 text-[12px] text-slate-600">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="h-3.5 w-3.5 rounded border-slate-300" />
            Use as the default receiving location
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : existing ? 'Save changes' : 'Add location'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
