import * as React from 'react';
import { Barcode, QrCode } from '@/components/shared/codes';
import { LabLogoMark } from '@/components/shared/lab-logo';
import { LAB_NAME_URDU } from '@/constants';
import { amountInWords } from '@/lib/amount-words';
import { cn, formatAge, formatDateTime, titleCase } from '@/lib/utils';
import type { billingService } from '@/services/admin.service';

export type InvoiceData = Awaited<ReturnType<typeof billingService.invoice>>;

const money = (n: number) => new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(n);

const FONT = 'Verdana, "DejaVu Sans", Geneva, Tahoma, sans-serif';
const BLUE = '#174a7c';

/** A4 patient bill in the same style as the report: letterhead, title bar, boxed details, tests and totals. */
export function PatientBill({ inv }: { inv: InvoiceData }) {
  const p = inv.patient;
  const b = inv.billing;
  const gross = b.subtotal + b.collectionFee;
  const paidNet = b.paid - b.refunded;
  const relation = p?.guardianRelation && p.guardianRelation !== 'other' ? ` (${titleCase(p.guardianRelation)})` : '';
  const receipts = inv.payments.filter((x) => x.type === 'payment');
  const cell = 'border border-[#dde3ea] px-2.5 py-[4px] align-top';
  const label = `${cell} w-[30mm] whitespace-nowrap font-bold text-[#22313f]`;
  const value = `${cell} text-[#1f2933]`;

  return (
    <article className="bill-sheet print-area mx-auto flex min-h-[273mm] w-full min-w-[180mm] max-w-[210mm] flex-col bg-white p-[10mm] text-[9.5pt] leading-snug text-[#1f2933] shadow-elevated print:min-h-0 sm:p-[12mm]" style={{ fontFamily: FONT }}>
      {/* Letterhead */}
      {/* Logo on the left; an equal empty column on the right keeps the name centred on the page. */}
      <header className="grid grid-cols-[22mm_1fr_22mm] items-center gap-2">
        <LabLogoMark className="size-[22mm]" alt={inv.lab.name} />
        <div className="min-w-0 text-center">
        <h1 className="whitespace-nowrap text-[18pt] font-bold leading-tight tracking-[0.02em]" style={{ color: BLUE }}>{inv.lab.name.toUpperCase()}</h1>
        {/jameel/i.test(inv.lab.name) && <p dir="rtl" lang="ur" className="mt-1 text-[13pt] font-bold leading-tight" style={{ color: BLUE }}>{LAB_NAME_URDU}</p>}
        {inv.lab.tagline && <p className="mt-1 text-[9.5pt] italic text-[#555f6b]">{inv.lab.tagline}</p>}
        {inv.lab.address && <p className="mt-1 text-[10.5pt] font-bold">{inv.lab.address}</p>}
        </div>
        <span aria-hidden />
      </header>
      <div className="mt-2.5 border-b-[3px]" style={{ borderColor: BLUE }} />
      <p className="mt-3 py-[5px] text-center text-[11pt] font-bold uppercase tracking-[0.12em] text-white" style={{ background: BLUE }}>Patient Bill</p>

      {/* Patient and order details */}
      <table className="mt-3 w-full border-collapse text-[9.5pt]">
        <tbody>
          <tr>
            <td className={label}>Patient Name</td><td className={cn(value, 'font-bold')}>: {p?.name ?? '—'}</td>
            <td className={label}>Bill No.</td><td className={cn(value, 'font-bold')}>: {inv.invoiceNumber}</td>
          </tr>
          <tr>
            <td className={label}>Father/Husband</td><td className={value}>: {p?.guardianName ? `${p.guardianName}${relation}` : '—'}</td>
            <td className={label}>Lab No. #</td><td className={value}>: {inv.order.orderNumber}</td>
          </tr>
          <tr>
            <td className={label}>Age &amp; Gender</td><td className={value}>: {p ? `${formatAge(p)} ${titleCase(p.gender)}` : '—'}</td>
            <td className={label}>MR No.</td><td className={value}>: {p?.mrNumber ?? '—'}</td>
          </tr>
          <tr>
            <td className={label}>Phone</td><td className={value}>: {p?.mobile || '—'}</td>
            <td className={label}>Registered On</td><td className={value}>: {formatDateTime(inv.order.createdAt)}</td>
          </tr>
          <tr>
            <td className={label}>Referred By</td><td className={value}>: {inv.order.doctorName ?? 'Self'}</td>
            <td className={label}>Collection Centre</td><td className={value}>: {p?.centre ?? 'Main Laboratory'}</td>
          </tr>
        </tbody>
      </table>

      {/* Barcodes and the report QR */}
      <section className="mt-3 flex items-center justify-between gap-4 border border-[#dde3ea] px-3 py-2">
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[8pt] font-bold uppercase text-[#22313f]">Patient No. (MR)</span>
          {p && <Barcode value={p.mrNumber} height={28} width={1.2} fontSize={10} />}
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[8pt] font-bold uppercase text-[#22313f]">Lab No.</span>
          <Barcode value={inv.order.orderNumber} height={28} width={1.2} fontSize={10} />
        </div>
        {inv.order.accessCode && (
          // Scanning opens this order's report online once it is ready and the bill is fully paid.
          <div className="flex items-center gap-2">
            <QrCode value={`${typeof window !== 'undefined' ? window.location.origin : ''}/r/${inv.order.accessCode}`} size={60} />
            <span className="max-w-[24mm] text-[8pt] font-bold leading-tight">Scan to get your report online</span>
          </div>
        )}
      </section>

      {/* Tests */}
      <table className="mt-3 w-full border-collapse text-[9.5pt]">
        <colgroup>
          <col className="w-[12mm]" />
          <col />
          <col className="w-[46mm]" />
          <col className="w-[32mm]" />
        </colgroup>
        <thead>
          <tr className="border-y-2 bg-[#dfe7f0] text-[9.5pt] uppercase text-[#1b2a3a]" style={{ borderColor: BLUE }}>
            <th className="px-2.5 py-[5px] text-center font-bold">Sr.</th>
            <th className="px-2.5 py-[5px] text-left font-bold">Test Name</th>
            <th className="px-2.5 py-[5px] text-left font-bold">Report Date / Time</th>
            <th className="whitespace-nowrap px-2.5 py-[5px] text-right font-bold">Amount (Rs)</th>
          </tr>
        </thead>
        <tbody>
          {inv.lines.map((l, i) => (
            <tr key={`${l.testCode}-${i}`} className="border-b border-[#e3e8ee] align-top">
              <td className="px-2.5 py-[5px] text-center">{i + 1}</td>
              <td className="px-2.5 py-[5px] font-bold text-[#1b2a3a]">{l.testName}</td>
              <td className="px-2.5 py-[5px]">{l.reportDue ? formatDateTime(l.reportDue) : '—'}</td>
              <td className="tabular px-2.5 py-[5px] text-right">{money(l.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Amount in words + totals */}
      <section className="mt-4 grid grid-cols-[1fr_72mm] items-start gap-6">
        <div className="space-y-2 pt-1 text-[9pt]">
          <p><span className="font-bold">Amount in words:</span> Rupees {amountInWords(b.total)}</p>
          {receipts.length > 0 && (
            <p><span className="font-bold">Payment:</span> {receipts.map((x) => `${titleCase(x.method)} Rs ${money(x.amount)} (${x.receiptNumber})`).join(', ')}</p>
          )}
        </div>
        <table className="w-full border-collapse text-[9.5pt]">
          <tbody className="[&_td]:border [&_td]:border-[#dde3ea] [&_td]:px-2.5 [&_td]:py-[4px]">
            <tr><td className="font-bold text-[#22313f]">Total</td><td className="tabular text-right">{money(gross)}</td></tr>
            <tr><td className="font-bold text-[#22313f]">Discount</td><td className="tabular text-right">{b.discountAmount ? `− ${money(b.discountAmount)}` : '0'}</td></tr>
            <tr className="bg-[#dfe7f0]"><td className="font-bold text-[#1b2a3a]">Net Payable</td><td className="tabular text-right font-bold">{money(b.total)}</td></tr>
            <tr><td className="font-bold text-[#22313f]">Paid</td><td className="tabular text-right">{money(paidNet)}</td></tr>
            <tr><td className="text-[10.5pt] font-bold text-[#1b2a3a]">Balance</td><td className={cn('tabular text-right text-[10.5pt] font-bold', b.balance > 0 && 'text-[#c62828]')}>{money(b.balance)}</td></tr>
          </tbody>
        </table>
      </section>

      <p className="mt-5 flex items-center gap-2 text-[9pt]">
        <span className="inline-grid size-4 shrink-0 place-items-center border border-[#1f2933] text-[8pt]">✓</span>
        I allow the staff to collect sample(s) for the laboratory investigation(s) mentioned above.
      </p>

      {/* Footer */}
      <footer className="mt-auto pt-6 print:mt-6">
        <p className="text-center text-[9pt] italic text-[#555f6b]">Keep this bill to collect your report. Reports are released on or after the report date shown above.</p>
        <div className="mt-2 flex justify-between gap-4 border-t border-[#c5ced8] pt-2 text-[8.5pt] text-[#6b7683]">
          <span>Bill No. {inv.invoiceNumber}{inv.lab.phone ? ` | For any query please contact: ${inv.lab.phone}` : ''}</span>
          <span>{inv.order.createdByName ? `Registered By: ${inv.order.createdByName}` : ''}</span>
        </div>
      </footer>
    </article>
  );
}
