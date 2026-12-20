'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowDownToLine, ClipboardList, TriangleAlert, Truck } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, formatNumber } from '@/lib/utils';

export default function AlertsPage() {
  const { state, lowStock, supplierById, canManage, createPO } = useSp();
  const [selected, setSelected] = React.useState<string[]>([]);
  const [orderOpen, setOrderOpen] = React.useState(false);

  const rows = lowStock.map((row) => {
    const supplierId = row.product.supplierId ?? '';
    const suggested = Math.max(row.product.reorderQty, row.point - row.qty);
    return { ...row, supplierId, suggested, cost: row.variant.cost ?? row.product.cost };
  });

  const bySupplier = React.useMemo(() => {
    const groups = new Map<string, typeof rows>();
    rows.forEach((row) => {
      const key = row.supplierId || 'none';
      groups.set(key, [...(groups.get(key) ?? []), row]);
    });
    return Array.from(groups.entries());
  }, [rows]);

  const selectedRows = rows.filter((r) => selected.includes(r.variant.id));
  const orderValue = selectedRows.reduce((s, r) => s + r.suggested * r.cost, 0);

  const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const suggestForSupplier = (supplierId: string) => {
    const ids = rows.filter((r) => (r.supplierId || 'none') === supplierId).map((r) => r.variant.id);
    setSelected(ids);
    setOrderOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Low stock"
        description="Everything at or below its reorder point, with a suggested quantity based on what you normally order. Turn a selection into a purchase order in one step."
        actions={
          <>
            <Button variant="outline" asChild><Link href="/purchase-orders"><ClipboardList className="h-4 w-4" /> Purchase orders</Link></Button>
            <Button disabled={!selected.length || !canManage} onClick={() => setOrderOpen(true)}>
              <Truck className="h-4 w-4" /> Create PO ({selected.length})
            </Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-3 gap-3">
        <div className="lf-card px-4 py-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Items to reorder</p>
          <p className="text-[20px] font-semibold text-navy-800">{formatNumber(rows.length)}</p>
        </div>
        <div className="lf-card px-4 py-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Completely out</p>
          <p className="text-[20px] font-semibold text-danger">{formatNumber(rows.filter((r) => r.qty === 0).length)}</p>
        </div>
        <div className="lf-card px-4 py-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Selection value</p>
          <p className="text-[20px] font-semibold text-navy-800">{formatCurrency(orderValue, state.org?.currency)}</p>
        </div>
      </div>

      {bySupplier.map(([supplierId, group]) => (
        <div key={supplierId} className="lf-card mb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Truck className="h-3.5 w-3.5" /></span>
              <div>
                <p className="text-[13px] font-semibold text-navy-800">{supplierId === 'none' ? 'No supplier set' : supplierById(supplierId)?.name ?? 'Supplier'}</p>
                <p className="text-[11px] text-slate-500">
                  {supplierId === 'none' ? 'Assign a supplier to order these' : `${supplierById(supplierId)?.leadTimeDays ?? '—'} day lead time · ${supplierById(supplierId)?.contactName || 'no contact'}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">{group.length} items</span>
              <Button size="sm" variant="outline" disabled={!canManage || supplierId === 'none'} onClick={() => suggestForSupplier(supplierId)}>
                Suggest order
              </Button>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8 pl-4"></TableHead>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">On hand</TableHead>
                <TableHead className="text-right">Reorder at</TableHead>
                <TableHead className="text-right">Suggested qty</TableHead>
                <TableHead className="text-right">Unit cost</TableHead>
                <TableHead className="pr-4 text-right">Line value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {group.map((row) => (
                <TableRow key={row.variant.id}>
                  <TableCell className="pl-4">
                    <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300" checked={selected.includes(row.variant.id)} onChange={() => toggle(row.variant.id)} />
                  </TableCell>
                  <TableCell>
                    <Link href={`/products/detail?variant=${row.variant.id}`} className="block max-w-[260px] truncate text-[12px] font-medium text-navy-800 hover:text-primary">
                      {row.product.name}{row.variant.name !== 'Default' ? ` · ${row.variant.name}` : ''}
                    </Link>
                    <span className="text-[10px] text-slate-400">{row.variant.sku}</span>
                  </TableCell>
                  <TableCell className="text-right"><Badge variant={row.qty === 0 ? 'danger' : 'warning'}>{formatNumber(row.qty)}</Badge></TableCell>
                  <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(row.point)}</TableCell>
                  <TableCell className="text-right text-[12px] font-medium text-navy-800">{formatNumber(row.suggested)}</TableCell>
                  <TableCell className="text-right text-[12px] text-slate-600">{formatCurrency(row.cost, state.org?.currency)}</TableCell>
                  <TableCell className="pr-4 text-right text-[12px] text-slate-600">{formatCurrency(row.suggested * row.cost, state.org?.currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ))}

      {rows.length === 0 && (
        <div className="lf-card p-10 text-center">
          <TriangleAlert className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-[14px] font-medium text-navy-800">Nothing needs reordering</p>
          <p className="mt-1 text-[12px] text-slate-500">Every variant is above its reorder point. Alerts appear here the moment one drops to it.</p>
        </div>
      )}

      <CreatePODialog
        open={orderOpen}
        onOpenChange={setOrderOpen}
        lines={selectedRows.map((r) => ({ variantId: r.variant.id, quantity: r.suggested, unitCost: r.cost }))}
        defaultSupplier={selectedRows[0]?.supplierId || state.suppliers[0]?.id || ''}
        onCreate={createPO}
        onDone={() => setSelected([])}
      />
    </div>
  );
}

function CreatePODialog({
  open, onOpenChange, lines, defaultSupplier, onCreate, onDone,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  lines: { variantId: string; quantity: number; unitCost: number }[];
  defaultSupplier: string;
  onCreate: ReturnType<typeof useSp>['createPO'];
  onDone: () => void;
}) {
  const { state, productOf, variantById } = useSp();
  const [supplierId, setSupplierId] = React.useState(defaultSupplier);
  const [expectedAt, setExpectedAt] = React.useState('');
  const [notes, setNotes] = React.useState('Reorder from low stock alerts');
  const [rows, setRows] = React.useState(lines);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { if (open) { setRows(lines); setSupplierId(defaultSupplier); } }, [open, lines, defaultSupplier]);

  const total = rows.reduce((s, l) => s + l.quantity * l.unitCost, 0);

  const submit = async () => {
    if (!supplierId) { toast.error('Pick a supplier'); return; }
    if (!rows.length) { toast.error('Nothing selected'); return; }
    setBusy(true);
    const res = await onCreate({ supplierId, expectedAt: expectedAt || null, notes, lines: rows });
    setBusy(false);
    if (res.error) { toast.error('Purchase order not created', { description: res.error }); return; }
    toast.success('Purchase order created', { description: `${rows.length} lines, ${formatCurrency(total, state.org?.currency)}. It is a draft until you send it.` });
    onDone();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Create purchase order</DialogTitle>
          <DialogDescription>Draft the order from your low stock. Sending it and receiving it are separate steps, so nothing touches stock until it arrives.</DialogDescription>
        </DialogHeader>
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
        <div className="max-h-[240px] overflow-y-auto rounded-lg border border-slate-200">
          <Table>
            <TableHeader><TableRow><TableHead className="pl-3">Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Unit cost</TableHead><TableHead className="pr-3 text-right">Total</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((line, index) => {
                const variant = variantById(line.variantId);
                const product = productOf(line.variantId);
                return (
                  <TableRow key={line.variantId}>
                    <TableCell className="pl-3 text-[12px] text-navy-800">{product?.name}{variant && variant.name !== 'Default' ? ` · ${variant.name}` : ''}</TableCell>
                    <TableCell className="text-right">
                      <input
                        type="number"
                        min={1}
                        value={line.quantity}
                        onChange={(e) => setRows(rows.map((r, i) => (i === index ? { ...r, quantity: Number(e.target.value) || 1 } : r)))}
                        className="h-7 w-16 rounded border border-slate-200 px-1 text-right text-[12px]"
                      />
                    </TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatCurrency(line.unitCost, state.org?.currency)}</TableCell>
                    <TableCell className="pr-3 text-right text-[12px] text-slate-600">{formatCurrency(line.quantity * line.unitCost, state.org?.currency)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-slate-500">{rows.length} lines</span>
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
