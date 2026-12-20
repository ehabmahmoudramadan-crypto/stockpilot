'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Download, Plus, Scale, Search } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { MovementDialog } from '@/components/movement-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { REASON_LABELS } from '@/lib/types';
import { downloadCsv, formatDateTime, formatNumber, timeAgo } from '@/lib/utils';

export default function MovementsPage() {
  const { state, productOf, variantById, locationById } = useSp();
  const [dialog, setDialog] = React.useState<null | 'in' | 'out' | 'adjust' | 'transfer'>(null);
  const [kind, setKind] = React.useState('all');
  const [location, setLocation] = React.useState('all');
  const [reason, setReason] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [limit, setLimit] = React.useState(60);

  const reasons = React.useMemo(() => Array.from(new Set(state.movements.map((m) => m.reason))).sort(), [state.movements]);

  const rows = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.movements
      .filter((m) => kind === 'all' || m.kind === kind)
      .filter((m) => location === 'all' || m.locationId === location)
      .filter((m) => reason === 'all' || m.reason === reason)
      .filter((m) => {
        if (!needle) return true;
        const variant = variantById(m.variantId);
        const product = productOf(m.variantId);
        return [product?.name, product?.sku, variant?.sku, variant?.barcode, m.reference, m.note]
          .some((field) => (field ?? '').toLowerCase().includes(needle));
      });
  }, [state.movements, kind, location, reason, query, variantById, productOf]);

  const exportCsv = () => {
    downloadCsv('stockpilot-movements.csv', rows.map((m) => ({
      When: new Date(m.createdAt).toISOString(),
      Product: productOf(m.variantId)?.name ?? '',
      SKU: variantById(m.variantId)?.sku ?? '',
      Type: m.kind,
      Quantity: m.quantity,
      Reason: REASON_LABELS[m.reason] ?? m.reason,
      Location: locationById(m.locationId)?.name ?? '',
      Reference: m.reference,
      'Balance after': m.balanceAfter ?? '',
      By: state.profiles.find((p) => p.id === m.actorId)?.name ?? 'System',
    })));
    toast.success('Ledger exported', { description: `${rows.length} movements written to CSV` });
  };

  const totalIn = rows.filter((m) => m.kind === 'in').reduce((s, m) => s + m.quantity, 0);
  const totalOut = rows.filter((m) => m.kind === 'out').reduce((s, m) => s + m.quantity, 0);

  return (
    <div>
      <PageHeader
        title="Stock movements"
        description="The ledger: every unit that came in, went out or was corrected, with the reason and the balance it left behind. Nothing edits history."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4" /> Export</Button>
            <Button variant="outline" onClick={() => setDialog('transfer')}><ArrowLeftRight className="h-4 w-4" /> Transfer</Button>
            <Button variant="outline" onClick={() => setDialog('adjust')}><Scale className="h-4 w-4" /> Adjust</Button>
            <Button onClick={() => setDialog('in')}><ArrowDownToLine className="h-4 w-4" /> Stock in</Button>
            <Button onClick={() => setDialog('out')}><ArrowUpFromLine className="h-4 w-4" /> Stock out</Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-3 gap-3">
        {[
          { label: 'Movements in view', value: formatNumber(rows.length), icon: Plus },
          { label: 'Units in', value: formatNumber(totalIn), icon: ArrowDownToLine },
          { label: 'Units out', value: formatNumber(totalOut), icon: ArrowUpFromLine },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="lf-card flex items-center gap-3 px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Icon className="h-4 w-4" /></span>
            <div><p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p><p className="text-[18px] font-semibold text-navy-800">{value}</p></div>
          </div>
        ))}
      </div>

      <div className="lf-card">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search product, SKU, barcode or reference…" className="pl-9" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={kind} onValueChange={setKind}>
              <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="in">Stock in</SelectItem>
                <SelectItem value="out">Stock out</SelectItem>
                <SelectItem value="adjust">Adjustments</SelectItem>
              </SelectContent>
            </Select>
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All locations</SelectItem>
                {state.locations.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All reasons</SelectItem>
                {reasons.map((r) => <SelectItem key={r} value={r}>{REASON_LABELS[r] ?? r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">When</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="pr-4">By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, limit).map((m) => {
              const variant = variantById(m.variantId);
              const product = productOf(m.variantId);
              return (
                <TableRow key={m.id}>
                  <TableCell className="pl-4 text-[11px] text-slate-500" title={formatDateTime(m.createdAt)}>{timeAgo(m.createdAt)}</TableCell>
                  <TableCell>
                    <Link href={`/products/detail?variant=${m.variantId}`} className="block max-w-[220px] truncate text-[12px] font-medium text-navy-800 hover:text-primary">
                      {product?.name ?? 'Deleted item'}{variant && variant.name !== 'Default' ? ` · ${variant.name}` : ''}
                    </Link>
                    <span className="text-[10px] text-slate-400">{variant?.sku}</span>
                  </TableCell>
                  <TableCell><Badge variant={m.kind === 'in' ? 'accent' : m.kind === 'out' ? 'default' : 'warning'}>{m.kind}</Badge></TableCell>
                  <TableCell className="text-right text-[12px] font-medium text-navy-800">{m.kind === 'out' ? '−' : m.kind === 'in' ? '+' : '±'}{formatNumber(m.quantity)}</TableCell>
                  <TableCell className="text-[12px] text-slate-600">{REASON_LABELS[m.reason] ?? m.reason}</TableCell>
                  <TableCell className="text-[12px] text-slate-600">{locationById(m.locationId)?.name ?? '—'}</TableCell>
                  <TableCell className="text-[11px] text-slate-500">{m.reference || '—'}</TableCell>
                  <TableCell className="text-right text-[12px] text-slate-600">{m.balanceAfter === null ? '—' : formatNumber(m.balanceAfter)}</TableCell>
                  <TableCell className="pr-4 text-[11px] text-slate-500">{state.profiles.find((p) => p.id === m.actorId)?.name ?? 'System'}</TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && <TableRow><TableCell colSpan={9} className="py-12 text-center text-[12px] text-slate-400">No movement matches these filters.</TableCell></TableRow>}
          </TableBody>
        </Table>
        {rows.length > limit && (
          <div className="flex justify-center border-t border-slate-100 p-3">
            <Button variant="outline" size="sm" onClick={() => setLimit(limit + 60)}>Show more ({rows.length - limit} left)</Button>
          </div>
        )}
      </div>

      <MovementDialog open={dialog !== null} onOpenChange={(v) => { if (!v) setDialog(null); }} defaultMode={dialog ?? 'out'} />
    </div>
  );
}
