'use client';

import * as React from 'react';
import { Toaster } from 'sonner';
import { SpProvider } from '@/lib/store';
import { TooltipProvider } from '@/components/ui/tooltip';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SpProvider>
      <TooltipProvider delayDuration={200}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: 'rounded-xl border border-slate-200 bg-white text-navy-800 shadow-pop',
              title: 'text-sm font-semibold',
              description: 'text-xs text-slate-500',
            },
          }}
        />
      </TooltipProvider>
    </SpProvider>
  );
}
