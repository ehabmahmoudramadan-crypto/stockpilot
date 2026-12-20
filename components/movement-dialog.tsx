'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { ArrowDownToLine, ArrowUpFromLine, Scale, ArrowLeftRight, Search } from 'lucide-react';
import { useSp } from '@/lib/store';
import { ADJUST_REASONS, IN_REASONS, OUT_REASONS, REASON_LABELS, type MovementKind } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn, formatNumber } from '@/lib/utils';

type Mode = MovementKind | 'transfer';

const MODES: { id: Mode; label: string; icon: typeof ArrowDownToLine }[] = [
  { id: 'in', label: 'Stock in', icon: ArrowDownToLine },
  { id: 'out', label: 'Stock out', icon: ArrowUpFromLine },
  { id: 'adjust', label: 'Adjust', icon: Scale },
  { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
];

export function MovementDialog({
  open, onOpenChange, defaultVariantId, defaultMode = 'out', defaultLocationId, onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultVariantId?: string;
  defaultMode?: Mode;
  defaultLocationId?: string;
  onSaved?: () => void;
}) {
  const { state, recordMovement, transfer, stockAt, stockFor, productOf } = useSp();
  const [mode, setMode] = React.useState<Mode>(defaultMode);
  const [variantId, setVariantId] = React.useState(defaultVariantId ?? '');
  const [locationId, setLocationId] = React.useState(defaultLocationId ?? '');
  const [toLocationId, setToLocationId] = React.useState('');
  const [qty, setQty] = React.useState('1');
  const [reason, setReason] = React.useState('sale');
  const [reference, setReference] = React.useState('');
  const [note, setNote] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setMode(defaultMode);
    setVariantId(defaultVariantId ?? '');
    setLocationId(defaultLocationId ?? state.locations.find((l) => l.isDefault)?.id ?? state.locations[0]?.id ?? '');
    setToLocationId(state.locations.find((l) => !l.isDefault && l.kind === 'warehouse')?.id ?? state.locations[1]?.id ?? '');
    setQty('1');
    setReason(defaultMode === 'in' ? 'purchase_order' : defaultMode === 'adjust' ? 'correction' : 'sale');
    setReference('');
    setNote('');
    setQuery('');
  }, [open, defaultMode, defaultVariantId, defaultLocationId, state.locations]);

  const reasons = mode === 'in' ? IN_REASONS : mode === 'adjust' ? ADJUST_REASONS : OUT_REASONS;
  const matches = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.variants
      .map((variant) => ({ variant, product: productOf(variant.id) }))
      .filter((r) => r.product)
      .filter((r) => !needle || `${r.product!.name} ${r.variant.name} ${r.variant.sku} ${r.variant.barcode}`.toLowerCase().includes(needle))
      .slice(0, 6);
  }, [query, state.variants, productOf]);

  const selected = state.variants.find((v) => v.id === variantId);
  const selectedProduct = selected ? productOf(selected.id) : undefined;
  const onHand = variantId && locationId ? stockAt(variantId, locationId) : 0;

  const submit = async () => {
    const n = Number(qty);
    if (!variantId) { toast.error('Pick a product variant first'); return; }
    if (!locationId) { toast.error('Pick a location'); return; }
    if (!Number.isFinite(n) || n <= 0) { toast.error('Quantity must be a positive number'); return; }
    setBusy(true);
    const res = mode === 'transfer'
      ? await transfer({ variantId, from: locationId, to: toLocationId, qty: n, note: note || undefined })
      : await recordMovement({ variantId, locationId, kind: mode, qty: n, reason, reference: reference || undefined, note: note || undefined, unitCost: mode === 'in' ? (selected?.cost ?? selectedProduct?.cost ?? null) : null });
    setBusy(false);
    if (res.error) { toast.error('Movement not saved', { description: res.error }); return; }
    toast.success(mode === 'transfer' ? 'Stock transferred' : 'Movement posted', {
      description: `${formatNumber(n)} × ${selectedProduct?.name ?? 'item'}${selected && selected.name !== 'Default' ? ` (${selected.name})` : ''} · ${REASON_LABELS[reason] ?? reason}`,
    });
    onOpenChange(false);
    onSaved?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Record a stock movement</DialogTitle>
          <DialogDescription>Every change to a balance is written to the ledger with a reason, so the history always explains the number.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
          {MODES.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => { setMode(m.id); setReason(m.id === 'in' ? 'purchase_order' : m.id === 'adjust' ? 'correction' : 'sale'); }}
                className={cn('flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors',
                  mode === m.id ? 'bg-white text-navy-800 shadow-sm' : 'text-slate-500 hover:text-navy-800')}
              >
                <Icon className="h-3.5 w-3.5" /> {m.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <div>
            <Label>Product variant</Label>
            {selected ? (
              <div className="mt-1 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-navy-800">
                    {selectedProduct?.name}{selected.name !== 'Default' ? ` · ${selected.name}` : ''}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{selected.sku} · {formatNumber(stockFor(selected.id))} on hand in total</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setVariantId('')}>Change</Button>
              </div>
            ) : (
              <div className="mt-1">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, SKU or barcode" className="pl-8" autoFocus />
                </div>
                <div className="mt-1 max-h-[168px] overflow-y-auto rounded-lg border border-slate-100">
                  {matches.map(({ variant, product }) => (
                    <button
                      key={variant.id}
                      onClick={() => { setVariantId(variant.id); setQuery(''); }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] text-navy-800">{product!.name}{variant.name !== 'Default' ? ` · ${variant.name}` : ''}</span>
                        <span className="block truncate text-[10px] text-slate-400">{variant.sku}</span>
                      </span>
                      <span className="text-[11px] text-slate-500">{formatNumber(stockFor(variant.id))}</span>
                    </button>
                  ))}
                  {matches.length === 0 && <p className="px-3 py-3 text-[12px] text-slate-400">No variant matches.</p>}
                </div>
              </div>
            )}
          </div>

          <div className={cn('grid gap-3', mode === 'transfer' ? 'grid-cols-2' : 'grid-cols-2')}>
            <div>
              <Label>{mode === 'transfer' ? 'From location' : 'Location'}</Label>
              <Select value={locationId} onValueChange={setLocationId}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Pick a location" /></SelectTrigger>
                <SelectContent>
                  {state.locations.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {variantId && <p className="mt-1 text-[11px] text-slate-500">{formatNumber(onHand)} on hand here</p>}
            </div>
            {mode === 'transfer' ? (
              <div>
                <Label>To location</Label>
                <Select value={toLocationId} onValueChange={setToLocationId}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Pick a location" /></SelectTrigger>
                  <SelectContent>
                    {state.locations.filter((l) => l.id !== locationId).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div>
                <Label>Reason</Label>
                <Select value={reason} onValueChange={setReason}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {reasons.map((r) => <SelectItem key={r} value={r}>{REASON_LABELS[r] ?? r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quantity</Label>
              <Input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Reference <span className="text-slate-400">(optional)</span></Label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="PO-1002, order #812" className="mt-1" />
            </div>
          </div>

          <div>
            <Label>Note <span className="text-slate-400">(optional)</span></Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything the next person should know" className="mt-1" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : mode === 'transfer' ? 'Transfer stock' : 'Post movement'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
