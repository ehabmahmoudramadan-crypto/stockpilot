'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Package, ArrowLeftRight, TriangleAlert, ClipboardList, Truck, Boxes,
  Warehouse, BarChart3, UsersRound, Settings, Menu, X, LogOut, UserRound, ChevronDown, Sparkles, RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSp, DEMO } from '@/lib/store';
import { cn, initials } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { GlobalSearch } from '@/components/shell/global-search';
import { NotificationsButton } from '@/components/shell/notifications';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/products', label: 'Products', icon: Package, badgeKey: 'products' },
  { href: '/movements', label: 'Stock movements', icon: ArrowLeftRight },
  { href: '/alerts', label: 'Low stock', icon: TriangleAlert, badgeKey: 'alerts' },
  { href: '/purchase-orders', label: 'Purchase orders', icon: ClipboardList },
  { href: '/suppliers', label: 'Suppliers', icon: Truck },
  { href: '/stocktake', label: 'Stocktake', icon: Boxes },
  { href: '/locations', label: 'Locations', icon: Warehouse },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/team', label: 'Team & roles', icon: UsersRound },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state, lowStock } = useSp();

  const badgeFor = (key?: string) => {
    if (key === 'products') return state.products.filter((p) => p.status === 'active').length;
    if (key === 'alerts') return lowStock.length || undefined;
    return undefined;
  };

  return (
    <nav className="lf-scroll flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-2">
      {NAV.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        const badge = badgeFor((item as { badgeKey?: string }).badgeKey);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150',
              active ? 'bg-navy-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-navy-800',
            )}
          >
            <Icon className={cn('h-4 w-4 transition-colors', active ? 'text-white' : 'text-slate-400 group-hover:text-navy-800')} />
            <span className="flex-1">{item.label}</span>
            {badge !== undefined && (
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                  active ? 'bg-white/15 text-white'
                    : (item as { badgeKey?: string }).badgeKey === 'alerts' ? 'bg-danger-50 text-danger' : 'bg-slate-100 text-slate-500',
                )}
              >
                {badge}
              </span>
            )}
            {active && <motion.span layoutId="nav-dot" className="absolute -left-3 h-5 w-1 rounded-r bg-primary" />}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  const { state, lowStock } = useSp();
  const me = state.profiles.find((p) => p.id === state.me?.id);
  return (
    <div className="border-t border-slate-100 p-3">
      <div className="mb-2 rounded-lg bg-gradient-to-br from-navy-800 to-primary p-3 text-white">
        <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-white/70">
          <Sparkles className="h-3 w-3" /> {state.org?.plan ?? 'Growth'} plan
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-white/80">
          {lowStock.length ? `${lowStock.length} items at or below their reorder point` : 'Every item is above its reorder point'}
        </p>
        <div className="mt-2 flex items-center gap-3">
          <Link href="/settings" className="text-[11px] font-semibold text-white underline-offset-2 hover:underline">Manage plan →</Link>
          <Link href="/pricing" className="text-[11px] text-white/70 underline-offset-2 hover:text-white hover:underline">Pricing</Link>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-lg px-1 py-1.5">
        <Avatar className="h-7 w-7">
          <AvatarFallback style={{ backgroundColor: me?.colour ?? '#2563EB' }}>{initials(me?.name ?? 'SP')}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-medium text-navy-800">{me?.name ?? 'You'}</p>
          <p className="truncate text-[10px] capitalize text-slate-500">{me?.role ?? 'member'}</p>
        </div>
      </div>
    </div>
  );
}

function AccountMenu() {
  const { state, signOut, seedDemo } = useSp();
  const router = useRouter();
  const name = state.me?.name ?? 'Account';
  const email = state.me?.email ?? '';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-100">
          <Avatar className="h-7 w-7"><AvatarFallback className="bg-primary">{initials(name)}</AvatarFallback></Avatar>
          <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>{name}</DropdownMenuLabel>
        <p className="truncate px-2 pb-2 text-[11px] text-slate-500">{email}</p>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/settings"><UserRound className="h-3.5 w-3.5" /> Account settings</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/team"><UsersRound className="h-3.5 w-3.5" /> Team &amp; roles</Link></DropdownMenuItem>
        <DropdownMenuItem
          onSelect={async () => {
            const res = await seedDemo();
            if (res.error) toast.error('Could not load demo data', { description: res.error });
            else if (res.inserted === 0) toast.message('Demo data already loaded');
            else toast.success('Demo data loaded', { description: `${res.inserted} movements written to the ledger.` });
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Load demo catalogue
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={async () => { await signOut(); router.push('/login'); }}>
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { state, session, ready } = useSp();
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => setMobileOpen(false), [pathname]);
  React.useEffect(() => {
    if (ready && !session) router.replace('/login');
  }, [ready, session, router]);

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/" aria-label="StockPilot home"><Logo /></Link>
        </div>
        <div className="mb-2 px-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-[10px] font-bold text-navy-800 shadow-sm">
              {(state.org?.name ?? 'SP').slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-navy-800">{state.org?.name ?? 'Loading workspace'}</p>
              <p className="truncate text-[10px] text-slate-500">{state.locations.length} locations · {state.products.length} products</p>
            </div>
          </div>
        </div>
        <NavList />
        <SidebarFooter />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-navy-900/40 lg:hidden" onClick={() => setMobileOpen(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col bg-white shadow-pop lg:hidden">
              <div className="flex h-16 items-center justify-between px-5">
                <Logo />
                <Button variant="ghost" size="icon-sm" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X className="h-4 w-4" /></Button>
              </div>
              <NavList onNavigate={() => setMobileOpen(false)} />
              <SidebarFooter />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden min-w-0 flex-1 sm:block"><GlobalSearch /></div>
          <div className="flex flex-1 items-center justify-end gap-1 sm:flex-none">
            {state.me?.email === DEMO.email ? (
              <span className="mr-1 hidden items-center gap-1.5 rounded-full border border-warning/30 bg-warning-50 px-2.5 py-1 text-[10px] font-medium text-warning-600 md:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Shared demo workspace
              </span>
            ) : (
              <span className="mr-1 hidden items-center gap-1.5 rounded-full border border-accent/30 bg-accent-50 px-2.5 py-1 text-[10px] font-medium text-accent-600 md:flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Live data · Supabase
              </span>
            )}
            <NotificationsButton />
            <AccountMenu />
          </div>
        </header>
        <div className="px-4 pb-2 pt-3 sm:hidden"><GlobalSearch compact /></div>
        <main className="min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
