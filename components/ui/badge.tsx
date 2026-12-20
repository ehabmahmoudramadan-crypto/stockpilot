import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary-50 text-primary-700',
        navy: 'border-transparent bg-navy-50 text-navy-800',
        accent: 'border-transparent bg-accent-50 text-accent-600',
        warning: 'border-transparent bg-warning-50 text-warning-600',
        success: 'border-transparent bg-success-50 text-success-600',
        danger: 'border-transparent bg-danger-50 text-danger',
        outline: 'border-slate-200 bg-white text-slate-600',
        muted: 'border-transparent bg-slate-100 text-slate-600',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
