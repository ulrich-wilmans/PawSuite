import { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Pencil, FilePlus2, CalendarPlus } from 'lucide-react';
import { Button, Card, Badge, EmptyState } from '../../components/ui';
import { ClientFormModal } from './ClientFormModal';
import { useClientStore, useInvoiceStore, useJobStore, useCompanyStore } from '../../store';
import { formatCurrency, formatDate, effectiveStatus } from '../../utils';

const TABS = ['Overview', 'Jobs', 'Invoices', 'Notes'];

export function ClientProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const client = useClientStore((s) => s.clients.find((c) => c.id === id));
  const addNote = useClientStore((s) => s.addNote);
  const invoices = useInvoiceStore((s) => s.invoices);
  const jobs = useJobStore((s) => s.jobs);
  const prefs = useCompanyStore((s) => s.preferences);
  const [tab, setTab] = useState('Overview');
  const [editOpen, setEditOpen] = useState(false);
  const [noteText, setNoteText] = useState('');

  const fmt = (n) => formatCurrency(n, prefs.locale, prefs.currencySymbol);
  const clientJobs = useMemo(
    () => jobs.filter((j) => j.clientId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [jobs, id]
  );
  const clientInvoices = useMemo(
    () => invoices.filter((i) => i.clientId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [invoices, id]
  );

  if (!client) {
    return (
      <EmptyState
        headline="Client not found"
        actionLabel="Back to Clients"
        onAction={() => navigate('/clients')}
      />
    );
  }

  const totalInvoiced = clientInvoices.reduce((a, i) => a + i.total, 0);
  const totalPaid = clientInvoices.filter((i) => i.status === 'paid').reduce((a, i) => a + i.total, 0);
  const lastVisit = clientJobs.find((j) => j.status === 'completed')?.date;

  return (
    <div>
      <button
        onClick={() => navigate('/clients')}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-txt-secondary hover:text-accent"
      >
        <ArrowLeft size={15} strokeWidth={1.5} /> Clients
      </button>

      <Card className="mb-6">
        <div className="flex flex-wrap items-start gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-light text-3xl">
            {client.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[22px] font-bold">{client.name}</h1>
            <p className="text-[13px] text-txt-secondary">
              {[client.email, client.phone].filter(Boolean).join(' · ') || 'No contact details'}
            </p>
            {client.address && <p className="text-[13px] text-txt-muted">{client.address}</p>}
            {(client.pets || []).length > 0 && (
              <p className="mt-1 text-[13px]">
                {client.pets.map((p) => `${p.name}${p.breed ? ` (${p.breed})` : ''}`).join(', ')}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={15} strokeWidth={1.5} /> Edit Client
            </Button>
            <Button variant="secondary" onClick={() => navigate(`/invoices?new=1&client=${id}`)}>
              <FilePlus2 size={15} strokeWidth={1.5} /> New Invoice
            </Button>
            <Button variant="secondary" onClick={() => navigate(`/schedule?new=1&client=${id}`)}>
              <CalendarPlus size={15} strokeWidth={1.5} /> Schedule Job
            </Button>
          </div>
        </div>
      </Card>

      <div className="mb-4 flex gap-1 border-b border-bdr" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2.5 text-[14px] font-medium ${
              tab === t
                ? 'border-accent text-accent'
                : 'border-transparent text-txt-secondary hover:text-txt-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Total Jobs" value={String(clientJobs.length)} />
          <Stat label="Total Invoiced" value={fmt(totalInvoiced)} />
          <Stat label="Total Paid" value={fmt(totalPaid)} />
          <Stat label="Last Visit" value={lastVisit ? formatDate(lastVisit, prefs.dateFormat) : '—'} />
        </div>
      )}

      {tab === 'Jobs' &&
        (clientJobs.length === 0 ? (
          <EmptyState headline="No jobs for this client yet" icon="📅" />
        ) : (
          <Card className="divide-y divide-bdr p-0">
            {clientJobs.map((j) => (
              <div key={j.id} className="flex items-center gap-3 px-4 py-3">
                <span className="font-mono text-[13px] text-txt-muted">
                  {formatDate(j.date, prefs.dateFormat)}
                </span>
                <span className="font-medium">{j.serviceName}</span>
                <span className="font-mono text-[13px] text-txt-muted">
                  {j.startTime}–{j.endTime}
                </span>
                <span className="ml-auto" />
                <Badge status={j.status} />
              </div>
            ))}
          </Card>
        ))}

      {tab === 'Invoices' &&
        (clientInvoices.length === 0 ? (
          <EmptyState headline="No invoices for this client yet" icon="🧾" />
        ) : (
          <Card className="divide-y divide-bdr p-0">
            {clientInvoices.map((i) => (
              <Link key={i.id} to={`/invoices/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-bg-alt">
                <span className="font-mono text-[13px]">{i.id}</span>
                <span className="font-mono text-[13px] text-txt-muted">
                  {formatDate(i.date, prefs.dateFormat)}
                </span>
                <span className="ml-auto font-mono text-[13px] font-semibold">{fmt(i.total)}</span>
                <Badge status={effectiveStatus(i)} />
              </Link>
            ))}
          </Card>
        ))}

      {tab === 'Notes' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteText.trim()) return;
              addNote(id, noteText.trim());
              setNoteText('');
            }}
            className="flex gap-2"
          >
            <input
              aria-label="New note"
              className="input-base"
              placeholder="Add a note…"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />
            <Button type="submit">Add</Button>
          </form>
          {(client.notes || []).length === 0 ? (
            <EmptyState headline="No notes yet" sub="Notes are an append-only log with timestamps." icon="📝" />
          ) : (
            <Card className="divide-y divide-bdr p-0">
              {[...client.notes].reverse().map((n, i) => (
                <div key={i} className="px-4 py-3">
                  <p className="text-[14px]">{n.text}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-txt-muted">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      <ClientFormModal open={editOpen} onClose={() => setEditOpen(false)} client={client} />
    </div>
  );
}

import PropTypes from 'prop-types';
function Stat({ label, value }) {
  return (
    <Card>
      <div className="label-text mb-1">{label}</div>
      <div className="text-[22px] font-bold">{value}</div>
    </Card>
  );
}
Stat.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.string.isRequired };
