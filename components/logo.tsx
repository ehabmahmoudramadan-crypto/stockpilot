import { cn } from '@/lib/utils';

export function Logo({ className, tone = 'light', compact = false }: { className?: string; tone?: 'light' | 'dark'; compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8.5 12 4l9 4.5-9 4.5-9-4.5Z" />
          <path d="M3 12.5 12 17l9-4.5" />
          <path d="M3 16.5 12 21l9-4.5" />
        </svg>
      </div>
      {!compact && (
        <span className={cn('text-[15px] font-semibold tracking-tight', tone === 'dark' ? 'text-white' : 'text-navy-800')}>
          Stock<span className="text-primary">Pilot</span>
        </span>
      )}
    </div>
  );
}
