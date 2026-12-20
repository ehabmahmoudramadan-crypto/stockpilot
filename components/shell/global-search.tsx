'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CornerDownLeft, Package, ScanLine } from 'lucide-react';
import { useSp } from '@/lib/store';
import { cn, formatNumber, splitHighlight } from '@/lib/utils';

export function GlobalSearch({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [cursor, setCursor] = React.useState(0);
  const { search, productOf } = useSp();
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const results = React.useMemo(() => (open ? search(query) : []), [open, query, search]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  React.useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 20);
    else { setQuery(''); setCursor(0); }
  }, [open]);

  const go = (variantId: string) => {
    setOpen(false);
    router.push(`/products/detail?variant=${variantId}`);
  };

  const trigger = compact ? (
    <button
      onClick={() => setOpen(true)}
      className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-400"
    >
      <Search className="h-4 w-4" /> Search SKU, barcode or product
    </button>
  ) : (
    <button
      onClick={() => setOpen(true)}
      className="group flex h-9 w-full max-w-[420px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-[13px] text-slate-400 transition-colors hover:border-slate-300 hover:bg-white"
    >
      <Search className="h-4 w-4" />
      <span className="flex-1 text-left">Search products, SKU or barcode…</span>
      <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:block">⌘K</kbd>
    </button>
  );

  return (
    <>
      {trigger}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-start justify-center bg-navy-900/40 px-4 pt-[12vh] backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-[620px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-pop"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
                <ScanLine className="h-4 w-4 text-primary" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
                    if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
                    if (e.key === 'Enter' && results[cursor]) go(results[cursor].variant.id);
                  }}
                  placeholder="Type a product name, SKU or scan a barcode…"
                  className="flex-1 bg-transparent text-[14px] text-navy-800 outline-none placeholder:text-slate-400"
                />
                <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-400">esc</kbd>
              </div>
              <div className="lf-scroll max-h-[52vh] overflow-y-auto p-2">
                {results.length === 0 && (
                  <p className="px-3 py-8 text-center text-[13px] text-slate-400">
                    {query ? 'No product or variant matches that search.' : 'Start typing to search the catalogue.'}
                  </p>
                )}
                {results.map((r, index) => (
                  <button
                    key={r.variant.id}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => go(r.variant.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors',
                      index === cursor ? 'bg-slate-100' : 'hover:bg-slate-50',
                    )}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-50 text-primary"><Package className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-navy-800">
                        {splitHighlight(r.product.name, query).map((part, i) => (
                          <span key={i} className={part.match ? 'rounded bg-warning-100 px-0.5' : undefined}>{part.text}</span>
                        ))}
                        {r.variant.name !== 'Default' && <span className="text-slate-400"> · {r.variant.name}</span>}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {splitHighlight(r.variant.sku, query).map((part, i) => (
                          <span key={i} className={part.match ? 'rounded bg-warning-100 px-0.5' : undefined}>{part.text}</span>
                        ))}
                        {r.variant.barcode ? ` · ${r.variant.barcode}` : ''}
                      </span>
                    </span>
                    <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', r.qty > 0 ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger')}>
                      {formatNumber(r.qty)} on hand
                    </span>
                    {index === cursor && <CornerDownLeft className="h-3.5 w-3.5 text-slate-400" />}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[10px] text-slate-400">
                <span>{productOf(results[0]?.variant.id ?? '')?.name ? `${results.length} matches` : 'Search by name, SKU or barcode'}</span>
                <span>↑ ↓ to move · ↵ to open</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
