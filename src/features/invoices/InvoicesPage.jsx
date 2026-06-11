import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Download, CheckCheck, Trash2 } from 'lucide-react';
import { PageHeader, Button, Card, Badge, EmptyState, Select } from '../../components/ui';
import { InvoiceBuilderModal } from './InvoiceBuilderModal';
import { useInvoiceStore, useCompanyStore } from '../../store';
import { useUndoableDelete } from '../../hooks/useUndoableDelete';
import { formatCurrency, formatDate, effectiveStatus, downloadFile, csvEscape, todayStr } from '../../utils';
import { useDebounce } from '../../hooks/useDebounce';

const FILTERS = ['all', 'draft', 'sent', 'paid', 'overdue'];

export function InvoicesPage() {
  const [params, setParams] = useSearchParams();
  const invoices = useInvoiceStore((s) => s.invoices);
  const markPaid = useInvoiceStore((s) => s.markPaid);
  const removeInvoice = useInvoiceStore((s) => s.removeInvoice);
  const restoreInvoice = useInvoiceStore((s) => s.restoreInvoice);
  const prefs = useCompanyStore((s) => s.preferences);
  const undoDelete = useUndoableDelete();

  const status = params.get('status') || 'all';
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('date-desc');
  const [selected, setSelected] = useState(new Set());
  const [builderOpen, setBuilderOpen] = useState(params.get('new') === '1');
  const q = useDebounce(search, 150).toLowerCase();
  const fmt = (n) => formatCurrency(n, prefs.locale, prefs.currencySymbol);

  useEffect(() => {
    if (params.get('new') === '1') setBuilderOpen(true);
  }, [params]);

  const setStatus = (s) => {
    const next = new URLSearchParams(params);
    if (s === 'all') next.delete('status');
    else next.set('status', s);
    next.delete('new');
    setParams(next, { replace: true });
  };

  const filtered = useMemo(
    () =>
      invoices
        .map((i) => ({ ...i, eff: effectiveStatus(i) }))
        .filter((i) => status === 'all' || i.eff === status)
        .filter(
          (i) =>
            !q ||
            i.id.toLowerCase().includes(q) ||
            (i.clientName || '').toLowerCase().includes(q) ||
            String(i.total).includes(q)
        )
        .sort((a, b) => {
          if (sort === 'date-asc') return a.date.localeCompare(b.date);
          if (sort === 'due') return a.due.localeCompare(b.due);
          if (sort === 'client') return (a.clientName || '').localeCompare(b.clientName || '');
          if (sort === 'amount') return b.total - a.total;
          return b.date.localeCompare(a.date);
        }),
    [invoices, status, q, sort]
  );

  const toggleSelect = (id) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const bulkMarkPaid = () => {
    selected.forEach((id) => markPaid(id));
    setSelected(new Set());
  };

  const exportCsv = () => {
    // Xero-compatible sales invoice CSV columns
    const header =
      'ContactName,InvoiceNumber,InvoiceDate,DueDate,Description,Quantity,UnitAmount,TaxType,Total,Status';
    const target = selected.size ? filtered.filter((i) => selected.has(i.id)) : filtered;
    const rows = target.flatMap((i) =>
      (i.lines.length ? i.lines : [{ description: '', qty: 1, rate: i.total }]).map((l) =>
        [
          csvEscape(i.clientName),
          csvEscape(i.id),
          i.date,
          i.due,
          csvEscape(l.description),
          l.qty,
          l.rate,
          i.vatRate > 0 ? `Output VAT (${i.vatRate}%)` : 'No VAT',
          i.total,
          i.eff || i.status,
        ].join(',')
      )
    );
    downloadFile([header, ...rows].join('\n'), `pawsuite-invoices-${todayStr()}.csv`, 'text/csv');
  };

  return (
    <div>
      <PageHeader title="Invoices">
        <Button variant="secondary" onClick={exportCsv}>
          <Download size={15} strokeWidth={1.5} /> Export CSV
        </Button>
        <Button onClick={() => setBuilderOpen(true)}>
          <Plus size={16} strokeWidth={1.5} /> New Invoice
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-bdr bg-bg-surface p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium capitalize ${
                status === f ? 'bg-accent text-white dark:text-bg-primary' : 'text-txt-secondary'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-muted" />
          <input
            aria-label="Search invoices"
            className="input-base pl-9"
            placeholder="Search ID, client, amount…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Sort invoices"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={[
            { value: 'date-desc', label: 'Newest first' },
            { value: 'date-asc', label: 'Oldest first' },
            { value: 'due', label: 'Due date' },
            { value: 'client', label: 'Client' },
            { value: 'amount', label: 'Amount' },
          ]}
          className="w-40"
        />
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-accent-light px-4 py-2.5">
          <span className="text-[13px] font-semibold text-accent">{selected.size} selected</span>
          <button onClick={bulkMarkPaid} className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent">
            <CheckCheck size={15} strokeWidth={1.5} /> Mark all paid
          </button>
          <button onClick={exportCsv} className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent">
            <Download size={15} strokeWidth={1.5} /> Export selected
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          headline={invoices.length === 0 ? 'No invoices yet' : 'No invoices match'}
          sub={invoices.length === 0 ? 'Create your first invoice to start billing clients.' : 'Try a different filter.'}
          actionLabel={invoices.length === 0 ? 'Create First Invoice' : undefined}
          onAction={() => setBuilderOpen(true)}
          icon="🧾"
        />
      ) : (
        <Card className="divide-y divide-bdr p-0">
          {filtered.map((i) => (
            <div key={i.id} className="flex items-center gap-3 px-4 py-3">
              <input
                type="checkbox"
                aria-label={`Select ${i.id}`}
                checked={selected.has(i.id)}
                onChange={() => toggleSelect(i.id)}
                className="h-4 w-4 accent-[rgb(var(--accent))]"
              />
              <Link to={`/invoices/${i.id}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-3 hover:opacity-80">
                <span className="font-mono text-[13px]">{i.id}</span>
                <span className="truncate font-medium">{i.clientName || '—'}</span>
                <span className="font-mono text-[13px] text-txt-muted">
                  {formatDate(i.date, prefs.dateFormat)} → {formatDate(i.due, prefs.dateFormat)}
                </span>
                <span className="ml-auto font-mono text-[14px] font-semibold">{fmt(i.total)}</span>
                <Badge status={i.eff} />
              </Link>
              <button
                aria-label={`Delete ${i.id}`}
                onClick={() =>
                  undoDelete(i, () => removeInvoice(i.id), restoreInvoice, `Invoice ${i.id} deleted`)
                }
                className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-[#991B1B]"
              >
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </Card>
      )}

      <InvoiceBuilderModal
        open={builderOpen}
        onClose={() => {
          setBuilderOpen(false);
          const next = new URLSearchParams(params);
          next.delete('new');
          next.delete('client');
          next.delete('job');
          setParams(next, { replace: true });
        }}
      />
    </div>
  );
}
