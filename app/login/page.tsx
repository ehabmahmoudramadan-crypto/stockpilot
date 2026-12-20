'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowRight, Boxes, CheckCircle2, Loader2, Lock, Mail, Sparkles, User } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useSp, DEMO } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export default function LoginPage() {
  const { signIn, signUp, session, ready } = useSp();
  const router = useRouter();
  const [mode, setMode] = React.useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [company, setCompany] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [demoBusy, setDemoBusy] = React.useState(false);

  React.useEffect(() => {
    if (ready && session) router.replace('/');
  }, [ready, session, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === 'signin') {
      const res = await signIn(email.trim(), password);
      setBusy(false);
      if (res.error) { toast.error('Sign in failed', { description: res.error }); return; }
      router.replace('/');
      return;
    }
    const res = await signUp({ name: name.trim() || email.split('@')[0], email: email.trim(), password, company: company.trim() || 'My store' });
    setBusy(false);
    if (res.error) { toast.error('Could not create the account', { description: res.error }); return; }
    if (res.needsConfirm) { toast.success('Check your email', { description: 'Confirm the address, then sign in.' }); setMode('signin'); return; }
    router.replace('/');
  };

  const demo = async () => {
    setDemoBusy(true);
    const res = await signIn(DEMO.email, DEMO.password);
    setDemoBusy(false);
    if (res.error) { toast.error('Demo sign in failed', { description: res.error }); return; }
    router.replace('/');
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-[400px]">
          <Link href="/"><Logo /></Link>
          <h1 className="mt-8 text-[26px] font-semibold leading-tight tracking-tight text-navy-800">
            {mode === 'signin' ? 'Sign in to your stock' : 'Start your workspace'}
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-500">
            {mode === 'signin' ? 'Pick up where the shelf left off.' : 'A workspace, a default location and an owner account, ready in seconds.'}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-3">
            {mode === 'signup' && (
              <>
                <div><Label>Your name</Label><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Omar Fathy" autoComplete="name" /></div>
                <div><Label>Business name</Label><Input className="mt-1" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Northwind Coffee" /></div>
              </>
            )}
            <div>
              <Label>Email</Label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.com" autoComplete="email" />
              </div>
            </div>
            <div>
              <Label>Password</Label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {mode === 'signin' ? 'Sign in' : 'Create workspace'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[10px] uppercase tracking-wide text-slate-400">or</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <Button variant="outline" className="w-full" onClick={demo} disabled={demoBusy}>
            {demoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Explore the live demo workspace
          </Button>
          <p className="mt-2 text-center text-[11px] text-slate-400">demo@stockpilot.app · a shared Northwind Coffee workspace with real data</p>

          <p className="mt-6 text-center text-[12px] text-slate-500">
            {mode === 'signin' ? (
              <>New here? <button className="font-semibold text-primary" onClick={() => setMode('signup')}>Create a workspace</button></>
            ) : (
              <>Already have one? <button className="font-semibold text-primary" onClick={() => setMode('signin')}>Sign in</button></>
            )}
          </p>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            <Link href="/pricing/" className="hover:text-primary">Pricing</Link> · <Link href="/pilot/" className="hover:text-primary">Pilot programme</Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-navy-800 lg:block">
        <div className="absolute inset-0 lf-grid-bg opacity-[0.12]" />
        <div className="relative flex h-full flex-col justify-center px-14 text-white">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white/80">
              <Boxes className="h-3 w-3" /> Inventory, without the spreadsheet
            </span>
            <h2 className="mt-5 max-w-[420px] text-[30px] font-semibold leading-[1.15] tracking-tight">
              Every unit accounted for, every reorder already suggested.
            </h2>
            <p className="mt-3 max-w-[380px] text-[13px] leading-relaxed text-white/70">
              StockPilot keeps products and variants, stock per location, movements with a reason, low stock alerts, suppliers and purchase orders in one place.
            </p>
            <div className="mt-7 grid max-w-[420px] grid-cols-2 gap-3">
              {[
                ['3 locations', 'counted separately'],
                ['28 products', 'with variants'],
                ['6 weeks', 'of movement history'],
                ['3 orders', 'in the supplier pipeline'],
              ].map(([big, small]) => (
                <div key={big} className="rounded-xl border border-white/10 bg-white/[0.06] p-3">
                  <p className="text-[15px] font-semibold">{big}</p>
                  <p className="text-[11px] text-white/60">{small}</p>
                </div>
              ))}
            </div>
            <ul className="mt-7 space-y-2 text-[12px] text-white/75">
              {['A ledger that never edits history', 'Reorder suggestions by supplier', 'Stocktakes that post their own corrections'].map((line) => (
                <li key={line} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-accent" /> {line}</li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
