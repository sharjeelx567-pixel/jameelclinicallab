'use client';

import { Fragment, useEffect, useRef } from 'react';
import { QrCode } from '@/components/shared/codes';
import { LabLogoMark } from '@/components/shared/lab-logo';
import { FLAG_META, LAB_NAME_URDU } from '@/constants';
import { cn, formatDateTime, titleCase } from '@/lib/utils';
import type { Report, ReportSignatory } from '@/types';

/** Lab abbreviations kept in capitals when a name typed in ALL CAPS is changed to normal case. */
const ABBREVIATIONS = new Set(['ESR', 'HIV', 'HCV', 'HBV', 'HBSAG', 'HAV', 'HEV', 'ALT', 'AST', 'ALP', 'GGT', 'HDL', 'LDL', 'VLDL', 'TSH', 'FT3', 'FT4', 'PCV', 'HCT', 'MPV', 'PDW', 'PCT', 'RDW', 'NRBC', 'CRP', 'ASO', 'RA', 'INR', 'PT', 'APTT', 'LFT', 'RFT', 'ANA', 'IGG', 'IGM', 'IGE', 'ABO', 'RH', 'BUN', 'AFB', 'HPF', 'LPF', 'RBC', 'RBCS', 'WBC', 'WBCS', 'TLC', 'DLC', 'PSA', 'CEA', 'AFP', 'LH', 'FSH', 'HCG', 'ICT', 'CBC', 'CSF', 'PH', 'SGPT', 'SGOT', 'CPK', 'LDH', 'TIBC', 'UIBC', 'G6PD', 'HB', 'HBA1C', 'MCV', 'MCH', 'MCHC', 'VDRL', 'TPHA', 'ELISA', 'PCR', 'DNA', 'RNA', 'TB', 'CV', 'SD', 'RDW-CV', 'RDW-SD']);
/**
 * Parameter names as written; a name typed in ALL CAPITALS is shown as "Each Word Capitalised",
 * except lab abbreviations (MCHC, VDRL, HBsAg-style codes, anything with a digit or no vowel).
 */
const niceName = (s: string) =>
  s.length > 3 && s === s.toUpperCase() && /[A-Z]/.test(s)
    ? s.replace(/[A-Z0-9]+/g, (w) => (ABBREVIATIONS.has(w) || /\d/.test(w) || !/[AEIOU]/.test(w) ? w : w[0] + w.slice(1).toLowerCase()))
    : s;

/** Result table columns: TEST NAME / RESULT / UNITS / NORMAL VALUE. */
const GRID = 'grid grid-cols-[43%_18%_17%_22%] px-2.5';
const REPORT_FONT = 'Verdana, "DejaVu Sans", Geneva, Tahoma, sans-serif';
/** Page-margin text (Report No. / Page X of Y) on printed pages. */
const MARGIN_BOX = 'font-family: Verdana, "DejaVu Sans", sans-serif; font-size: 8pt; color: #6b7683; vertical-align: top; padding-top: 2mm; border-top: 1px solid #c5ced8;';

const DEFAULT_PROVISO =
  'This report relates only to the sample(s) received. Results should be interpreted by a qualified clinician in the clinical context.';

/**
 * A4 clinical report rendered from the immutable server snapshot, in the classic
 * Pakistani laboratory layout: letterhead, two-column patient block, department
 * band, TEST NAME / RESULT / UNITS / NORMAL VALUE table, and a footer pinned to
 * the bottom with staff names, proviso and print details.
 */
export function ReportDocument({
  report,
  verifyBase,
  current,
}: {
  report: Report;
  verifyBase: string;
  printedBy?: string;
  /** Current letterhead settings — used when the report was generated before they were set. */
  current?: { signatories?: ReportSignatory[]; phone?: string; address?: string };
}) {
  const s = { ...report.snapshot, lab: { ...report.snapshot.lab, phone: report.snapshot.lab.phone || current?.phone || '', address: report.snapshot.lab.address || current?.address || '' } };
  const watermark = report.status === 'interim' || report.status === 'superseded';
  // Haematology always comes first on the report, then the other departments A–Z.
  const deptRank = (c: string) => (/^ha?ematology/i.test(c.trim()) ? 0 : 1);
  const tests = [...s.tests].sort((a, b) => deptRank(a.category) - deptRank(b.category) || a.category.localeCompare(b.category));
  // Footer names: as set in Settings; otherwise the people on record (approver, then the technologist who entered results).
  const staff: Array<{ name: string; qualification?: string }> = s.lab.signatories?.length
    ? s.lab.signatories
    : current?.signatories?.length
      ? current.signatories
      : [...new Set([...s.verifiedBy, ...s.technicians])].filter(Boolean).map((name) => ({ name }));
  if (!staff.length) staff.push({ name: '—' });
  // Printing: the footer is fixed to the bottom of EVERY page (see .report-footer in globals.css).
  // Its measured height reserves the same space at the bottom of each page so results never run under it.
  const footerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const root = document.documentElement;
    // Printed height: without the on-screen top padding (pt-6), which print removes (print:pt-0).
    const update = () => root.style.setProperty('--report-footer-h', `${Math.ceil(el.getBoundingClientRect().height - parseFloat(getComputedStyle(el).paddingTop || '0'))}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--report-footer-h');
    };
  }, []);
  const now = formatDateTime(new Date().toISOString());
  const bottomLine = `Report No. ${report.reportNumber}${s.lab.phone ? ` | For any query please contact: ${s.lab.phone}` : ` | Thank you for choosing ${s.lab.name}`}`;
  // Printed pages: "Report No. … | For any query …" bottom-left and "Page X of Y" bottom-right of EVERY page
  // (CSS page-margin boxes; the browser fills in the page numbers).
  const pageCss = `@media print {
  @page {
    margin: 0 12mm 14mm 12mm;
    @bottom-left { content: ${JSON.stringify(bottomLine)}; ${MARGIN_BOX} text-align: left; }
    @bottom-right { content: "Page " counter(page) " of " counter(pages); ${MARGIN_BOX} text-align: right; }
  }
}`;
  const cell = 'border border-[#dde3ea] px-2.5 py-[5px] align-top';
  const label = `${cell} w-[30mm] whitespace-nowrap font-bold text-[#22313f]`;
  const value = `${cell} text-[#1f2933]`;

  return (
    <article className="report-sheet print-area relative mx-auto flex min-h-[273mm] w-full max-w-[210mm] flex-col overflow-hidden bg-white p-[10mm] text-[9.5pt] leading-snug text-[#1f2933] shadow-elevated print:min-h-0 print:overflow-visible print:p-0 sm:p-[12mm]" style={{ fontFamily: REPORT_FONT }}>
      <style>{pageCss}</style>
      {watermark && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className={cn('-rotate-[30deg] select-none text-[64pt] font-black tracking-widest opacity-[0.07] sm:text-[88pt]', report.status === 'superseded' ? 'text-red-700' : 'text-slate-900')}>{report.status.toUpperCase()}</span>
        </div>
      )}

      {/* Letterhead */}
      {/* Logo on the left, verification QR on the right (same width), so the name stays centred on the page. */}
      <header className="grid grid-cols-[22mm_1fr_22mm] items-center gap-2">
        <LabLogoMark className="size-[22mm]" alt={s.lab.name} />
        <div className="min-w-0 text-center">
        <h1 className="whitespace-nowrap text-[18pt] font-bold leading-tight tracking-[0.02em] text-[#174a7c]">{s.lab.name.toUpperCase()}</h1>
        {/jameel/i.test(s.lab.name) && <p dir="rtl" lang="ur" className="mt-1 text-[13pt] font-bold leading-tight text-[#174a7c]">{LAB_NAME_URDU}</p>}
        {s.lab.tagline && <p className="mt-1 text-[9.5pt] italic text-[#555f6b]">{s.lab.tagline}</p>}
        {s.lab.address && <p className="mt-1 text-[10.5pt] font-bold text-[#1f2933]">{s.lab.address}</p>}
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <QrCode value={`${verifyBase}/${report.verificationCode}`} size={70} />
          <span className="text-[6.5pt] font-semibold text-[#555f6b]">Scan to verify</span>
        </div>
      </header>
      <div className="mt-2.5 border-b-[3px] border-[#174a7c]" />
      <p className="mt-3 bg-[#174a7c] py-[5px] text-center text-[11pt] font-bold uppercase tracking-[0.12em] text-white">
        Clinical Laboratory Report
        {watermark && <span className="ml-2 align-middle text-[8pt] font-bold">({report.status})</span>}
      </p>

      {/* Patient block */}
      <table className="mt-3 w-full border-collapse text-[9.5pt]">
        <tbody>
          <tr>
            <td className={label}>Patient Name</td><td className={cn(value, 'font-bold')}>: {s.patient.name}</td>
            <td className={label}>Lab No. #</td><td className={value}>: {s.orderNumber}</td>
          </tr>
          <tr>
            <td className={label}>Age &amp; Gender</td><td className={value}>: {s.patient.age ?? '—'} {titleCase(s.patient.gender)}</td>
            <td className={label}>Sample Date &amp; Time</td><td className={value}>: {formatDateTime(s.samples[0]?.collectedAt ?? s.registeredAt)}</td>
          </tr>
          <tr>
            <td className={label}>MR No.</td><td className={value}>: {s.patient.mrNumber}</td>
            <td className={label}>Report Date &amp; Time</td><td className={value}>: {formatDateTime(report.generatedAt)}</td>
          </tr>
          <tr>
            <td className={label}>Referred By</td><td className={value}>: {s.doctorName ?? 'Self'}</td>
            <td className={label}>Report No.</td><td className={value}>: {report.reportNumber}</td>
          </tr>
        </tbody>
      </table>

      {/* Results, grouped by department */}
      <section className="mt-3">
        <div className={cn(GRID, 'border-y-2 border-[#174a7c] bg-[#dfe7f0] py-[4px] text-[9.5pt] font-bold uppercase text-[#1b2a3a]')}>
          <span>Test Name</span><span>Result</span><span>Units</span><span>Normal Value</span>
        </div>
        {tests.map((t, i) => (
          // Short tests never split across pages; a long one (e.g. a full CBC) may continue on the
          // next page rather than leaving the first page empty.
          <div key={t.resultId} className={cn(t.values.length <= 15 && 'print-avoid-break')}>
            {(i === 0 || tests[i - 1].category !== t.category) && (
              <div className="border-b border-[#b9c8d8] bg-[#f1f5f9] px-2.5 py-[4px] text-[9.5pt] font-bold uppercase text-[#1d5c96]">{t.category}</div>
            )}
            <div className="border-b border-[#e3e8ee] bg-[#f8fafc] px-2.5 py-[4px] text-[9.5pt] font-bold uppercase text-[#1b2a3a]">
              {t.testName}
            </div>
            {t.status === 'pending' ? (
              <p className="px-2.5 py-1 text-[8.5pt] italic">Result pending — will be issued after verification.</p>
            ) : (
              <>
                {t.values.map((v, j) => {
                  // H / L / HH / LL are printed (in red); the 'A' (abnormal) flag is not shown on reports.
                  const abnormal = v.flag !== 'normal' && v.flag !== 'no_range' && v.flag !== 'abnormal';
                  const heading = v.section && v.section !== t.values[j - 1]?.section ? v.section : null;
                  return (
                    <Fragment key={`${v.parameterName}-${j}`}>
                      {heading && <div className="border-b border-[#e3e8ee] px-2.5 py-[3px] text-[9pt] font-bold uppercase italic">{heading}</div>}
                      <div className={cn(GRID, 'border-b border-[#e3e8ee] py-[4px] text-[9.5pt] print:break-inside-avoid')}>
                        <span>{niceName(v.parameterName === 'Result' ? t.testName : v.parameterName)}</span>
                        <span className={cn('tabular', abnormal && 'font-bold text-[#c62828]')}>
                          {v.value}
                          {abnormal && <> {FLAG_META[v.flag]?.short}</>}
                        </span>
                        <span>{v.unit}</span>
                        <span className="whitespace-pre-line">{v.range || '—'}</span>
                      </div>
                    </Fragment>
                  );
                })}
                {t.comment && <p className="border-b border-[#e3e8ee] px-2.5 py-1 text-[8.5pt] italic">Comment: {t.comment}</p>}
              </>
            )}
          </div>
        ))}
      </section>

      {/* Footer: at the bottom of the sheet on screen; when printed, at the bottom of EVERY page. */}
      <footer ref={footerRef} className="report-footer print-avoid-break mt-auto pt-6 text-[9pt] print:pt-0">
        <p className="text-center text-[9.5pt] italic text-[#555f6b]">Electronically verified, no signature(s) required.</p>
        <div className="mt-2 grid border-t-2 border-[#9fb3c8] pt-2" style={{ gridTemplateColumns: `repeat(${staff.length}, minmax(0, 1fr))` }}>
          {staff.map((p) => (
            <div key={p.name} className="min-w-0 px-1 text-center">
              <p className="text-[9.5pt] font-bold text-[#1b2a3a]">{p.name}</p>
              {'qualification' in p && p.qualification && <p className="text-[9pt] text-[#555f6b]">{p.qualification}</p>}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-[1fr_auto] gap-6 border-t border-dashed border-[#c5ced8] pt-2 text-[9pt]">
          <p><strong>Not valid for any court</strong> — Proviso: {s.lab.reportFooter || DEFAULT_PROVISO}</p>
          <p className="max-w-[45mm]">Print Date &amp; Time: {now}</p>
        </div>
      </footer>
      {/* On screen only; printed pages get this line in the page margin (see pageCss). Kept outside the
          footer so it is not counted in the footer height reserved on printed pages. */}
      <div className="mt-6 flex justify-between gap-4 border-t border-[#c5ced8] pt-2 text-[8.5pt] text-[#6b7683] print:hidden">
        <span>{bottomLine}</span>
        <span>Page 1 of 1</span>
      </div>
    </article>
  );
}
