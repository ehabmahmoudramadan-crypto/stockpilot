import Link from 'next/link';
import { ArrowRight, CalendarCheck, ClipboardList, GraduationCap, LineChart, MessageCircle, PackageCheck } from 'lucide-react';
import { Logo } from '@/components/logo';

const STEPS = [
  { icon: ClipboardList, title: 'Week 1 · your catalogue in', body: 'We import your products and variants from whatever you use today (Excel, a notebook, another system), set your reorder points and link each product to its supplier.' },
  { icon: PackageCheck, title: 'Week 1 · first count', body: 'A stocktake at each location so the numbers in StockPilot match the shelf. Every difference is posted with a reason, so nothing is a mystery later.' },
  { icon: LineChart, title: 'Week 2 · live use', body: 'Your team records stock in and out for two weeks while we watch the movement report with you and tune reorder points that are too high or too low.' },
  { icon: GraduationCap, title: 'Week 2 · handover', body: 'A short session for the people who will actually use it: recording a sale, receiving an order, running a count. In Arabic or English, your choice.' },
];

export default function PilotPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Link href="/"><Logo /></Link>
          <div className="flex items-center gap-3">
            <Link href="/pricing/" className="hidden text-[12px] font-medium text-slate-600 hover:text-primary sm:block">Pricing</Link>
            <Link href="/login/" className="rounded-lg bg-navy-800 px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-navy-900">Sign in</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-8 pt-14">
        <span className="inline-flex rounded-full bg-accent-50 px-3 py-1 text-[11px] font-medium text-accent-600">Pilot programme · 5 businesses this month</span>
        <h1 className="mt-4 max-w-3xl text-[34px] font-semibold leading-tight tracking-tight text-navy-800">
          Put your stock in StockPilot with us, in two weeks
        </h1>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-slate-500">
          For small shops, coffee places and workshops in Egypt that run on a spreadsheet and a memory. We set the workspace up with you, count once properly, and stay for the first two weeks of real use. You pay nothing until it is actually running.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/login/" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-primary-700">
            Start on the demo workspace <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="mailto:ehabmahmoudramadan@gmail.com?subject=StockPilot%20pilot" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-navy-800 hover:bg-slate-50">
            <MessageCircle className="h-4 w-4" /> Ask about the pilot
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-10">
        <div className="grid gap-3 md:grid-cols-2">
          {STEPS.map((step) => (
            <div key={step.title} className="lf-card p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary"><step.icon className="h-4 w-4" /></span>
              <p className="mt-3 text-[13px] font-semibold text-navy-800">{step.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-[13px] font-semibold text-navy-800">What it costs</p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">Nothing during the pilot. If you stay, Growth is 799 EGP a month, and the setup work is included.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-[13px] font-semibold text-navy-800">What we need from you</p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">A product list, roughly two hours in the first week, and one person who will own it after we leave.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-[13px] font-semibold text-navy-800">What you get at the end</p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">Accurate balances, a movement history that explains them, and reorder suggestions you can turn into a supplier order in one click.</p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-xl bg-white p-4 text-[12px] text-slate-500 ring-1 ring-slate-200">
          <CalendarCheck className="h-4 w-4 text-accent-600" />
          Pilots start on the first Monday of each month. The next intake is open now.
        </div>
      </section>
    </div>
  );
}
