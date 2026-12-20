'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Mail, Phone, Plus, Truck, Pencil } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCurrency, formatNumber } from '@/lib/utils';

export default function SuppliersPage() {
  const { state, saveSupplier, canManage, stockFor, unitCostOf } = useSp();
  const [editing, setEditing] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);

  const rows = state.suppliers.map((supplier) => {
    const products = state.products.filter((p) => p.supplierId === supplier.id);
    const variants = state.variants.filter((v) => products.some((p) => p.id === v.productId));
    const units = variants.reduce((s, v) => s + stockFor(v.id), 0);
    const value = variants.reduce((s, v) => s + stockFor(v.id) * unitCostOf(v.id), 0);
    const openPOs = state.purchaseOrders.filter((p) => p.supplierId === supplier.id && p.status !== 'received' && p.status !== 'cancelled');
    const low = variants.filter((v) => stockFor(v.id) <= (v.reorderPoint ?? 0)).length;
    return { supplier, products: products.length, units, value, openPOs: openPOs.length, low };
  });

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Who you buy from, how long they take, and what you currently hold of their products."
        actions={<Button onClick={() => { setEditing(null); setOpen(true); }} disabled={!canManage}><Plus className="h-4 w-4" /> New supplier</Button>}
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ supplier, products, units, value, openPOs, low }) => (
          <div key={supplier.id} className="lf-card p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary"><Truck className="h-4 w-4" /></span>
                <div>
                  <p className="text-[13px] font-semibold text-navy-800">{supplier.name}</p>
                  <p className="text-[11px] text-slate-500">{supplier.contactName || 'No contact'} · {supplier.leadTimeDays} day lead time</p>
                </div>
              </div>
              {canManage && (
                <Button variant="ghost" size="icon-sm" onClick={() => { setEditing(supplier.id); setOpen(true); }} aria-label="Edit supplier"><Pencil className="h-3.5 w-3.5" /></Button>
              )}
            </div>
            <div className="mt-3 space-y-1 text-[11px] text-slate-600">
              {supplier.email && <p className="flex items-center gap-1.5 truncate"><Mail className="h-3 w-3 text-slate-400" /> {supplier.email}</p>}
              {supplier.phone && <p className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-slate-400" /> {supplier.phone}</p>}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
              <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Products</p><p className="text-[15px] font-semibold text-navy-800">{formatNumber(products)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-slate-400">On hand</p><p className="text-[15px] font-semibold text-navy-800">{formatNumber(units)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Value</p><p className="text-[15px] font-semibold text-navy-800">{formatCurrency(value, state.org?.currency)}</p></div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {low > 0 && <Badge variant="warning">{low} low</Badge>}
              {openPOs > 0 && <Badge variant="default">{openPOs} open PO</Badge>}
              <Link href="/purchase-orders" className="ml-auto text-[11px] font-semibold text-primary">Orders →</Link>
            </div>
            {supplier.notes && <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{supplier.notes}</p>}
          </div>
        ))}
        {rows.length === 0 && (
          <div className="lf-card col-span-full p-10 text-center">
            <Truck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-[14px] font-medium text-navy-800">No suppliers yet</p>
            <p className="mt-1 text-[12px] text-slate-500">Add the people you buy from, then link products to them so reordering is one click.</p>
          </div>
        )}
      </div>

      <SupplierDialog open={open} onOpenChange={setOpen} supplierId={editing} onSave={saveSupplier} />
    </div>
  );
}

function SupplierDialog({ open, onOpenChange, supplierId, onSave }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  supplierId: string | null;
  onSave: ReturnType<typeof useSp>['saveSupplier'];
}) {
  const { state } = useSp();
  const existing = state.suppliers.find((s) => s.id === supplierId);
  const [form, setForm] = React.useState({ name: '', contactName: '', email: '', phone: '', leadTimeDays: '7', notes: '' });
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setForm(existing ? {
      name: existing.name, contactName: existing.contactName, email: existing.email, phone: existing.phone,
      leadTimeDays: String(existing.leadTimeDays), notes: existing.notes,
    } : { name: '', contactName: '', email: '', phone: '', leadTimeDays: '7', notes: '' });
  }, [open, existing]);

  const submit = async () => {
    if (!form.name.trim()) { toast.error('Give the supplier a name'); return; }
    setBusy(true);
    const res = await onSave({
      id: existing?.id, name: form.name.trim(), contactName: form.contactName, email: form.email, phone: form.phone,
      leadTimeDays: Number(form.leadTimeDays) || 0, notes: form.notes,
    });
    setBusy(false);
    if (res.error) { toast.error('Supplier not saved', { description: res.error }); return; }
    toast.success(existing ? 'Supplier updated' : 'Supplier added');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader><DialogTitle>{existing ? 'Edit supplier' : 'New supplier'}</DialogTitle><DialogDescription>Lead time is used to warn you when a reorder is getting late.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Name</Label><Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Contact person</Label><Input className="mt-1" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></div>
          <div><Label>Lead time (days)</Label><Input type="number" className="mt-1" value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })} /></div>
          <div><Label>Email</Label><Input className="mt-1" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Phone</Label><Input className="mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="col-span-2"><Label>Notes</Label><Textarea className="mt-1" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : existing ? 'Save changes' : 'Add supplier'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
