'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bell, TriangleAlert, ClipboardList, ArrowRight } from 'lucide-react';
import { useSp } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatNumber } from '@/lib/utils';

export function NotificationsButton() {
  const { lowStock, state } = useSp();
  const awaiting = state.purchaseOrders.filter((p) => p.status === 'sent' || p.status === 'partial');
  const count = lowStock.length + awaiting.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Alerts (${count})`} className="relative">
          <Bell className="h-[18px] w-[18px]" />
          {count > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
              {count > 9 ? '9+' : count}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5">
          <p className="text-[12px] font-semibold text-navy-800">Alerts</p>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">{count} open</span>
        </div>
        <div className="lf-scroll max-h-[320px] overflow-y-auto">
          {lowStock.slice(0, 5).map((row) => (
            <Link key={row.variant.id} href="/alerts" className="flex items-start gap-2.5 border-b border-slate-50 px-3 py-2.5 hover:bg-slate-50">
              <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-md bg-danger-50 text-danger"><TriangleAlert className="h-3.5 w-3.5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium text-navy-800">{row.product.name}{row.variant.name !== 'Default' ? ` · ${row.variant.name}` : ''}</span>
                <span className="block text-[11px] text-slate-500">{formatNumber(row.qty)} left · reorder at {formatNumber(row.point)}</span>
              </span>
            </Link>
          ))}
          {awaiting.map((po) => (
            <Link key={po.id} href="/purchase-orders" className="flex items-start gap-2.5 border-b border-slate-50 px-3 py-2.5 hover:bg-slate-50">
              <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-md bg-primary-50 text-primary"><ClipboardList className="h-3.5 w-3.5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-medium text-navy-800">{po.number} awaiting delivery</span>
                <span className="block text-[11px] text-slate-500">{po.status === 'sent' ? 'Sent to supplier' : 'Partially received'}{po.expectedAt ? ` · expected ${po.expectedAt}` : ''}</span>
              </span>
            </Link>
          ))}
          {count === 0 && <p className="px-3 py-8 text-center text-[12px] text-slate-400">Nothing needs attention. Stock levels are healthy.</p>}
        </div>
        <Link href="/alerts" className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-[11px] font-semibold text-primary hover:bg-slate-50">
          Open low stock <ArrowRight className="h-3 w-3" />
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
