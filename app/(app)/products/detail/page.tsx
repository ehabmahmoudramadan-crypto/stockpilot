'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Barcode, Package, Pencil, Scale, ArrowLeftRight, Truck, Warehouse,
} from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { MovementDialog } from '@/components/movement-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { REASON_LABELS } from '@/lib/types';
import { cn, formatCurrency, formatDateTime, formatNumber, timeAgo } from '@/lib/utils';

function ProductDetailPage() {
  const params = useSearchParams();
  const productId = params.get('product') ?? '';
  const variantParam = params.get('variant') ?? '';
  const { state, productById, variantsOf, variantById, stockFor, stockAt, valueOf, reorderPointOf, isLow, categoryById, supplierById, locationById, updateProduct, canManage } = useSp();
  const [selectedVariant, setSelectedVariant] = React.useState(variantParam);
  const [dialog, setDialog] = React.useState<null | 'in' | 'out' | 'adjust' | 'transfer'>(null);
  const [editOpen, setEditOpen] = React.useState(false);

  const seedVariant = variantById(variantParam);
  const product = productById(productId || seedVariant?.productId || '');
  const variants = product ? variantsOf(product.id) : [];
  const activeVariant = variants.find((v) => v.id === (selectedVariant || variantParam)) ?? variants[0];
  const actor = (id: string | null) => state.profiles.find((p) => p.id === id)?.name ?? 'System';

  React.useEffect(() => { if (variantParam) setSelectedVariant(variantParam); }, [variantParam]);

  if (!product) {
    return (
      <div className="lf-card p-10 text-center">
        <Package className="mx-auto h-8 w-8 text-slate-300" />
        <p className="mt-3 text-[14px] font-medium text-navy-800">Product not found</p>
        <p className="mt-1 text-[12px] text-slate-500">It may belong to another workspace, or the link is out of date.</p>
        <Button className="mt-4" variant="outline" asChild><Link href="/products"><ArrowLeft className="h-4 w-4" /> Back to products</Link></Button>
      </div>
    );
  }

  const movements = state.movements.filter((m) => (activeVariant ? m.variantId === activeVariant.id : variants.some((v) => v.id === m.variantId))).slice(0, 40);
  const units = variants.reduce((sum, v) => sum + stockFor(v.id), 0);
  const value = variants.reduce((sum, v) => sum + valueOf(v.id), 0);

  return (
    <div>
      <Link href="/products" className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> Products
      </Link>
      <PageHeader
        title={product.name}
        description={`${product.sku}${product.barcode ? ` · ${product.barcode}` : ''} · ${categoryById(product.categoryId)?.name ?? 'Uncategorised'} · supplied by ${supplierById(product.supplierId)?.name ?? 'nobody yet'}`}
        actions={
          <>
            {canManage && <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil className="h-4 w-4" /> Edit</Button>}
            <Button variant="outline" onClick={() => setDialog('transfer')}><ArrowLeftRight className="h-4 w-4" /> Transfer</Button>
            <Button variant="outline" onClick={() => setDialog('adjust')}><Scale className="h-4 w-4" /> Adjust</Button>
            <Button variant="outline" onClick={() => setDialog('in')}><ArrowDownToLine className="h-4 w-4" /> Stock in</Button>
            <Button onClick={() => setDialog('out')}><ArrowUpFromLine className="h-4 w-4" /> Stock out</Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lf-card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">On hand, all locations</p>
              <p className="mt-1 text-[30px] font-semibold leading-none text-navy-800">{formatNumber(units)} <span className="text-[14px] font-medium text-slate-400">{product.unit}</span></p>
              <p className="mt-1 text-[12px] text-slate-500">{formatCurrency(value, state.org?.currency)} at cost · {formatCurrency(variants.reduce((s, v) => s + stockFor(v.id) * (v.price ?? product.price), 0), state.org?.currency)} at retail</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              {units === 0 ? <Badge variant="danger">Out of stock</Badge> : variants.some((v) => isLow(v.id)) ? <Badge variant="warning">Below reorder point</Badge> : <Badge variant="success">Healthy</Badge>}
              <span className="text-[11px] text-slate-500">Reorder at {formatNumber(product.reorderPoint)} · order {formatNumber(product.reorderQty)}</span>
            </div>
          </div>

          {variants.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {variants.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVariant(v.id)}
                  className={cn('rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                    activeVariant?.id === v.id ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
                >
                  {v.name} <span className="opacity-70">· {formatNumber(stockFor(v.id))}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {state.locations.map((loc) => {
              const qty = activeVariant ? stockAt(activeVariant.id, loc.id) : 0;
              return (
                <div key={loc.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <Warehouse className="h-3.5 w-3.5" /> {loc.name}
                  </div>
                  <p className="mt-1 text-[20px] font-semibold text-navy-800">{formatNumber(qty)}</p>
                  <p className="text-[10px] capitalize text-slate-400">{loc.kind} · {loc.code || '—'}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lf-card p-5">
          <h2 className="text-[13px] font-semibold text-navy-800">Variant detail</h2>
          {activeVariant ? (
            <dl className="mt-3 space-y-2 text-[12px]">
              {[
                ['Variant', activeVariant.name],
                ['SKU', activeVariant.sku],
                ['Barcode', activeVariant.barcode || '—'],
                ['Cost', formatCurrency(activeVariant.cost ?? product.cost, state.org?.currency)],
                ['Price', formatCurrency(activeVariant.price ?? product.price, state.org?.currency)],
                ['Reorder point', formatNumber(reorderPointOf(activeVariant.id))],
                ['Margin', `${Math.round((((activeVariant.price ?? product.price) - (activeVariant.cost ?? product.cost)) / Math.max(activeVariant.price ?? product.price, 1)) * 100)}%`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="truncate font-medium text-navy-800">{v}</dd>
                </div>
              ))}
              {Object.entries(activeVariant.attributes).length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Attributes</dt>
                  <dd className="text-right text-[11px] text-navy-800">{Object.entries(activeVariant.attributes).map(([k, v]) => `${k}: ${v}`).join(', ')}</dd>
                </div>
              )}
            </dl>
          ) : <p className="mt-2 text-[12px] text-slate-500">This product has no variants yet.</p>}
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
            <Barcode className="h-4 w-4 text-slate-400" />
            <span className="font-mono text-[11px] tracking-wider text-navy-800">{activeVariant?.barcode || product.barcode || 'no barcode'}</span>
          </div>
          {product.description && <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{product.description}</p>}
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
            <Truck className="h-3.5 w-3.5" /> {supplierById(product.supplierId)?.name ?? 'No supplier'} · {supplierById(product.supplierId)?.leadTimeDays ?? '—'} day lead time
          </div>
        </div>
      </div>

      <div className="lf-card mt-4">
        <div className="flex items-center justify-between px-5 pt-4">
          <div>
            <h2 className="text-[14px] font-semibold text-navy-800">Movement history</h2>
            <p className="text-[11px] text-slate-500">Every change to this variant, with the reason and the balance it left behind</p>
          </div>
          <Link href="/movements" className="text-[11px] font-semibold text-primary">Full ledger</Link>
        </div>
        <Table className="mt-2">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">When</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="pr-5">By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="pl-5 text-[11px] text-slate-500" title={formatDateTime(m.createdAt)}>{timeAgo(m.createdAt)}</TableCell>
                <TableCell>
                  <Badge variant={m.kind === 'in' ? 'accent' : m.kind === 'out' ? 'default' : 'warning'}>{m.kind}</Badge>
                </TableCell>
                <TableCell className="text-right text-[12px] font-medium text-navy-800">{m.kind === 'out' ? '−' : m.kind === 'in' ? '+' : '±'}{formatNumber(m.quantity)}</TableCell>
                <TableCell className="text-[12px] text-slate-600">{REASON_LABELS[m.reason] ?? m.reason}</TableCell>
                <TableCell className="text-[12px] text-slate-600">{locationById(m.locationId)?.name ?? '—'}</TableCell>
                <TableCell className="text-[11px] text-slate-500">{m.reference || '—'}</TableCell>
                <TableCell className="text-right text-[12px] text-slate-600">{m.balanceAfter === null ? '—' : formatNumber(m.balanceAfter)}</TableCell>
                <TableCell className="pr-5 text-[11px] text-slate-500">{actor(m.actorId)}</TableCell>
              </TableRow>
            ))}
            {movements.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center text-[12px] text-slate-400">No movements for this variant yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <MovementDialog
        open={dialog !== null}
        onOpenChange={(v) => { if (!v) setDialog(null); }}
        defaultVariantId={activeVariant?.id}
        defaultMode={dialog ?? 'out'}
      />
      <EditProductDialog open={editOpen} onOpenChange={setEditOpen} productId={product.id} onSave={updateProduct} />
    </div>
  );
}

function EditProductDialog({
  open, onOpenChange, productId, onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  productId: string;
  onSave: ReturnType<typeof useSp>['updateProduct'];
}) {
  const { state, productById } = useSp();
  const product = productById(productId);
  const [form, setForm] = React.useState({ name: '', barcode: '', cost: '0', price: '0', reorderPoint: '0', reorderQty: '0', description: '', categoryId: '', supplierId: '' });
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open && product) {
      setForm({
        name: product.name, barcode: product.barcode, cost: String(product.cost), price: String(product.price),
        reorderPoint: String(product.reorderPoint), reorderQty: String(product.reorderQty),
        description: product.description, categoryId: product.categoryId ?? '', supplierId: product.supplierId ?? '',
      });
    }
  }, [open, product]);

  const submit = async () => {
    setBusy(true);
    const res = await onSave(productId, {
      name: form.name, barcode: form.barcode, cost: Number(form.cost) || 0, price: Number(form.price) || 0,
      reorderPoint: Number(form.reorderPoint) || 0, reorderQty: Number(form.reorderQty) || 0,
      description: form.description, categoryId: form.categoryId || null, supplierId: form.supplierId || null,
    });
    setBusy(false);
    if (res.error) { toast.error('Product not saved', { description: res.error }); return; }
    toast.success('Product updated');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader><DialogTitle>Edit product</DialogTitle><DialogDescription>Changes apply to the product; variant-level costs override these.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Name</Label><Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Barcode</Label><Input className="mt-1" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} /></div>
          <div>
            <Label>Category</Label>
            <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              <option value="">Uncategorised</option>
              {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Supplier</Label>
            <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
              <option value="">No supplier</option>
              {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div><Label>Cost</Label><Input type="number" className="mt-1" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
          <div><Label>Price</Label><Input type="number" className="mt-1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div><Label>Reorder point</Label><Input type="number" className="mt-1" value={form.reorderPoint} onChange={(e) => setForm({ ...form, reorderPoint: e.target.value })} /></div>
          <div><Label>Reorder quantity</Label><Input type="number" className="mt-1" value={form.reorderQty} onChange={(e) => setForm({ ...form, reorderQty: e.target.value })} /></div>
          <div className="col-span-2"><Label>Description</Label><Textarea className="mt-1" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


export default function ProductDetailRoute() {
  return (
    <Suspense fallback={<div className="lf-card p-10 text-center text-[12px] text-slate-400">Loading product…</div>}>
      <ProductDetailPage />
    </Suspense>
  );
}
