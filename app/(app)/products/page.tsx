'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Download, Package, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, formatNumber, downloadCsv } from '@/lib/utils';

type SortKey = 'name' | 'stock' | 'value' | 'sku';

export default function ProductsPage() {
  const { state, search, stockFor, valueOf, variantsOf, isLow, reorderPointOf, createProduct, canManage, categoryById, supplierById } = useSp();
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [supplier, setSupplier] = React.useState('all');
  const [filter, setFilter] = React.useState<'all' | 'low' | 'out' | 'archived'>('all');
  const [sort, setSort] = React.useState<SortKey>('name');
  const [open, setOpen] = React.useState(false);

  const rows = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.products
      .filter((p) => (filter === 'archived' ? p.status === 'archived' : p.status === 'active'))
      .filter((p) => category === 'all' || p.categoryId === category)
      .filter((p) => supplier === 'all' || p.supplierId === supplier)
      .map((product) => {
        const variants = variantsOf(product.id);
        const units = variants.reduce((sum, v) => sum + stockFor(v.id), 0);
        const value = variants.reduce((sum, v) => sum + valueOf(v.id), 0);
        const low = variants.some((v) => isLow(v.id));
        const out = variants.every((v) => stockFor(v.id) === 0);
        return { product, variants, units, value, low, out };
      })
      .filter((row) => {
        if (filter === 'low') return row.low;
        if (filter === 'out') return row.out;
        return true;
      })
      .filter((row) => {
        if (!needle) return true;
        return [row.product.name, row.product.sku, row.product.barcode, ...row.variants.map((v) => `${v.sku} ${v.barcode} ${v.name}`)]
          .some((field) => (field ?? '').toLowerCase().includes(needle));
      })
      .sort((a, b) => {
        if (sort === 'stock') return a.units - b.units;
        if (sort === 'value') return b.value - a.value;
        if (sort === 'sku') return a.product.sku.localeCompare(b.product.sku);
        return a.product.name.localeCompare(b.product.name);
      });
  }, [state.products, variantsOf, stockFor, valueOf, isLow, query, category, supplier, filter, sort]);

  const exportCsv = () => {
    downloadCsv('stockpilot-products.csv', rows.map((r) => ({
      Product: r.product.name, SKU: r.product.sku, Barcode: r.product.barcode,
      Category: categoryById(r.product.categoryId)?.name ?? '', Supplier: supplierById(r.product.supplierId)?.name ?? '',
      Variants: r.variants.length, Units: r.units, 'Value at cost': Math.round(r.value), 'Reorder point': r.product.reorderPoint,
    })));
    toast.success('CSV exported', { description: `${rows.length} products written to stockpilot-products.csv` });
  };

  return (
    <div>
      <PageHeader
        title="Products"
        description="Every product, its variants, and what they are worth on hand right now. Search by name, SKU or barcode."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4" /> Export</Button>
            <Button onClick={() => setOpen(true)} disabled={!canManage} title={canManage ? undefined : 'Managers and owners can add products'}><Plus className="h-4 w-4" /> New product</Button>
          </>
        }
      />

      <div className="lf-card">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, SKU or barcode…" className="pl-9" />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-3.5 w-3.5" /></button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {state.categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={supplier} onValueChange={setSupplier}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Supplier" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All suppliers</SelectItem>
                {state.suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="w-[140px]"><SlidersHorizontal className="h-3.5 w-3.5" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name A–Z</SelectItem>
                <SelectItem value="sku">SKU</SelectItem>
                <SelectItem value="stock">Lowest stock</SelectItem>
                <SelectItem value="value">Highest value</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2">
          {([['all', 'All'], ['low', 'Low stock'], ['out', 'Out of stock'], ['archived', 'Archived']] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${filter === id ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-400">{rows.length} products · {rows.reduce((s, r) => s + r.variants.length, 0)} variants</span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead className="text-right">Variants</TableHead>
              <TableHead className="text-right">On hand</TableHead>
              <TableHead className="text-right">Value at cost</TableHead>
              <TableHead className="pr-4 text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <motion.tr
                key={row.product.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(index * 0.015, 0.2) }}
                className="transition-colors hover:bg-slate-50/80"
              >
                <TableCell className="pl-4">
                  <Link href={`/products/detail?product=${row.product.id}`} className="group block">
                    <span className="block truncate text-[13px] font-medium text-navy-800 group-hover:text-primary">{row.product.name}</span>
                    <span className="block text-[10px] text-slate-400">{row.product.sku}{row.product.barcode ? ` · ${row.product.barcode}` : ''}</span>
                  </Link>
                </TableCell>
                <TableCell className="text-[12px] text-slate-600">{categoryById(row.product.categoryId)?.name ?? '—'}</TableCell>
                <TableCell className="text-[12px] text-slate-600">{supplierById(row.product.supplierId)?.name ?? '—'}</TableCell>
                <TableCell className="text-right text-[12px] text-slate-600">{row.variants.length}</TableCell>
                <TableCell className="text-right text-[12px] font-medium text-navy-800">{formatNumber(row.units)}</TableCell>
                <TableCell className="text-right text-[12px] text-slate-600">{formatCurrency(row.value, state.org?.currency)}</TableCell>
                <TableCell className="pr-4 text-right">
                  {row.out ? <Badge variant="danger">Out of stock</Badge>
                    : row.low ? <Badge variant="warning">Low</Badge>
                    : row.product.status === 'archived' ? <Badge variant="muted">Archived</Badge>
                    : <Badge variant="success">In stock</Badge>}
                </TableCell>
              </motion.tr>
            ))}
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={7} className="py-12 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-[13px] text-slate-500">No product matches these filters.</p>
              </TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <NewProductDialog open={open} onOpenChange={setOpen} onCreate={createProduct} />
    </div>
  );
}

function NewProductDialog({
  open, onOpenChange, onCreate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreate: ReturnType<typeof useSp>['createProduct'];
}) {
  const { state, supplierById } = useSp();
  const [form, setForm] = React.useState({
    name: '', sku: '', barcode: '', categoryId: '', supplierId: '', unit: 'pcs',
    cost: '0', price: '0', reorderPoint: '5', reorderQty: '10', description: '',
  });
  const [variants, setVariants] = React.useState<{ name: string; sku: string; barcode: string }[]>([]);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setForm({ name: '', sku: '', barcode: '', categoryId: state.categories[0]?.id ?? '', supplierId: state.suppliers[0]?.id ?? '', unit: 'pcs', cost: '0', price: '0', reorderPoint: '5', reorderQty: '10', description: '' });
      setVariants([]);
    }
  }, [open, state.categories, state.suppliers]);

  const submit = async () => {
    if (!form.name.trim()) { toast.error('Give the product a name'); return; }
    if (!form.sku.trim()) { toast.error('A SKU is required'); return; }
    setBusy(true);
    const res = await onCreate({
      name: form.name.trim(), sku: form.sku.trim().toUpperCase(), barcode: form.barcode.trim(),
      categoryId: form.categoryId || null, supplierId: form.supplierId || null, unit: form.unit,
      cost: Number(form.cost) || 0, price: Number(form.price) || 0,
      reorderPoint: Number(form.reorderPoint) || 0, reorderQty: Number(form.reorderQty) || 0,
      description: form.description,
      variants: variants.filter((v) => v.name.trim()).map((v) => ({ name: v.name.trim(), sku: (v.sku || `${form.sku.trim()}-${v.name.trim().slice(0, 2).toUpperCase()}`).toUpperCase(), barcode: v.barcode })),
    });
    setBusy(false);
    if (res.error) { toast.error('Product not saved', { description: res.error }); return; }
    toast.success('Product created', { description: `${form.name} is in the catalogue and ready for stock.` });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[620px]">
        <DialogHeader>
          <DialogTitle>New product</DialogTitle>
          <DialogDescription>A product can have several variants (sizes, weights). Stock is tracked per variant, per location.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Label>Name</Label><Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ethiopia Yirgacheffe 1kg" /></div>
          <div><Label>SKU</Label><Input className="mt-1" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="COF-YIR-1K" /></div>
          <div><Label>Barcode</Label><Input className="mt-1" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="6221031100017" /></div>
          <div>
            <Label>Category</Label>
            <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Pick one" /></SelectTrigger>
              <SelectContent>{state.categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Supplier</Label>
            <Select value={form.supplierId} onValueChange={(v) => setForm({ ...form, supplierId: v })}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Pick one" /></SelectTrigger>
              <SelectContent>{state.suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {supplierById(s.id)?.leadTimeDays}d</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Unit cost</Label><Input type="number" className="mt-1" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
          <div><Label>Selling price</Label><Input type="number" className="mt-1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div><Label>Reorder point</Label><Input type="number" className="mt-1" value={form.reorderPoint} onChange={(e) => setForm({ ...form, reorderPoint: e.target.value })} /></div>
          <div><Label>Reorder quantity</Label><Input type="number" className="mt-1" value={form.reorderQty} onChange={(e) => setForm({ ...form, reorderQty: e.target.value })} /></div>
          <div className="col-span-2"><Label>Description</Label><Textarea className="mt-1" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
        </div>

        <div className="rounded-lg border border-slate-200 p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-semibold text-navy-800">Variants</p>
              <p className="text-[11px] text-slate-500">Leave empty for a single-variant product.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setVariants([...variants, { name: '', sku: '', barcode: '' }])}><Plus className="h-3.5 w-3.5" /> Add variant</Button>
          </div>
          {variants.map((v, i) => (
            <div key={i} className="mt-2 grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
              <Input placeholder="Small" value={v.name} onChange={(e) => setVariants(variants.map((x, xi) => (xi === i ? { ...x, name: e.target.value } : x)))} />
              <Input placeholder="SKU suffix (auto)" value={v.sku} onChange={(e) => setVariants(variants.map((x, xi) => (xi === i ? { ...x, sku: e.target.value } : x)))} />
              <Input placeholder="Barcode" value={v.barcode} onChange={(e) => setVariants(variants.map((x, xi) => (xi === i ? { ...x, barcode: e.target.value } : x)))} />
              <Button variant="ghost" size="icon-sm" onClick={() => setVariants(variants.filter((_, xi) => xi !== i))}><X className="h-3.5 w-3.5" /></Button>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Create product'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
