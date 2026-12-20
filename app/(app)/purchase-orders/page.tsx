'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ChevronDown, ClipboardList, PackageCheck, Plus, Send, X, Search } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PO_STATUS_LABELS, type POStatus } from '@/lib/types';
import { cn, formatCurrency, formatDate, formatNumber } from '@/lib/utils';

const STATUS_VARIANT: Record<POStatus, 'default' | 'accent' | 'warning' | 'success' | 'muted' | 'danger'> = {
  draft: 'muted', sent: 'default', partial: 'warning', received: 'success', cancelled: 'danger',
};

export default function PurchaseOrdersPage() {
  const { state, supplierById, canManage, setPOStatus, receivePO, variantById, productOf, locationById } = useSp();
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [receiving, setReceiving] = React.useState<string | null>(null);
  const [receiveLocation, setReceiveLocation] = React.useState(state.locations.find((l) => l.isDefault)?.id ?? state.locations[0]?.id ?? '');
  const [busy, setBusy] = React.useState(false);

  const lines = (poId: string) => state.poLines.filter((l) => l.poId === poId);
  const statuses: POStatus[] = ['draft', 'sent', 'partial', 'received', 'cancelled'];

  const send = async (id: string) => {
    setBusy(true);
    const res = await setPOStatus(id, 'sent');
    setBusy(false);
    if (res.error) { toast.error('Could not update the order', { description: res.error }); return; }
    toast.success('Order marked as sent');
  };

  const receive = async () => {
    if (!receiving) return;
    setBusy(true);
    const res = await receivePO(receiving, receiveLocation);
    setBusy(false);
    if (res.error) { toast.error('Receiving failed', { description: res.error }); return; }
    toast.success('Stock received', { description: `${res.received ?? 0} lines posted into ${locationById(receiveLocation)?.name ?? 'the location'}. Balances updated.` });
    setReceiving(null);
  };

  return (
    <div>
      <PageHeader
        title="Purchase orders"
        description="What you ordered from suppliers, what has arrived, and what is still on its way. Receiving an order writes stock in for every line."
        actions={<Button onClick={() => setCreateOpen(true)} disabled={!canManage}><Plus className="h-4 w-4" /> New purchase order</Button>}
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {statuses.map((status) => {
          const count = state.purchaseOrders.filter((p) => p.status === status).length;
          return (
            <span key={status} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600">
              {PO_STATUS_LABELS[status]} <span className="rounded bg-white px-1 text-[10px] font-semibold text-navy-800">{count}</span>
            </span>
          );
        })}
      </div>

      <div className="space-y-2">
        {state.purchaseOrders.map((po) => {
          const poLines = lines(po.id);
          const open = expanded === po.id;
          return (
            <div key={po.id} className="lf-card overflow-hidden">
              <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                <button onClick={() => setExpanded(open ? null : po.id)} className="flex flex-1 items-center gap-3 text-left">
                  <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', open && 'rotate-180')} />
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary"><ClipboardList className="h-4 w-4" /></span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-navy-800">{po.number}</span>
                      <Badge variant={STATUS_VARIANT[po.status]}>{PO_STATUS_LABELS[po.status]}</Badge>
                    </span>
                    <span className="block truncate text-[11px] text-slate-500">
                      {supplierById(po.supplierId)?.name ?? 'No supplier'} · {poLines.length} lines · created {formatDate(po.createdAt)}
                      {po.expectedAt ? ` · expected ${formatDate(po.expectedAt)}` : ''}
                    </span>
                  </span>
                </button>
                <span className="text-[13px] font-semibold text-navy-800">{formatCurrency(po.total, state.org?.currency)}</span>
                <div className="flex items-center gap-1.5">
                  {po.status === 'draft' && canManage && (
                    <Button size="sm" variant="outline" onClick={() => send(po.id)} disabled={busy}><Send className="h-3.5 w-3.5" /> Mark sent</Button>
                  )}
                  {(po.status === 'sent' || po.status === 'partial') && canManage && (
                    <Button size="sm" onClick={() => setReceiving(po.id)}><PackageCheck className="h-3.5 w-3.5" /> Receive</Button>
                  )}
                  {po.status === 'draft' && canManage && (
                    <Button size="sm" variant="ghost" onClick={() => setPOStatus(po.id, 'cancelled')}><X className="h-3.5 w-3.5" /></Button>
                  )}
                </div>
              </div>
              {open && (
                <div className="border-t border-slate-100 bg-slate-50/40">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Item</TableHead>
                        <TableHead className="text-right">Ordered</TableHead>
                        <TableHead className="text-right">Received</TableHead>
                        <TableHead className="text-right">Unit cost</TableHead>
                        <TableHead className="pr-4 text-right">Line total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {poLines.map((line) => {
                        const variant = variantById(line.variantId);
                        const product = productOf(line.variantId);
                        return (
                          <TableRow key={line.id}>
                            <TableCell className="pl-4">
                              <Link href={`/products/detail?variant=${line.variantId}`} className="text-[12px] font-medium text-navy-800 hover:text-primary">
                                {product?.name ?? 'Item'}{variant && variant.name !== 'Default' ? ` · ${variant.name}` : ''}
                              </Link>
                              <span className="ml-2 text-[10px] text-slate-400">{variant?.sku}</span>
                            </TableCell>
                            <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(line.quantity)}</TableCell>
                            <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(line.receivedQty)}</TableCell>
                            <TableCell className="text-right text-[12px] text-slate-600">{formatCurrency(line.unitCost, state.org?.currency)}</TableCell>
                            <TableCell className="pr-4 text-right text-[12px] text-slate-600">{formatCurrency(line.quantity * line.unitCost, state.org?.currency)}</TableCell>
                          </TableRow>
                        );
                      })}
                      {poLines.length === 0 && <TableRow><TableCell colSpan={5} className="py-6 text-center text-[12px] text-slate-400">This order has no lines.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                  {po.notes && <p className="px-4 py-2 text-[11px] text-slate-500">{po.notes}</p>}
                </div>
              )}
            </div>
          );
        })}
        {state.purchaseOrders.length === 0 && (
          <div className="lf-card p-10 text-center">
            <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-[14px] font-medium text-navy-800">No purchase orders yet</p>
            <p className="mt-1 text-[12px] text-slate-500">Create one from low stock, or start a blank order here.</p>
          </div>
        )}
      </div>

      <NewPODialog open={createOpen} onOpenChange={setCreateOpen} />

      <Dialog open={Boolean(receiving)} onOpenChange={(v) => { if (!v) setReceiving(null); }}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Receive this order</DialogTitle>
            <DialogDescription>Every outstanding line is posted as stock in at the location you pick, and the order is marked received.</DialogDescription>
          </DialogHeader>
          <div>
            <Label>Receiving location</Label>
            <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={receiveLocation} onChange={(e) => setReceiveLocation(e.target.value)}>
              {state.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiving(null)}>Cancel</Button>
            <Button onClick={receive} disabled={busy}>{busy ? 'Receiving…' : 'Receive into stock'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NewPODialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { state, createPO, productOf, variantById, unitCostOf, stockFor } = useSp();
  const [supplierId, setSupplierId] = React.useState('');
  const [expectedAt, setExpectedAt] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [lines, setLines] = React.useState<{ variantId: string; quantity: number; unitCost: number }[]>([]);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open) { setSupplierId(state.suppliers[0]?.id ?? ''); setExpectedAt(''); setNotes(''); setLines([]); setQuery(''); }
  }, [open, state.suppliers]);

  const matches = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.variants
      .map((variant) => ({ variant, product: productOf(variant.id) }))
      .filter((r) => r.product)
      .filter((r) => !needle || `${r.product!.name} ${r.variant.name} ${r.variant.sku}`.toLowerCase().includes(needle))
      .slice(0, 6);
  }, [query, state.variants, productOf]);

  const add = (variantId: string) => {
    if (lines.some((l) => l.variantId === variantId)) return;
    const product = productOf(variantId);
    setLines([...lines, { variantId, quantity: product?.reorderQty || 10, unitCost: unitCostOf(variantId) }]);
    setQuery('');
  };

  const total = lines.reduce((s, l) => s + l.quantity * l.unitCost, 0);

  const submit = async () => {
    if (!supplierId) { toast.error('Pick a supplier'); return; }
    if (!lines.length) { toast.error('Add at least one line'); return; }
    setBusy(true);
    const res = await createPO({ supplierId, expectedAt: expectedAt || null, notes, lines });
    setBusy(false);
    if (res.error) { toast.error('Order not created', { description: res.error }); return; }
    toast.success('Purchase order created', { description: `${lines.length} lines · ${formatCurrency(total, state.org?.currency)}` });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[640px]">
        <DialogHeader><DialogTitle>New purchase order</DialogTitle><DialogDescription>Start a draft, add what you need, then send it to the supplier.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Supplier</Label>
            <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Pick a supplier</option>
              {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div><Label>Expected date</Label><Input type="date" className="mt-1" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} /></div>
        </div>
        <div>
          <Label>Add items</Label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a product or SKU to add" className="pl-8" />
          </div>
          {query && (
            <div className="mt-1 max-h-[150px] overflow-y-auto rounded-lg border border-slate-100">
              {matches.map(({ variant, product }) => (
                <button key={variant.id} onClick={() => add(variant.id)} className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-50">
                  <span className="text-[12px] text-navy-800">{product!.name}{variant.name !== 'Default' ? ` · ${variant.name}` : ''}</span>
                  <span className="text-[10px] text-slate-400">{formatNumber(stockFor(variant.id))} on hand</span>
                </button>
              ))}
              {matches.length === 0 && <p className="px-3 py-2 text-[11px] text-slate-400">No match.</p>}
            </div>
          )}
        </div>
        <div className="max-h-[220px] overflow-y-auto rounded-lg border border-slate-200">
          <Table>
            <TableHeader><TableRow><TableHead className="pl-3">Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Unit cost</TableHead><TableHead className="pr-3 text-right"></TableHead></TableRow></TableHeader>
            <TableBody>
              {lines.map((line, index) => {
                const variant = variantById(line.variantId);
                const product = productOf(line.variantId);
                return (
                  <TableRow key={line.variantId}>
                    <TableCell className="pl-3 text-[12px] text-navy-800">{product?.name}{variant && variant.name !== 'Default' ? ` · ${variant.name}` : ''}</TableCell>
                    <TableCell className="text-right">
                      <input type="number" min={1} value={line.quantity} onChange={(e) => setLines(lines.map((l, i) => (i === index ? { ...l, quantity: Number(e.target.value) || 1 } : l)))} className="h-7 w-16 rounded border border-slate-200 px-1 text-right text-[12px]" />
                    </TableCell>
                    <TableCell className="text-right">
                      <input type="number" min={0} value={line.unitCost} onChange={(e) => setLines(lines.map((l, i) => (i === index ? { ...l, unitCost: Number(e.target.value) || 0 } : l)))} className="h-7 w-20 rounded border border-slate-200 px-1 text-right text-[12px]" />
                    </TableCell>
                    <TableCell className="pr-3 text-right">
                      <button onClick={() => setLines(lines.filter((_, i) => i !== index))} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-3.5 w-3.5" /></button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {lines.length === 0 && <TableRow><TableCell colSpan={4} className="py-6 text-center text-[11px] text-slate-400">No lines yet. Search above to add items.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        <div>
          <Label>Notes</Label>
          <Input className="mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, agreed price…" />
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-slate-500">{lines.length} lines</span>
          <span className="font-semibold text-navy-800">Total {formatCurrency(total, state.org?.currency)}</span>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Creating…' : 'Create draft order'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
