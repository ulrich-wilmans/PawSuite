import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { subDays, format } from 'date-fns';
import { PageHeader, Button, Card, EmptyState, Select } from '../../components/ui';
import { ClientFormModal } from './ClientFormModal';
import { useClientStore, useInvoiceStore, useJobStore, useCompanyStore } from '../../store';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils';
import { ACTIVE_CLIENT_WINDOW_DAYS } from '../../constants';

export function ClientsPage() {
  const clients = useClientStore((s) => s.clients);
  const invoices = useInvoiceStore((s) => s.invoices);
  const jobs = useJobStore((s) => s.jobs);
  const prefs = useCompanyStore((s) => s.preferences);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('name');
  const [filter, setFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const q = useDebounce(search, 150).toLowerCase();

  const enriched = useMemo(() => {
    const activeCutoff = format(subDays(new Date(), ACTIVE_CLIENT_WINDOW_DAYS), 'yyyy-MM-dd');
    return clients
      .map((c) => {
        const clientJobs = jobs.filter((j) => j.clientId === c.id);
        const lastJobDate = clientJobs.reduce((m, j) => (j.date > m ? j.date : m), '');
        return {
          ...c,
          totalInvoiced: invoices
            .filter((i) => i.clientId === c.id)
            .reduce((a, i) => a + i.total, 0),
          lastJobDate,
          isActive: lastJobDate >= activeCutoff,
        };
      })
      .filter((c) => {
        if (filter === 'active' && !c.isActive) return false;
        if (filter === 'inactive' && c.isActive) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.pets || []).some((p) => (p.name || '').toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sort === 'name') return a.name.localeCompare(b.name);
        if (sort === 'recent') return (b.lastJobDate || '').localeCompare(a.lastJobDate || '');
        return b.totalInvoiced - a.totalInvoiced;
      });
  }, [clients, invoices, jobs, q, sort, filter]);

  return (
    <div>
      <PageHeader title="Clients">
        <Button onClick={() => setFormOpen(true)}>
          <Plus size={16} strokeWidth={1.5} /> New Client
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={15}
            strokeWidth={1.5}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-muted"
          />
          <input
            aria-label="Search clients"
            className="input-base pl-9"
            placeholder="Search by name, email, or pet…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Sort clients"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={[
            { value: 'name', label: 'Name (A–Z)' },
            { value: 'recent', label: 'Most Recent Job' },
            { value: 'revenue', label: 'Total Revenue' },
          ]}
          className="w-44"
        />
        <Select
          aria-label="Filter clients"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Clients' },
            { value: 'active', label: 'Active (60 days)' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          className="w-40"
        />
      </div>

      {clients.length === 0 ? (
        <EmptyState
          headline="No clients yet"
          sub="Add your first client to start scheduling jobs and sending invoices."
          actionLabel="Add Your First Client"
          onAction={() => setFormOpen(true)}
          icon="🐕"
        />
      ) : enriched.length === 0 ? (
        <EmptyState headline="No matches" sub="Try a different search or filter." icon="🔍" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {enriched.map((c) => (
            <Link key={c.id} to={`/clients/${c.id}`}>
              <Card className="h-full transition-all hover:-translate-y-px hover:shadow-md">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-light text-2xl">
                    {c.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-[16px] font-semibold">{c.name}</h3>
                      {!c.isActive && <span className="label-text text-txt-muted">inactive</span>}
                    </div>
                    <p className="truncate text-[13px] text-txt-secondary">
                      {c.email || 'No email'} {c.phone && `· ${c.phone}`}
                    </p>
                    <p className="truncate text-[13px] text-txt-muted">
                      {(c.pets || []).map((p) => p.name).filter(Boolean).join(', ') || 'No pets recorded'}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="label-text">Invoiced</div>
                    <div className="font-mono text-[13px] font-semibold">
                      {formatCurrency(c.totalInvoiced, prefs.locale, prefs.currencySymbol)}
                    </div>
                  </div>
                </div>
                {(c.tags || []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.tags.map((t) => (
                      <span key={t} className="label-text rounded-full bg-accent-light px-2 py-0.5 text-accent">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}

      <ClientFormModal open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
