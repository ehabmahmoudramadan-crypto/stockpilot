'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

export function StatCard({
  label,
  value,
  delta,
  hint,
  icon,
  accent = 'primary',
  index = 0,
  loading,
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: 'primary' | 'accent' | 'warning' | 'navy';
  index?: number;
  loading?: boolean;
}) {
  const tones: Record<string, string> = {
    primary: 'bg-primary-50 text-primary',
    accent: 'bg-accent-50 text-accent-600',
    warning: 'bg-warning-50 text-warning-600',
    navy: 'bg-navy-50 text-navy-800',
  };

  if (loading) {
    return (
      <div className="lf-card p-5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-7 w-28" />
        <Skeleton className="mt-3 h-3 w-20" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
      className="lf-card lf-hover group p-5"
    >
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {icon && (
          <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105', tones[accent])}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight text-navy-800">{value}</p>
      <div className="mt-2.5 flex items-center gap-2">
        {delta !== undefined && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold',
              delta >= 0 ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger',
            )}
          >
            {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta)}%
          </span>
        )}
        {hint && <span className="truncate text-[11px] text-slate-400">{hint}</span>}
      </div>
    </motion.div>
  );
}
