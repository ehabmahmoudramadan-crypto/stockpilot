'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { CheckCircle2, ClipboardCheck, Play, Plus } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, formatDateTime, formatNumber } from '@/lib/utils';

export default function StocktakePage() {
  const { state, startStocktake, setCount, completeStocktake, variantById, productOf, locationById, canManage, canWrite } = useSp();
  const [startOpen, setStartOpen] = React.useState(false);
  const [locationId, setLocationId] = React.useState(state.locations.find((l) => l.isDefault)?.id ?? state.locations[0]?.id ?? '');
  const [note, setNote] = React.useState('Monthly count');
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const open = state.stocktakes.find((s) => s.status === 'open');
  const current = state.stocktakes.find((s) => s.id === (activeId ?? open?.id));
  const lines = current ? state.stocktakeLines.filter((l) => l.stocktakeId === current.id) : [];
  const counted = lines.filter((l) => l.counted !== null);
  const variances = lines.filter((l) => l.counted !== null && l.counted !== l.expected);

  const visible = lines
    .map((line) => ({ line, variant: variantById(line.variantId), product: productOf(line.variantId) }))
    .filter((r) => r.product)
    .filter((r) => {
      const needle = query.trim().toLowerCase();
      if (!needle) return true;
      return `${r.product!.name} ${r.variant?.sku ?? ''} ${r.variant?.name ?? ''}`.toLowerCase().includes(needle);
    })
    .sort((a, b) => (a.line.counted === null ? -1 : 1) - (b.line.counted === null ? -1 : 1) || a.product!.name.localeCompare(b.product!.name));

  const start = async () => {
    setBusy(true);
    const res = await startStocktake(locationId, note);
    setBusy(false);
    if (res.error) { toast.error('Could not start the count', { description: res.error }); return; }
    toast.success('Stocktake started', { description: 'Every variant at this location has a line with its expected quantity.' });
    setStartOpen(false);
    setActiveId(res.id ?? null);
  };

  const complete = async () => {
    if (!current) return;
    setBusy(true);
    const res = await completeStocktake(current.id);
    setBusy(false);
    if (res.error) { toast.error('Could not complete the count', { description: res.error }); return; }
    toast.success('Stocktake completed', { description: `${res.adjusted ?? 0} corrections posted to the ledger and balances updated.` });
  };

  const saveCount = async (lineId: string, value: string) => {
    const parsed = value === '' ? null : Number(value);
    const res = await setCount(lineId, parsed);
    if (res.error) toast.error('Count not saved', { description: res.error });
  };

  return (
    <div>
      <PageHeader
        title="Stocktake"
        description="Count what is really on the shelf. Completing a count posts an adjustment for every difference, so the ledger explains the correction."
        actions={
          <Button onClick={() => setStartOpen(true)} disabled={!canWrite || Boolean(open)}>
            <Plus className="h-4 w-4" /> {open ? 'A count is already open' : 'Start a count'}
          </Button>
        }
      />

      {current && current.status === 'open' ? (
        <div className="lf-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div>
              <p className="flex items-center gap-2 text-[13px] font-semibold text-navy-800">
                <ClipboardCheck className="h-4 w-4 text-primary" /> Count at {locationById(current.locationId)?.name}
                <Badge variant="warning">Open</Badge>
              </p>
              <p className="text-[11px] text-slate-500">
                Started {formatDateTime(current.createdAt)} · {counted.length} of {lines.length} lines counted · {variances.length} differences
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a line…" className="h-9 w-[200px]" />
              <Button onClick={complete} disabled={busy || counted.length === 0 || !canManage}>
                <CheckCircle2 className="h-4 w-4" /> {busy ? 'Posting…' : 'Complete and post adjustments'}
              </Button>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Item</TableHead>
                <TableHead className="text-right">Expected</TableHead>
                <TableHead className="text-right">Counted</TableHead>
                <TableHead className="text-right">Variance</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(({ line, variant, product }) => {
                const variance = line.counted === null ? null : line.counted - line.expected;
                return (
                  <TableRow key={line.id}>
                    <TableCell className="pl-4">
                      <span className="block max-w-[280px] truncate text-[12px] font-medium text-navy-800">
                        {product!.name}{variant && variant.name !== 'Default' ? ` · ${variant.name}` : ''}
                      </span>
                      <span className="text-[10px] text-slate-400">{variant?.sku}</span>
                    </TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(line.expected)}</TableCell>
                    <TableCell className="text-right">
                      <input
                        type="number"
                        min={0}
                        defaultValue={line.counted ?? ''}
                        onBlur={(e) => saveCount(line.id, e.target.value)}
                        className="h-8 w-20 rounded border border-slate-200 px-2 text-right text-[12px]"
                        placeholder="—"
                      />
                    </TableCell>
                    <TableCell className={`text-right text-[12px] font-medium ${variance === null ? 'text-slate-400' : variance === 0 ? 'text-success-600' : 'text-danger'}`}>
                      {variance === null ? '—' : variance === 0 ? '0' : variance > 0 ? `+${formatNumber(variance)}` : `−${formatNumber(Math.abs(variance))}`}
                    </TableCell>
                    <TableCell className="pr-4">
                      {line.counted === null ? <Badge variant="muted">Not counted</Badge> : variance === 0 ? <Badge variant="success">Matches</Badge> : <Badge variant="warning">Correction</Badge>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="lf-card p-10 text-center">
          <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-[14px] font-medium text-navy-800">No count in progress</p>
          <p className="mt-1 text-[12px] text-slate-500">Start one to count a location. You can leave it open and come back; nothing changes until you complete it.</p>
          <Button className="mt-4" onClick={() => setStartOpen(true)} disabled={!canWrite}><Play className="h-4 w-4" /> Start a count</Button>
        </div>
      )}

      <div className="lf-card mt-4">
        <div className="px-4 pt-4">
          <h2 className="text-[14px] font-semibold text-navy-800">Past counts</h2>
          <p className="text-[11px] text-slate-500">Completed counts and the corrections they posted</p>
        </div>
        <Table className="mt-2">
          <TableHeader><TableRow><TableHead className="pl-4">Started</TableHead><TableHead>Location</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Lines</TableHead><TableHead className="text-right">Differences</TableHead><TableHead className="pr-4">Note</TableHead></TableRow></TableHeader>
          <TableBody>
            {state.stocktakes.map((take) => {
              const takeLines = state.stocktakeLines.filter((l) => l.stocktakeId === take.id);
              const diffs = takeLines.filter((l) => l.counted !== null && l.counted !== l.expected).length;
              return (
                <TableRow key={take.id} className="cursor-pointer" onClick={() => setActiveId(take.id)}>
                  <TableCell className="pl-4 text-[12px] text-slate-600">{formatDate(take.createdAt)}</TableCell>
                  <TableCell className="text-[12px] text-slate-600">{locationById(take.locationId)?.name}</TableCell>
                  <TableCell><Badge variant={take.status === 'completed' ? 'success' : take.status === 'open' ? 'warning' : 'muted'}>{take.status}</Badge></TableCell>
                  <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(takeLines.length)}</TableCell>
                  <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(diffs)}</TableCell>
                  <TableCell className="pr-4 text-[11px] text-slate-500">{take.note || '—'}</TableCell>
                </TableRow>
              );
            })}
            {state.stocktakes.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-[12px] text-slate-400">No stocktakes yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Dialog open={startOpen} onOpenChange={setStartOpen}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader><DialogTitle>Start a stocktake</DialogTitle><DialogDescription>A line is created for every variant with its expected quantity at that location.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Location</Label>
              <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
                {state.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div><Label>Note</Label><Input className="mt-1" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenClose(startOpen, setStartOpen)}>Cancel</Button>
            <Button onClick={start} disabled={busy}>{busy ? 'Starting…' : 'Start count'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function setOpenClose(_current: boolean, setter: (v: boolean) => void) {
  setter(false);
}
