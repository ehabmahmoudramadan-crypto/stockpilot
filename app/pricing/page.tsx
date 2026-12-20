import Link from 'next/link';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { Logo } from '@/components/logo';

const PLANS = [
  {
    name: 'Starter', price: '349', tagline: 'One shop, one shelf', highlight: false,
    features: ['1 location', 'Up to 250 products', 'Stock in, out and adjustments', 'Low stock alerts', 'CSV export', '2 team seats'],
    missing: ['Purchase orders', 'Stocktakes', 'Supplier lead times'],
  },
  {
    name: 'Growth', price: '799', tagline: 'The one most small businesses pick', highlight: true,
    features: ['3 locations', 'Unlimited products and variants', 'Purchase orders and receiving', 'Stocktakes with corrections', 'Supplier lead times and reorder suggestions', 'Barcode and SKU search', 'Reports on movement and value', '8 team seats with roles'],
    missing: [],
  },
  {
    name: 'Scale', price: '1,499', tagline: 'Multi-branch and wholesale', highlight: false,
    features: ['Unlimited locations', 'Everything in Growth', 'Transfers between branches', 'Audit log and role history', 'Priority support on WhatsApp', 'Onboarding of your catalogue included'],
    missing: [],
  },
];

const FAQ = [
  ['Do I need a barcode scanner?', 'No. Any phone or keyboard that types into a field works: the search box accepts a SKU or a barcode, and scanning just types the number and presses enter.'],
  ['Can two people use it at once?', 'Yes. Every change is written to the database immediately, and the ledger records who did it, so two people counting the same shelf will see each other.'],
  ['What happens to my data if I leave?', 'You can export products, stock and the full movement ledger to CSV at any time. Nothing is locked in.'],
  ['Is it per location or per user?', 'Per location. Seats are generous because the person counting stock is rarely the person paying.'],
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/"><Logo /></Link>
          <div className="flex items-center gap-3">
            <Link href="/pilot/" className="hidden text-[12px] font-medium text-slate-600 hover:text-primary sm:block">Pilot programme</Link>
            <Link href="/login/" className="rounded-lg bg-navy-800 px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-navy-900">Sign in</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-6 pt-14 text-center">
        <span className="inline-flex rounded-full bg-primary-50 px-3 py-1 text-[11px] font-medium text-primary">Simple pricing, in EGP</span>
        <h1 className="mx-auto mt-4 max-w-2xl text-[34px] font-semibold leading-tight tracking-tight text-navy-800">
          Pay for the shelves you actually run
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-slate-500">
          Every plan includes the full ledger, the audit trail and CSV export. No setup fee, cancel any month.
        </p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-8 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <div key={plan.name} className={`relative rounded-2xl border p-6 ${plan.highlight ? 'border-primary bg-white shadow-pop' : 'border-slate-200 bg-white'}`}>
            {plan.highlight && <span className="absolute -top-2.5 left-6 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Most popular</span>}
            <p className="text-[13px] font-semibold text-navy-800">{plan.name}</p>
            <p className="text-[11px] text-slate-500">{plan.tagline}</p>
            <p className="mt-4 flex items-baseline gap-1">
              <span className="text-[30px] font-semibold tracking-tight text-navy-800">{plan.price}</span>
              <span className="text-[12px] text-slate-500">EGP / month</span>
            </p>
            <Link
              href="/login/"
              className={`mt-4 flex h-10 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold ${plan.highlight ? 'bg-primary text-white hover:bg-primary-700' : 'border border-slate-200 text-navy-800 hover:bg-slate-50'}`}
            >
              Start with {plan.name} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <ul className="mt-5 space-y-2">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[12px] text-slate-600"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" /> {f}</li>
              ))}
              {plan.missing.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[12px] text-slate-400"><Minus className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {f}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-16">
        <h2 className="text-center text-[20px] font-semibold text-navy-800">Questions people ask before they start</h2>
        <div className="mt-5 space-y-2">
          {FAQ.map(([q, a]) => (
            <div key={q} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[13px] font-semibold text-navy-800">{q}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{a}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-2xl bg-navy-800 p-6 text-center text-white">
          <p className="text-[16px] font-semibold">Try it on the demo workspace first</p>
          <p className="mx-auto mt-1 max-w-md text-[12px] text-white/70">Northwind Coffee: 28 products, three locations, six weeks of movements. No sign up needed.</p>
          <Link href="/login/" className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-[12px] font-semibold text-navy-800">
            Open the demo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
