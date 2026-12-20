'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as ReTooltip, XAxis, YAxis,
} from 'recharts';
import { ArrowRight, Boxes, CircleDollarSign, Package, Plus, TriangleAlert, ClipboardList, Sparkles } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { MovementDialog } from '@/components/movement-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { REASON_LABELS } from '@/lib/types';
import { cn, formatCurrency, formatNumber, timeAgo } from '@/lib/utils';

export default function DashboardPage() {
  const { state, ready, lowStock, stockFor, valueOf, unitCostOf, productOf, variantById, locationById, seedDemo } = useSp();
  const [movementOpen, setMovementOpen] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);

  const totals = React.useMemo(() => {
    const value = state.variants.reduce((sum, v) => sum + valueOf(v.id), 0);
    const units = state.variants.reduce((sum, v) => sum + stockFor(v.id), 0);
    const retail = state.variants.reduce((sum, v) => sum + stockFor(v.id) * (v.price ?? productOf(v.id)?.price ?? 0), 0);
    const openPOs = state.purchaseOrders.filter((p) => p.status === 'sent' || p.status === 'partial' || p.status === 'draft');
    return { value, units, retail, openPOs, openPOValue: openPOs.reduce((s, p) => s + p.total, 0) };
  }, [state.variants, state.purchaseOrders, valueOf, stockFor, productOf]);

  const flow = React.useMemo(() => {
    const days: { day: string; in: number; out: number }[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 86_400_000);
      days.push({ day: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), in: 0, out: 0 });
    }
    const start = new Date(now.getTime() - 29 * 86_400_000).setHours(0, 0, 0, 0);
    state.movements.forEach((m) => {
      if (m.createdAt < start) return;
      const index = Math.floor((m.createdAt - start) / 86_400_000);
      if (index < 0 || index > 29) return;
      if (m.kind === 'in') days[index].in += m.quantity;
      else if (m.kind === 'out') days[index].out += m.quantity;
    });
    return days;
  }, [state.movements]);

  const byLocation = React.useMemo(() => state.locations.map((loc) => {
    const value = state.stock.filter((s) => s.locationId === loc.id).reduce((sum, s) => sum + s.quantity * unitCostOf(s.variantId), 0);
    const units = state.stock.filter((s) => s.locationId === loc.id).reduce((sum, s) => sum + s.quantity, 0);
    return { name: loc.name, value: Math.round(value), units };
  }), [state.locations, state.stock, unitCostOf]);

  const recent = state.movements.slice(0, 8);
  const empty = ready && state.products.length === 0;

  const loadDemo = async () => {
    setSeeding(true);
    const res = await seedDemo();
    setSeeding(false);
    if (res.error) return;
  };

  return (
    <div>
      <PageHeader
        title={`Good evening, ${(state.me?.name ?? 'there').split(' ')[0]}`}
        description={
          state.org
            ? `${state.org.name} · ${state.products.length} products across ${state.locations.length} locations. Every number below is read live from the database.`
            : 'Loading your workspace…'
        }
        actions={
          <>
            <Button variant="outline" asChild><Link href="/products"><Package className="h-4 w-4" /> Catalogue</Link></Button>
            <Button onClick={() => setMovementOpen(true)}><Plus className="h-4 w-4" /> Record movement</Button>
          </>
        }
      />

      {empty ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="lf-card p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary"><Sparkles className="h-6 w-6" /></span>
          <h2 className="mt-4 text-[18px] font-semibold text-navy-800">Your workspace is empty</h2>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">
            Load the Northwind Coffee demo catalogue to see StockPilot with real products, three locations, six weeks of movements and three purchase orders. You can clear it later by signing up a fresh workspace.
          </p>
          <Button className="mt-4" onClick={loadDemo} disabled={seeding}>{seeding ? 'Loading demo…' : 'Load demo catalogue'}</Button>
        </motion.div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard index={0} label="Stock value at cost" value={ready ? formatCurrency(totals.value, state.org?.currency) : '—'} hint={`${formatCurrency(totals.retail, state.org?.currency)} at retail`} icon={<CircleDollarSign className="h-4 w-4" />} accent="primary" loading={!ready} />
            <StatCard index={1} label="Units on hand" value={ready ? formatNumber(totals.units) : '—'} hint={`${state.variants.length} variants tracked`} icon={<Boxes className="h-4 w-4" />} accent="navy" loading={!ready} />
            <StatCard index={2} label="Low stock" value={ready ? formatNumber(lowStock.length) : '—'} hint={lowStock.length ? 'At or below reorder point' : 'All items healthy'} icon={<TriangleAlert className="h-4 w-4" />} accent="warning" loading={!ready} />
            <StatCard index={3} label="Open purchase orders" value={ready ? formatNumber(totals.openPOs.length) : '—'} hint={`${formatCurrency(totals.openPOValue, state.org?.currency)} on order`} icon={<ClipboardList className="h-4 w-4" />} accent="accent" loading={!ready} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="lf-card p-5 lg:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-[14px] font-semibold text-navy-800">Stock in and out</h2>
                  <p className="text-[11px] text-slate-500">Units moved per day over the last 30 days</p>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-accent" /> In</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Out</span>
                </div>
              </div>
              <div className="mt-4 h-[220px]">
                {ready ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={flow} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                      <defs>
                        <linearGradient id="inFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#14B8A6" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#14B8A6" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="outFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2563EB" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#2563EB" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} interval={4} />
                      <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={44} />
                      <ReTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                      <Area type="monotone" dataKey="in" stroke="#0D9488" strokeWidth={2} fill="url(#inFill)" name="In" />
                      <Area type="monotone" dataKey="out" stroke="#2563EB" strokeWidth={2} fill="url(#outFill)" name="Out" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <Skeleton className="h-full w-full" />}
              </div>
            </div>

            <div className="lf-card p-5">
              <h2 className="text-[14px] font-semibold text-navy-800">Value by location</h2>
              <p className="text-[11px] text-slate-500">Cost value of stock sitting in each place</p>
              <div className="mt-3 h-[150px]">
                {ready ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byLocation} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} axisLine={false} />
                      <ReTooltip formatter={(v: number) => formatCurrency(v, state.org?.currency)} contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={16}>
                        {byLocation.map((entry, index) => <Cell key={entry.name} fill={['#2563EB', '#14B8A6', '#F59E0B', '#7C3AED'][index % 4]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : <Skeleton className="h-full w-full" />}
              </div>
              <div className="mt-2 space-y-1.5">
                {byLocation.map((row) => (
                  <div key={row.name} className="flex items-center justify-between text-[11px]">
                    <span className="truncate text-slate-500">{row.name}</span>
                    <span className="font-medium text-navy-800">{formatNumber(row.units)} units</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <div className="lf-card lg:col-span-3">
              <div className="flex items-center justify-between px-5 pt-4">
                <div>
                  <h2 className="text-[14px] font-semibold text-navy-800">Needs reordering</h2>
                  <p className="text-[11px] text-slate-500">Variants at or below their reorder point</p>
                </div>
                <Link href="/alerts" className="flex items-center gap-1 text-[11px] font-semibold text-primary">All alerts <ArrowRight className="h-3 w-3" /></Link>
              </div>
              <Table className="mt-2">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Item</TableHead>
                    <TableHead>On hand</TableHead>
                    <TableHead>Reorder at</TableHead>
                    <TableHead className="pr-5 text-right">Suggested</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStock.slice(0, 5).map((row) => (
                    <TableRow key={row.variant.id}>
                      <TableCell className="pl-5">
                        <Link href={`/products/detail?variant=${row.variant.id}`} className="block max-w-[220px] truncate text-[12px] font-medium text-navy-800 hover:text-primary">
                          {row.product.name}{row.variant.name !== 'Default' ? ` · ${row.variant.name}` : ''}
                        </Link>
                        <span className="text-[10px] text-slate-400">{row.variant.sku}</span>
                      </TableCell>
                      <TableCell><Badge variant={row.qty === 0 ? 'danger' : 'warning'}>{formatNumber(row.qty)}</Badge></TableCell>
                      <TableCell className="text-[12px] text-slate-500">{formatNumber(row.point)}</TableCell>
                      <TableCell className="pr-5 text-right text-[12px] font-medium text-navy-800">{formatNumber(Math.max(row.product.reorderQty, row.point - row.qty))}</TableCell>
                    </TableRow>
                  ))}
                  {lowStock.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="py-8 text-center text-[12px] text-slate-400">Nothing is below its reorder point.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="lf-card lg:col-span-2">
              <div className="flex items-center justify-between px-5 pt-4">
                <div>
                  <h2 className="text-[14px] font-semibold text-navy-800">Latest movements</h2>
                  <p className="text-[11px] text-slate-500">The ledger, newest first</p>
                </div>
                <Link href="/movements" className="flex items-center gap-1 text-[11px] font-semibold text-primary">Ledger <ArrowRight className="h-3 w-3" /></Link>
              </div>
              <div className="mt-2 divide-y divide-slate-100">
                {recent.map((m) => {
                  const variant = variantById(m.variantId);
                  const product = productOf(m.variantId);
                  return (
                    <div key={m.id} className="flex items-center gap-2.5 px-5 py-2.5">
                      <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold',
                        m.kind === 'in' ? 'bg-accent-50 text-accent-600' : m.kind === 'out' ? 'bg-primary-50 text-primary' : 'bg-warning-50 text-warning-600')}>
                        {m.kind === 'in' ? '+' : m.kind === 'out' ? '−' : '±'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-navy-800">
                          {formatNumber(m.quantity)} × {product?.name ?? 'Item'}{variant && variant.name !== 'Default' ? ` · ${variant.name}` : ''}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {REASON_LABELS[m.reason] ?? m.reason} · {locationById(m.locationId)?.name ?? '—'} · {timeAgo(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {recent.length === 0 && <p className="px-5 py-8 text-center text-[12px] text-slate-400">No movements yet.</p>}
              </div>
            </div>
          </div>
        </>
      )}

      <MovementDialog open={movementOpen} onOpenChange={setMovementOpen} defaultMode="out" />
    </div>
  );
}
