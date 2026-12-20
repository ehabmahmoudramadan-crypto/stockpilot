'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Building2, Database, Sparkles, Palette } from 'lucide-react';
import { useSp } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

export default function SettingsPage() {
  const { state, updateSettings, seedDemo, canManage, reload } = useSp();
  const [form, setForm] = React.useState({
    name: '', industry: '', currency: 'EGP', timezone: 'Africa/Cairo', plan: 'Growth', lowStockBuffer: '0',
  });
  const [busy, setBusy] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);

  React.useEffect(() => {
    if (state.org) {
      setForm({
        name: state.org.name, industry: state.org.industry, currency: state.org.currency,
        timezone: state.org.timezone, plan: state.org.plan, lowStockBuffer: String(state.org.lowStockBuffer),
      });
    }
  }, [state.org]);

  const save = async () => {
    setBusy(true);
    const res = await updateSettings({
      name: form.name, industry: form.industry, currency: form.currency, timezone: form.timezone,
      plan: form.plan, lowStockBuffer: Number(form.lowStockBuffer) || 0,
    });
    setBusy(false);
    if (res.error) { toast.error('Settings not saved', { description: res.error }); return; }
    toast.success('Settings saved');
  };

  const loadDemo = async () => {
    setSeeding(true);
    const res = await seedDemo();
    setSeeding(false);
    if (res.error) { toast.error('Demo data not loaded', { description: res.error }); return; }
    toast.success(res.inserted ? 'Demo catalogue loaded' : 'Demo data is already in this workspace', { description: res.inserted ? `${res.inserted} movements written.` : undefined });
  };

  return (
    <div>
      <PageHeader title="Settings" description="Workspace details, the currency you report in, and how alerts behave." />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lf-card p-5 lg:col-span-2">
          <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-slate-400" /><h2 className="text-[14px] font-semibold text-navy-800">Workspace</h2></div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="col-span-2"><Label>Business name</Label><Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={!canManage} /></div>
            <div><Label>Industry</Label><Input className="mt-1" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} disabled={!canManage} /></div>
            <div>
              <Label>Currency</Label>
              <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} disabled={!canManage}>
                {['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <Label>Timezone</Label>
              <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} disabled={!canManage}>
                {['Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'Europe/London', 'UTC'].map((tz) => <option key={tz} value={tz}>{tz}</option>)}
              </select>
            </div>
            <div>
              <Label>Plan</Label>
              <select className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} disabled={!canManage}>
                {['Starter', 'Growth', 'Scale'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <Label>Low stock buffer</Label>
              <Input type="number" className="mt-1" value={form.lowStockBuffer} onChange={(e) => setForm({ ...form, lowStockBuffer: e.target.value })} disabled={!canManage} />
              <p className="mt-1 text-[11px] text-slate-500">An item is flagged when its balance is at or below the reorder point plus this buffer. 0 means exactly at the reorder point.</p>
            </div>
          </div>
          <div className="mt-4 flex justify-end"><Button onClick={save} disabled={busy || !canManage}>{busy ? 'Saving…' : 'Save settings'}</Button></div>
        </div>

        <div className="space-y-4">
          <div className="lf-card p-5">
            <div className="flex items-center gap-2"><Database className="h-4 w-4 text-slate-400" /><h2 className="text-[14px] font-semibold text-navy-800">Data</h2></div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              {state.products.length} products, {state.variants.length} variants, {state.movements.length} movements, {state.locations.length} locations.
            </p>
            <Separator className="my-3" />
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" onClick={loadDemo} disabled={seeding}>{seeding ? 'Loading…' : 'Load demo catalogue'}</Button>
              <Button variant="ghost" size="sm" onClick={async () => { await reload(); toast.success('Reloaded from the database'); }}>Reload from database</Button>
            </div>
          </div>

          <div className="lf-card p-5">
            <div className="flex items-center gap-2"><Palette className="h-4 w-4 text-slate-400" /><h2 className="text-[14px] font-semibold text-navy-800">Your account</h2></div>
            <dl className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex justify-between"><dt className="text-slate-500">Name</dt><dd className="text-navy-800">{state.me?.name}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd className="truncate text-navy-800">{state.me?.email}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Role</dt><dd className="capitalize text-navy-800">{state.me?.role}</dd></div>
            </dl>
          </div>

          <div className="lf-card bg-gradient-to-br from-navy-800 to-primary p-5 text-white">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-white/70"><Sparkles className="h-3 w-3" /> Pilot programme</div>
            <p className="mt-1 text-[12px] leading-relaxed text-white/85">Running a real inventory on StockPilot? The pilot includes a guided setup of your catalogue and your first two weeks free.</p>
            <Button variant="secondary" size="sm" className="mt-3" asChild><a href="/pilot/">Read the pilot offer</a></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
