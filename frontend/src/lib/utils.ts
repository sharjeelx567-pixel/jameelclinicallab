import { clsx, type ClassValue } from 'clsx';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const currency = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 });
export const formatMoney = (n: number | undefined | null) => (n === undefined || n === null ? '—' : currency.format(n));

export const formatDate = (iso?: string | null, pattern = 'dd MMM yyyy') => (iso ? format(new Date(iso), pattern) : '—');
export const formatDateTime = (iso?: string | null) => formatDate(iso, 'dd MMM yyyy, HH:mm');
export const timeAgo = (iso?: string | null) => (iso ? `${formatDistanceToNowStrict(new Date(iso))} ago` : '—');

export const titleCase = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

export const todayKey = () => format(new Date(), 'yyyy-MM-dd');

/** Age fields of a patient; the age is taken from the date of birth when it is known. */
export interface AgeFields { dateOfBirth?: string; ageYears?: number; ageMonths?: number; ageDays?: number }

/** "25 Y", "2 Y 3 M", "5 M 10 D", "12 D"; "—" when no age was recorded (same rules as the report). */
export function formatAge(p: AgeFields | null | undefined, at = new Date()): string {
  if (!p) return '—';
  let y: number, m: number, d: number;
  if (p.dateOfBirth) {
    const b = new Date(`${p.dateOfBirth}T00:00:00Z`);
    y = at.getUTCFullYear() - b.getUTCFullYear();
    m = at.getUTCMonth() - b.getUTCMonth();
    d = at.getUTCDate() - b.getUTCDate();
    if (d < 0) {
      m--;
      d += new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 0)).getUTCDate();
    }
    if (m < 0) {
      y--;
      m += 12;
    }
    if (y < 0) return '0 D';
  } else {
    if (p.ageYears === undefined && p.ageMonths === undefined && p.ageDays === undefined) return '—';
    y = p.ageYears ?? 0;
    m = p.ageMonths ?? 0;
    d = p.ageDays ?? 0;
  }
  const parts = [y && `${y} Y`, m && `${m} M`, d && `${d} D`].filter(Boolean);
  return parts.length ? parts.join(' ') : p.dateOfBirth ? '0 D' : '< 1 Y';
}
