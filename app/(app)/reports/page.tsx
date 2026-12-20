'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip as ReTooltip, XAxis, YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { downloadCsv, formatCurrency, formatNumber } from '@/lib/utils';

const COLOURS = ['#2563EB', '#14B8A6', '#F59E0B', '#7C3AED', '#0EA5E9', '#DC2626'];

export default function ReportsPage() {
  const { state, stockFor, valueOf, unitCostOf, unitPriceOf, productOf, variantById, categoryById, locationById, reorderPointOf, lowStock } = useSp();

  const weeks = React.useMemo(() => {
    const out: { week: string; in: number; out: number; net: number }[] = [];
    const now = Date.now();
    for (let i = 11; i >= 0; i -= 1) {
      const start = now - (i + 1) * 7 * 86_400_000;
      const end = now - i * 7 * 86_400_000;
      const rows = state.movements.filter((m) => m.createdAt >= start && m.createdAt < end);
      const inQty = rows.filter((m) => m.kind === 'in').reduce((s, m) => s + m.quantity, 0);
      const outQty = rows.filter((m) => m.kind === 'out').reduce((s, m) => s + m.quantity, 0);
      out.push({
        week: new Date(end).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        in: inQty, out: outQty, net: inQty - outQty,
      });
    }
    return out;
  }, [state.movements]);

  const byCategory = React.useMemo(() => {
    const map = new Map<string, number>();
    state.variants.forEach((v) => {
      const product = productOf(v.id);
      const name = categoryById(product?.categoryId ?? null)?.name ?? 'Uncategorised';
      map.set(name, (map.get(name) ?? 0) + valueOf(v.id));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value: Math.round(value) })).sort((a, b) => b.value - a.value);
  }, [state.variants, productOf, categoryById, valueOf]);

  const byLocation = state.locations.map((loc) => ({
    name: loc.name,
    value: Math.round(state.stock.filter((s) => s.locationId === loc.id).reduce((sum, s) => sum + s.quantity * unitCostOf(s.variantId), 0)),
  }));

  const topMovers = React.useMemo(() => {
    const since = Date.now() - 30 * 86_400_000;
    const map = new Map<string, { in: number; out: number }>();
    state.movements.filter((m) => m.createdAt >= since).forEach((m) => {
      const row = map.get(m.variantId) ?? { in: 0, out: 0 };
      if (m.kind === 'in') row.in += m.quantity;
      if (m.kind === 'out') row.out += m.quantity;
      map.set(m.variantId, row);
    });
    return Array.from(map.entries())
      .map(([variantId, row]) => ({
        variantId, product: productOf(variantId), variant: variantById(variantId), ...row,
        value: row.out * unitCostOf(variantId),
      }))
      .sort((a, b) => b.out - a.out)
      .slice(0, 10);
  }, [state.movements, productOf, variantById, unitCostOf]);

  const deadStock = state.variants
    .map((variant) => {
      const lastOut = state.movements.find((m) => m.variantId === variant.id && m.kind === 'out');
      return { variant, product: productOf(variant.id)!, qty: stockFor(variant.id), lastOut: lastOut?.createdAt ?? 0, value: valueOf(variant.id) };
    })
    .filter((r) => r.product && r.qty > 0 && (!r.lastOut || r.lastOut < Date.now() - 45 * 86_400_000))
    .sort((a, b) => b.value - a.value);

  const reorder = lowStock.map((row) => ({
    product: row.product, variant: row.variant, qty: row.qty, point: row.point,
    suggested: Math.max(row.product.reorderQty, row.point - row.qty),
    cost: (row.variant.cost ?? row.product.cost) * Math.max(row.product.reorderQty, row.point - row.qty),
  }));

  const totals = {
    value: state.variants.reduce((s, v) => s + valueOf(v.id), 0),
    retail: state.variants.reduce((s, v) => s + stockFor(v.id) * unitPriceOf(v.id), 0),
    units: state.variants.reduce((s, v) => s + stockFor(v.id), 0),
    reorderValue: reorder.reduce((s, r) => s + r.cost, 0),
  };

  const exportReport = () => {
    downloadCsv('stockpilot-report.csv', [
      ...topMovers.map((r) => ({ Section: 'Top movers', Item: r.product?.name ?? '', SKU: r.variant?.sku ?? '', UnitsIn: r.in, UnitsOut: r.out, Value: Math.round(r.value) })),
      ...deadStock.map((r) => ({ Section: 'Dead stock', Item: r.product.name, SKU: r.variant.sku, UnitsIn: 0, UnitsOut: 0, Value: Math.round(r.value) })),
      ...reorder.map((r) => ({ Section: 'Reorder', Item: r.product.name, SKU: r.variant.sku, UnitsIn: r.qty, UnitsOut: r.suggested, Value: Math.round(r.cost) })),
    ]);
    toast.success('Report exported');
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Movement, value and reorder reports, computed from the ledger and the current balances. Nothing here is a sample."
        actions={<Button variant="outline" onClick={exportReport}><Download className="h-4 w-4" /> Export CSV</Button>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Stock value at cost', value: formatCurrency(totals.value, state.org?.currency) },
          { label: 'Retail value', value: formatCurrency(totals.retail, state.org?.currency) },
          { label: 'Units on hand', value: formatNumber(totals.units) },
          { label: 'Cost to refill lows', value: formatCurrency(totals.reorderValue, state.org?.currency) },
        ].map((card) => (
          <div key={card.label} className="lf-card px-4 py-3">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className="mt-1 text-[19px] font-semibold text-navy-800">{card.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="movement">
        <TabsList>
          <TabsTrigger value="movement">Movement</TabsTrigger>
          <TabsTrigger value="value">Value</TabsTrigger>
          <TabsTrigger value="reorder">Reorder</TabsTrigger>
          <TabsTrigger value="dead">Dead stock</TabsTrigger>
        </TabsList>

        <TabsContent value="movement">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lf-card p-5 lg:col-span-2">
              <h2 className="text-[14px] font-semibold text-navy-800">In, out and net, by week</h2>
              <p className="text-[11px] text-slate-500">Units moved each week for the last twelve weeks</p>
              <div className="mt-4 h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeks} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={44} />
                    <ReTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="in" name="In" fill="#14B8A6" radius={[4, 4, 0, 0]} barSize={12} />
                    <Bar dataKey="out" name="Out" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="lf-card p-5">
              <h2 className="text-[14px] font-semibold text-navy-800">Net change</h2>
              <p className="text-[11px] text-slate-500">In minus out, week by week</p>
              <div className="mt-4 h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeks} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} interval={2} />
                    <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={40} />
                    <ReTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Line type="monotone" dataKey="net" name="Net" stroke="#F59E0B" strokeWidth={2.4} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="lf-card mt-4">
            <div className="px-5 pt-4"><h2 className="text-[14px] font-semibold text-navy-800">Top movers, last 30 days</h2><p className="text-[11px] text-slate-500">Where your units and money actually go</p></div>
            <Table className="mt-2">
              <TableHeader><TableRow><TableHead className="pl-5">Item</TableHead><TableHead className="text-right">In</TableHead><TableHead className="text-right">Out</TableHead><TableHead className="text-right">Cost of goods out</TableHead><TableHead className="pr-5 text-right">On hand now</TableHead></TableRow></TableHeader>
              <TableBody>
                {topMovers.map((row) => (
                  <TableRow key={row.variantId}>
                    <TableCell className="pl-5">
                      <Link href={`/products/detail?variant=${row.variantId}`} className="text-[12px] font-medium text-navy-800 hover:text-primary">
                        {row.product?.name ?? 'Item'}{row.variant && row.variant.name !== 'Default' ? ` · ${row.variant.name}` : ''}
                      </Link>
                      <span className="ml-2 text-[10px] text-slate-400">{row.variant?.sku}</span>
                    </TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(row.in)}</TableCell>
                    <TableCell className="text-right text-[12px] font-medium text-navy-800">{formatNumber(row.out)}</TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatCurrency(row.value, state.org?.currency)}</TableCell>
                    <TableCell className="pr-5 text-right text-[12px] text-slate-600">{formatNumber(stockFor(row.variantId))}</TableCell>
                  </TableRow>
                ))}
                {topMovers.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-[12px] text-slate-400">No movements in the last 30 days.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="value">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="lf-card p-5">
              <h2 className="text-[14px] font-semibold text-navy-800">Value by category</h2>
              <p className="text-[11px] text-slate-500">Cost value of stock on hand</p>
              <div className="mt-2 h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2}>
                      {byCategory.map((entry, index) => <Cell key={entry.name} fill={COLOURS[index % COLOURS.length]} />)}
                    </Pie>
                    <ReTooltip formatter={(v: number) => formatCurrency(v, state.org?.currency)} contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="lf-card p-5">
              <h2 className="text-[14px] font-semibold text-navy-800">Value by location</h2>
              <p className="text-[11px] text-slate-500">Where the money is sitting right now</p>
              <div className="mt-2 h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byLocation} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={50} />
                    <ReTooltip formatter={(v: number) => formatCurrency(v, state.org?.currency)} contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={44}>
                      {byLocation.map((entry, index) => <Cell key={entry.name} fill={COLOURS[index % COLOURS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reorder">
          <div className="lf-card">
            <div className="flex items-center justify-between px-5 pt-4">
              <div><h2 className="text-[14px] font-semibold text-navy-800">Reorder report</h2><p className="text-[11px] text-slate-500">What to buy, how much, and what it costs</p></div>
              <Link href="/alerts" className="text-[11px] font-semibold text-primary">Turn into a PO →</Link>
            </div>
            <Table className="mt-2">
              <TableHeader><TableRow><TableHead className="pl-5">Item</TableHead><TableHead className="text-right">On hand</TableHead><TableHead className="text-right">Reorder at</TableHead><TableHead className="text-right">Suggested</TableHead><TableHead className="pr-5 text-right">Cost</TableHead></TableRow></TableHeader>
              <TableBody>
                {reorder.map((row) => (
                  <TableRow key={row.variant.id}>
                    <TableCell className="pl-5 text-[12px] font-medium text-navy-800">{row.product.name}{row.variant.name !== 'Default' ? ` · ${row.variant.name}` : ''}</TableCell>
                    <TableCell className="text-right"><Badge variant={row.qty === 0 ? 'danger' : 'warning'}>{formatNumber(row.qty)}</Badge></TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(row.point)}</TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(row.suggested)}</TableCell>
                    <TableCell className="pr-5 text-right text-[12px] text-slate-600">{formatCurrency(row.cost, state.org?.currency)}</TableCell>
                  </TableRow>
                ))}
                {reorder.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-[12px] text-slate-400">Nothing to reorder.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="dead">
          <div className="lf-card">
            <div className="px-5 pt-4"><h2 className="text-[14px] font-semibold text-navy-800">Dead stock</h2><p className="text-[11px] text-slate-500">Stock on hand with no sale or issue in the last 45 days</p></div>
            <Table className="mt-2">
              <TableHeader><TableRow><TableHead className="pl-5">Item</TableHead><TableHead className="text-right">On hand</TableHead><TableHead className="text-right">Value</TableHead><TableHead className="pr-5">Last sold</TableHead></TableRow></TableHeader>
              <TableBody>
                {deadStock.map((row) => (
                  <TableRow key={row.variant.id}>
                    <TableCell className="pl-5 text-[12px] font-medium text-navy-800">{row.product.name}{row.variant.name !== 'Default' ? ` · ${row.variant.name}` : ''}</TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatNumber(row.qty)}</TableCell>
                    <TableCell className="text-right text-[12px] text-slate-600">{formatCurrency(row.value, state.org?.currency)}</TableCell>
                    <TableCell className="pr-5 text-[11px] text-slate-500">{row.lastOut ? new Date(row.lastOut).toLocaleDateString('en-GB') : 'never'}</TableCell>
                  </TableRow>
                ))}
                {deadStock.length === 0 && <TableRow><TableCell colSpan={4} className="py-8 text-center text-[12px] text-slate-400">Everything has moved recently.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
