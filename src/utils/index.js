import { format, parseISO, differenceInMinutes, parse, isValid } from 'date-fns';

/** Generate a short unique id. */
export function generateId() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

/** Generate an invoice id like INV-2025-ab12cd. */
export function generateInvoiceId(prefix = 'INV') {
  return `${prefix}-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

/** Shared currency formatter — never inline toFixed(). */
export function formatCurrency(amount, locale = 'en-ZA', symbol = 'R') {
  const n = Number(amount) || 0;
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
  return `${symbol} ${formatted}`;
}

/** Format a YYYY-MM-DD or ISO string per the user's preferred date format. */
export function formatDate(dateStr, dateFormat = 'DD/MM/YYYY') {
  if (!dateStr) return '—';
  const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
  if (!isValid(d)) return '—';
  return format(d, dateFormat === 'YYYY-MM-DD' ? 'yyyy-MM-dd' : 'dd/MM/yyyy');
}

/** Today as YYYY-MM-DD. */
export function todayStr() {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Duration in minutes between HH:MM strings on the same day. */
export function calcDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const base = new Date();
  const s = parse(startTime, 'HH:mm', base);
  const e = parse(endTime, 'HH:mm', base);
  if (!isValid(s) || !isValid(e)) return 0;
  const diff = differenceInMinutes(e, s);
  return diff > 0 ? diff : 0;
}

/** Human-readable duration: 90 -> "1h 30m". */
export function formatDuration(minutes) {
  if (!minutes) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

/** Calculate invoice totals from line items. */
export function calcTotals(lines, vatRate = 0) {
  const sub = lines.reduce((acc, l) => acc + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
  const vatAmt = (sub * (Number(vatRate) || 0)) / 100;
  return { sub, vatAmt, total: sub + vatAmt };
}

/** Effective invoice status — sent invoices past due become overdue. */
export function effectiveStatus(invoice) {
  if (invoice.status === 'sent' && invoice.due && invoice.due < todayStr()) return 'overdue';
  return invoice.status;
}

/** Normalise a string for fuzzy address matching. */
export function normalizeAddress(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Fuzzy substring match between a timeline address and a client address. */
export function addressMatches(visitAddress, clientAddress) {
  const a = normalizeAddress(visitAddress);
  const b = normalizeAddress(clientAddress);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  // Token overlap: at least 3 shared tokens of length > 2
  const ta = new Set(a.split(' ').filter((t) => t.length > 2));
  const tb = b.split(' ').filter((t) => t.length > 2);
  const shared = tb.filter((t) => ta.has(t));
  return shared.length >= Math.min(3, tb.length) && shared.length >= 2;
}

/** Download a string as a file. */
export function downloadFile(content, filename, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Escape a value for CSV output. */
export function csvEscape(value) {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
