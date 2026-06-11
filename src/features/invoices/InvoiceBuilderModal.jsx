import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { addDays, format } from 'date-fns';
import { Plus, Trash2, Briefcase, Tag } from 'lucide-react';
import { Modal, Input, Button, Textarea } from '../../components/ui';
import {
  useClientStore,
  useServiceStore,
  useJobStore,
  useInvoiceStore,
  useCompanyStore,
  useUIStore,
} from '../../store';
import { generateId, calcTotals, formatCurrency, todayStr } from '../../utils';
import { AUTOSAVE_INTERVAL_MS } from '../../constants';

function bankDetailsNote(company) {
  const parts = [
    company.bankName && `Bank: ${company.bankName}`,
    company.accountNumber && `Account: ${company.accountNumber}`,
    company.branchCode && `Branch code: ${company.branchCode}`,
    company.accountType && `Account type: ${company.accountType}`,
  ].filter(Boolean);
  return parts.length ? `Payment details:\n${parts.join('\n')}` : '';
}

export function InvoiceBuilderModal({ open, onClose, invoice = null }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const clients = useClientStore((s) => s.clients);
  const services = useServiceStore((s) => s.services.filter((sv) => sv.isActive));
  const jobs = useJobStore((s) => s.jobs);
  const updateJob = useJobStore((s) => s.updateJob);
  const addInvoice = useInvoiceStore((s) => s.addInvoice);
  const updateInvoice = useInvoiceStore((s) => s.updateInvoice);
  const company = useCompanyStore((s) => s.company);
  const prefs = useCompanyStore((s) => s.preferences);
  const toast = useUIStore((s) => s.toast);

  const [clientId, setClientId] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [date, setDate] = useState(todayStr());
  const [due, setDue] = useState('');
  const [lines, setLines] = useState([]);
  const [vatOn, setVatOn] = useState(true);
  const [vatRate, setVatRate] = useState(company.defaultVatRate);
  const [notes, setNotes] = useState('');
  const [showServices, setShowServices] = useState(false);
  const [showJobs, setShowJobs] = useState(false);
  const draftIdRef = useRef(null);

  const client = clients.find((c) => c.id === clientId);
  const fmt = (n) => formatCurrency(n, prefs.locale, prefs.currencySymbol);

  // Initialise when opened
  useEffect(() => {
    if (!open) return;
    if (invoice) {
      setClientId(invoice.clientId);
      setClientQuery(invoice.clientName);
      setDate(invoice.date);
      setDue(invoice.due);
      setLines(invoice.lines);
      setVatOn(invoice.vatRate > 0);
      setVatRate(invoice.vatRate || company.defaultVatRate);
      setNotes(invoice.notes);
      draftIdRef.current = invoice.id;
      return;
    }
    draftIdRef.current = null;
    const presetClient = params.get('client') || '';
    const presetJob = params.get('job') || '';
    setClientId(presetClient);
    setClientQuery(clients.find((c) => c.id === presetClient)?.name || '');
    setDate(todayStr());
    setDue(format(addDays(new Date(), prefs.defaultDueDays || company.paymentTermsDays || 14), 'yyyy-MM-dd'));
    setVatOn((company.defaultVatRate || 0) > 0);
    setVatRate(company.defaultVatRate || 0);
    setNotes(bankDetailsNote(company));
    let initialLines = [];
    if (presetJob) {
      const job = jobs.find((j) => j.id === presetJob);
      if (job) initialLines = [lineFromJob(job, services)];
    } else if (presetClient) {
      // Smart default: pull completed, uninvoiced jobs for this client
      const uninvoiced = jobs.filter(
        (j) => j.clientId === presetClient && j.status === 'completed' && !j.invoiceId
      );
      if (uninvoiced.length > 0 && window.confirm(`Include ${uninvoiced.length} completed, uninvoiced job(s) for this client as line items?`)) {
        initialLines = uninvoiced.map((j) => lineFromJob(j, services));
      }
    }
    setLines(initialLines);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const totals = useMemo(() => calcTotals(lines, vatOn ? vatRate : 0), [lines, vatOn, vatRate]);

  const buildPayload = useCallback(
    () => ({
      clientId,
      clientName: client?.name || clientQuery,
      clientEmail: client?.email || '',
      clientAddress: client?.address || '',
      date,
      due,
      lines,
      vatRate: vatOn ? Number(vatRate) || 0 : 0,
      notes,
    }),
    [clientId, client, clientQuery, date, due, lines, vatOn, vatRate, notes]
  );

  const saveDraft = useCallback(() => {
    if (!lines.length && !clientId) return null;
    if (draftIdRef.current) {
      updateInvoice(draftIdRef.current, buildPayload());
    } else {
      const inv = addInvoice(buildPayload(), company.invoicePrefix);
      draftIdRef.current = inv.id;
      // Link jobs to this invoice
      lines.forEach((l) => l.jobId && updateJob(l.jobId, { invoiceId: inv.id }));
    }
    return draftIdRef.current;
  }, [lines, clientId, buildPayload, addInvoice, updateInvoice, updateJob, company.invoicePrefix]);

  // Auto-save draft every 30s while open
  useEffect(() => {
    if (!open || !prefs.autoSaveDrafts) return;
    const t = setInterval(() => {
      if (saveDraft()) toast('Draft auto-saved', { type: 'info' });
    }, AUTOSAVE_INTERVAL_MS);
    return () => clearInterval(t);
  }, [open, prefs.autoSaveDrafts, saveDraft, toast]);

  const setLine = (id, patch) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const addCustomLine = () =>
    setLines((ls) => [
      ...ls,
      { id: generateId(), description: '', date: todayStr(), startTime: '', endTime: '', qty: 1, rate: 0 },
    ]);

  const addServiceLine = (sv) => {
    setLines((ls) => [
      ...ls,
      { id: generateId(), description: sv.name, date: todayStr(), startTime: '', endTime: '', qty: 1, rate: sv.rate },
    ]);
    setShowServices(false);
  };

  const addJobLines = (selectedJobs) => {
    setLines((ls) => [...ls, ...selectedJobs.map((j) => lineFromJob(j, services))]);
    setShowJobs(false);
  };

  const uninvoicedJobs = jobs.filter(
    (j) =>
      j.clientId === clientId &&
      j.status === 'completed' &&
      !j.invoiceId &&
      !lines.some((l) => l.jobId === j.id)
  );

  const matchedClients = clientQuery
    ? clients.filter((c) => c.name.toLowerCase().includes(clientQuery.toLowerCase()))
    : clients;

  const save = () => {
    const id = saveDraft();
    if (!id) {
      toast('Add a client or line items first', { type: 'error' });
      return;
    }
    toast('Invoice saved as draft', { type: 'success' });
    onClose();
    navigate(`/invoices/${id}`);
  };

  return (
    <Modal open={open} onClose={onClose} title={invoice ? `Edit ${invoice.id}` : 'New Invoice'} wide>
      <div className="space-y-4">
        <div className="relative">
          <Input
            id="inv-client"
            label="Client"
            placeholder="Search clients…"
            value={clientQuery}
            onChange={(e) => {
              setClientQuery(e.target.value);
              setClientId('');
            }}
            autoComplete="off"
          />
          {clientQuery && !clientId && matchedClients.length > 0 && (
            <ul className="card absolute z-10 mt-1 max-h-48 w-full overflow-y-auto p-1 shadow-lg">
              {matchedClients.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setClientId(c.id);
                      setClientQuery(c.name);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-bg-alt"
                  >
                    <span>{c.emoji}</span>
                    <span className="font-medium">{c.name}</span>
                    <span className="truncate text-[12px] text-txt-muted">{c.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input id="inv-date" label="Issue Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input id="inv-due" label="Due Date" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="label-text">Line Items</span>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" className="min-h-[36px] px-3 py-1 text-[13px]" onClick={() => setShowServices((v) => !v)}>
                <Tag size={14} strokeWidth={1.5} /> From Services
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="min-h-[36px] px-3 py-1 text-[13px]"
                onClick={() => setShowJobs((v) => !v)}
                disabled={!clientId}
                title={clientId ? '' : 'Select a client first'}
              >
                <Briefcase size={14} strokeWidth={1.5} /> From Jobs
              </Button>
              <Button type="button" variant="secondary" className="min-h-[36px] px-3 py-1 text-[13px]" onClick={addCustomLine}>
                <Plus size={14} strokeWidth={1.5} /> Custom
              </Button>
            </div>
          </div>

          {showServices && (
            <div className="card mb-3 grid grid-cols-2 gap-1 p-2 sm:grid-cols-3">
              {services.map((sv) => (
                <button key={sv.id} type="button" onClick={() => addServiceLine(sv)} className="rounded-lg px-3 py-2 text-left text-[13px] hover:bg-bg-alt">
                  {sv.emoji} {sv.name}
                  <span className="block font-mono text-[12px] text-txt-muted">{fmt(sv.rate)}</span>
                </button>
              ))}
            </div>
          )}

          {showJobs && (
            <div className="card mb-3 p-2">
              {uninvoicedJobs.length === 0 ? (
                <p className="px-3 py-4 text-center text-[13px] text-txt-muted">
                  No completed, uninvoiced jobs for this client.
                </p>
              ) : (
                <>
                  {uninvoicedJobs.map((j) => (
                    <button key={j.id} type="button" onClick={() => addJobLines([j])} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-bg-alt">
                      <span className="font-mono text-txt-muted">{j.date}</span>
                      <span className="font-medium">{j.serviceName}</span>
                      <span className="font-mono text-txt-muted">{j.startTime}–{j.endTime}</span>
                    </button>
                  ))}
                  <Button type="button" variant="ghost" className="mt-1 w-full" onClick={() => addJobLines(uninvoicedJobs)}>
                    Add all {uninvoicedJobs.length}
                  </Button>
                </>
              )}
            </div>
          )}

          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-bdr px-4 py-6 text-center text-[13px] text-txt-muted">
              No line items yet — add from services, jobs, or a custom line.
            </p>
          ) : (
            <div className="space-y-2">
              {lines.map((l) => (
                <div key={l.id} className="card grid grid-cols-12 items-end gap-2 p-3">
                  <Input
                    aria-label="Description"
                    className="col-span-12 sm:col-span-4"
                    placeholder="Description"
                    value={l.description}
                    onChange={(e) => setLine(l.id, { description: e.target.value })}
                  />
                  <Input aria-label="Date" className="col-span-4 sm:col-span-2" type="date" value={l.date || ''} onChange={(e) => setLine(l.id, { date: e.target.value })} />
                  <Input aria-label="Start time" className="col-span-4 sm:col-span-1" type="time" value={l.startTime || ''} onChange={(e) => setLine(l.id, { startTime: e.target.value })} />
                  <Input aria-label="End time" className="col-span-4 sm:col-span-1" type="time" value={l.endTime || ''} onChange={(e) => setLine(l.id, { endTime: e.target.value })} />
                  <Input aria-label="Quantity" className="col-span-3 sm:col-span-1" type="number" min="0" step="0.5" value={l.qty} onChange={(e) => setLine(l.id, { qty: e.target.value })} />
                  <Input aria-label="Rate" className="col-span-4 sm:col-span-2" type="number" min="0" step="0.01" value={l.rate} onChange={(e) => setLine(l.id, { rate: e.target.value })} />
                  <div className="col-span-5 flex items-center justify-end gap-2 sm:col-span-1">
                    <span className="font-mono text-[13px] font-semibold">
                      {fmt((Number(l.qty) || 0) * (Number(l.rate) || 0))}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove line"
                      onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}
                      className="rounded-lg p-1.5 text-txt-muted hover:text-[#991B1B]"
                    >
                      <Trash2 size={15} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-[14px]">
            <input type="checkbox" checked={vatOn} onChange={(e) => setVatOn(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
            VAT
          </label>
          {vatOn && (
            <Input aria-label="VAT rate %" type="number" min="0" max="100" value={vatRate} onChange={(e) => setVatRate(e.target.value)} className="w-24" />
          )}
          <div className="ml-auto text-right">
            <div className="text-[13px] text-txt-secondary">
              Subtotal: <span className="font-mono">{fmt(totals.sub)}</span>
            </div>
            {vatOn && (
              <div className="text-[13px] text-txt-secondary">
                VAT ({vatRate}%): <span className="font-mono">{fmt(totals.vatAmt)}</span>
              </div>
            )}
            <div className="text-[18px] font-bold">
              Total: <span className="font-mono">{fmt(totals.total)}</span>
            </div>
          </div>
        </div>

        <Textarea id="inv-notes" label="Notes / Payment details" value={notes} onChange={(e) => setNotes(e.target.value)} />

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save Draft</Button>
        </div>
      </div>
    </Modal>
  );
}
InvoiceBuilderModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  invoice: PropTypes.object,
};

/** Build a line item from a job, looking up the service rate. */
function lineFromJob(job, services) {
  const sv = services.find((s) => s.id === job.serviceId);
  return {
    id: generateId(),
    description: job.serviceName,
    date: job.date,
    startTime: job.startTime,
    endTime: job.endTime,
    qty: 1,
    rate: sv?.rate || 0,
    jobId: job.id,
  };
}
