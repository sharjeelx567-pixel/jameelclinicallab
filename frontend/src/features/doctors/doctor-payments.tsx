'use client';

import { Banknote, CalendarRange, ClipboardList, HandCoins, Wallet } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { EmptyState, ErrorState, LoadingRows } from '@/components/shared/states';
import { StatCard, StatusBadge } from '@/components/shared/status';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/form-controls';
import { ORDER_STATUS } from '@/constants';
import { useApi } from '@/hooks/use-api';
import { formatMoney } from '@/lib/utils';
import { doctorsService } from '@/services/patients.service';
import type { Doctor } from '@/types';

/** Local calendar date as YYYY-MM-DD. */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monthRange = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return { from: `${month}-01`, to: ymd(new Date(y, m, 0)) };
};
const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};
const dayLabel = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

function ruleText(c?: Doctor['commission']) {
  if (c?.type === 'percent') return `${c.value}% of each bill (after discount)`;
  if (c?.type === 'fixed') return `${formatMoney(c.value)} per order`;
  return 'No commission set for this doctor';
}

/**
 * Doctor's payment (commission) for a chosen month or date range: referred orders, billed and
 * received amounts, the doctor's share — in total, month by month, and order by order.
 */
export function DoctorPayments({ doctorId }: { doctorId: string }) {
  const thisMonth = ymd(new Date()).slice(0, 7);
  const [mode, setMode] = React.useState<'month' | 'range'>('month');
  const [month, setMonth] = React.useState(thisMonth);
  const [range, setRange] = React.useState(() => monthRange(thisMonth));
  const period = mode === 'month' ? monthRange(month || thisMonth) : range;
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(period.from) && /^\d{4}-\d{2}-\d{2}$/.test(period.to) && period.from <= period.to;
  const state = useApi(valid ? () => doctorsService.payments(doctorId, period.from, period.to) : null, [doctorId, period.from, period.to]);
  const shift = (delta: number) => {
    const [y, m] = (month || thisMonth).split('-').map(Number);
    setMonth(ymd(new Date(y, m - 1 + delta, 1)).slice(0, 7));
  };
  const data = state.data;
  const title = mode === 'month' ? monthLabel(month || thisMonth) : `${dayLabel(period.from)} – ${dayLabel(period.to)}`;

  return (
    <Card className="mb-6">
      <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <CardTitle>Doctor payment</CardTitle>
          <CardDescription>{data ? ruleText(data.doctor.commission) : 'Choose a month or a date range.'}</CardDescription>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex rounded-lg border p-0.5 text-sm">
            <button type="button" className={`rounded-md px-3 py-1.5 ${mode === 'month' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`} onClick={() => setMode('month')}>Month</button>
            <button type="button" className={`rounded-md px-3 py-1.5 ${mode === 'range' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`} onClick={() => setMode('range')}>Date range</button>
          </div>
          {mode === 'month' ? (
            <>
              <Button variant="outline" size="sm" onClick={() => shift(-1)} aria-label="Previous month">‹</Button>
              <Field label="Month" htmlFor="dp-month"><Input id="dp-month" type="month" value={month} max={thisMonth} onChange={(e) => setMonth(e.target.value)} className="w-44" /></Field>
              <Button variant="outline" size="sm" onClick={() => shift(1)} disabled={(month || thisMonth) >= thisMonth} aria-label="Next month">›</Button>
            </>
          ) : (
            <>
              <Field label="From" htmlFor="dp-from"><Input id="dp-from" type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} className="w-40" /></Field>
              <Field label="To" htmlFor="dp-to"><Input id="dp-to" type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} className="w-40" /></Field>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!valid ? (
          <p className="text-sm text-destructive">The start date must be on or before the end date.</p>
        ) : state.error ? (
          <ErrorState error={state.error} onRetry={state.reload} />
        ) : !data ? (
          <LoadingRows rows={4} />
        ) : (
          <div className="space-y-6">
            <p className="flex items-center gap-2 text-sm font-medium"><CalendarRange className="size-4 text-muted-foreground" /> {title}</p>
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Referred orders" value={data.totals.orders} icon={ClipboardList} />
              <StatCard label="Total billed" value={formatMoney(data.totals.billed)} icon={Banknote} tone="info" />
              <StatCard label="Received from patients" value={formatMoney(data.totals.received)} hint={data.totals.balance ? `${formatMoney(data.totals.balance)} still due` : 'Fully received'} icon={Wallet} tone="success" />
              <StatCard label="Doctor payment" value={formatMoney(data.totals.commission)} hint={ruleText(data.doctor.commission)} icon={HandCoins} tone="warning" />
            </div>

            {data.months.length > 1 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Month</th><th className="py-2 text-right">Orders</th><th className="py-2 text-right">Billed</th><th className="py-2 text-right">Received</th><th className="py-2 text-right">Doctor payment</th></tr></thead>
                  <tbody className="divide-y">
                    {data.months.map((m) => (
                      <tr key={m.month}><td className="py-2">{monthLabel(m.month)}</td><td className="py-2 text-right tabular">{m.orders}</td><td className="py-2 text-right tabular">{formatMoney(m.billed)}</td><td className="py-2 text-right tabular">{formatMoney(m.received)}</td><td className="py-2 text-right font-semibold tabular">{formatMoney(m.commission)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!data.orders.length ? (
              <EmptyState icon={ClipboardList} title="No referred orders in this period" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Date</th><th className="py-2">Order</th><th className="py-2">Patient</th><th className="py-2 text-right">Bill</th><th className="py-2 text-right">Received</th><th className="py-2 text-right">Doctor payment</th><th className="py-2 pl-3">Status</th></tr></thead>
                  <tbody className="divide-y">
                    {data.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-2 whitespace-nowrap">{dayLabel(o.date)}</td>
                        <td className="py-2"><Link href={`/orders/${o.id}`} className="text-primary hover:underline">{o.orderNumber}</Link></td>
                        <td className="py-2">{o.patientName}</td>
                        <td className="py-2 text-right tabular">{formatMoney(o.total)}</td>
                        <td className="py-2 text-right tabular">{formatMoney(o.received)}</td>
                        <td className="py-2 text-right font-semibold tabular">{formatMoney(o.commission)}</td>
                        <td className="py-2 pl-3"><StatusBadge map={ORDER_STATUS} value={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr className="border-t-2 font-semibold"><td className="py-2" colSpan={3}>Total ({data.totals.orders} orders)</td><td className="py-2 text-right tabular">{formatMoney(data.totals.billed)}</td><td className="py-2 text-right tabular">{formatMoney(data.totals.received)}</td><td className="py-2 text-right tabular">{formatMoney(data.totals.commission)}</td><td /></tr></tfoot>
                </table>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
