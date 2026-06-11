import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Play, Pencil, Trash2, FileStack } from 'lucide-react';
import PropTypes from 'prop-types';
import { PageHeader, Button, Card, EmptyState, Modal, Input, Select } from '../../components/ui';
import {
  useTemplateStore,
  useClientStore,
  useServiceStore,
  useJobStore,
  useInvoiceStore,
  useCompanyStore,
  useUIStore,
} from '../../store';
import { useUndoableDelete } from '../../hooks/useUndoableDelete';
import { todayStr, formatDate, generateId } from '../../utils';
import { FREQUENCIES } from '../../constants';

export function TemplatesPage() {
  const templates = useTemplateStore((s) => s.templates);
  const removeTemplate = useTemplateStore((s) => s.removeTemplate);
  const restoreTemplate = useTemplateStore((s) => s.restoreTemplate);
  const prefs = useCompanyStore((s) => s.preferences);
  const undoDelete = useUndoableDelete();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [applying, setApplying] = useState(null);
  const [bulkInvoicing, setBulkInvoicing] = useState(null);

  return (
    <div>
      <PageHeader title="Templates">
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={16} strokeWidth={1.5} /> New Template
        </Button>
      </PageHeader>

      {templates.length === 0 ? (
        <EmptyState
          headline="No templates yet"
          sub="Templates define reusable job patterns — client, service, time, and recurrence."
          actionLabel="Create a Template"
          onAction={() => setFormOpen(true)}
          icon="🔁"
        />
      ) : (
        <Card className="divide-y divide-bdr p-0">
          {templates.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{t.name || `${t.serviceName} — ${t.clientName}`}</div>
                <div className="text-[13px] text-txt-secondary">
                  {t.clientName} · {t.serviceName} ·{' '}
                  <span className="font-mono">{t.startTime}–{t.endTime}</span> ·{' '}
                  <span className="capitalize">{t.frequency}</span>
                </div>
                <div className="text-[12px] text-txt-muted">
                  Last applied: {t.lastAppliedAt ? formatDate(t.lastAppliedAt.slice(0, 10), prefs.dateFormat) : 'never'}
                </div>
              </div>
              <Button variant="secondary" className="min-h-[36px] px-3 text-[13px]" onClick={() => setApplying(t)}>
                <Play size={14} strokeWidth={1.5} /> Apply
              </Button>
              <Button variant="secondary" className="min-h-[36px] px-3 text-[13px]" onClick={() => setBulkInvoicing(t)}>
                <FileStack size={14} strokeWidth={1.5} /> Bulk Invoice
              </Button>
              <button aria-label="Edit template" onClick={() => { setEditing(t); setFormOpen(true); }} className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-txt-primary">
                <Pencil size={16} strokeWidth={1.5} />
              </button>
              <button
                aria-label="Delete template"
                onClick={() => undoDelete(t, () => removeTemplate(t.id), restoreTemplate, 'Template deleted')}
                className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-[#991B1B]"
              >
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </Card>
      )}

      <TemplateFormModal open={formOpen} onClose={() => setFormOpen(false)} template={editing} />
      <ApplyDialog template={applying} onClose={() => setApplying(null)} />
      <BulkInvoiceDialog template={bulkInvoicing} onClose={() => setBulkInvoicing(null)} />
    </div>
  );
}

function TemplateFormModal({ open, onClose, template }) {
  const clients = useClientStore((s) => s.clients);
  const services = useServiceStore((s) => s.services.filter((sv) => sv.isActive));
  const addTemplate = useTemplateStore((s) => s.addTemplate);
  const updateTemplate = useTemplateStore((s) => s.updateTemplate);
  const toast = useUIStore((s) => s.toast);

  const empty = { name: '', clientId: '', serviceId: '', startTime: '09:00', endTime: '10:00', frequency: 'weekly' };
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (open) setForm(template ? { ...template } : empty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, template]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === form.clientId);
    const service = services.find((sv) => sv.id === form.serviceId);
    if (!client || !service) return;
    const payload = { ...form, clientName: client.name, serviceName: service.name };
    if (template) {
      updateTemplate(template.id, payload);
      toast('Template updated', { type: 'success' });
    } else {
      addTemplate(payload);
      toast('Template created', { type: 'success' });
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={template ? 'Edit Template' : 'New Template'}>
      <form onSubmit={submit} className="space-y-4">
        <Input id="tpl-name" label="Name" placeholder="e.g. Max's morning walk" value={form.name} onChange={(e) => setField('name', e.target.value)} />
        <Select
          id="tpl-client"
          label="Client *"
          required
          value={form.clientId}
          onChange={(e) => setField('clientId', e.target.value)}
          options={[{ value: '', label: 'Select client…' }, ...clients.map((c) => ({ value: c.id, label: c.name }))]}
        />
        <Select
          id="tpl-service"
          label="Service *"
          required
          value={form.serviceId}
          onChange={(e) => setField('serviceId', e.target.value)}
          options={[{ value: '', label: 'Select service…' }, ...services.map((sv) => ({ value: sv.id, label: sv.name }))]}
        />
        <div className="grid grid-cols-3 gap-3">
          <Input id="tpl-start" label="Start" type="time" value={form.startTime} onChange={(e) => setField('startTime', e.target.value)} />
          <Input id="tpl-end" label="End" type="time" value={form.endTime} onChange={(e) => setField('endTime', e.target.value)} />
          <Select
            id="tpl-freq"
            label="Frequency"
            value={form.frequency}
            onChange={(e) => setField('frequency', e.target.value)}
            options={FREQUENCIES.map((f) => ({ value: f.value, label: f.label }))}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">{template ? 'Save Changes' : 'Create Template'}</Button>
        </div>
      </form>
    </Modal>
  );
}
TemplateFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  template: PropTypes.object,
};

function ApplyDialog({ template, onClose }) {
  const generateJobs = useTemplateStore((s) => s.generateJobs);
  const addJobs = useJobStore((s) => s.addJobs);
  const toast = useUIStore((s) => s.toast);
  const [startDate, setStartDate] = useState(todayStr());
  const [count, setCount] = useState(4);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  useEffect(() => {
    if (template) {
      setStartDate(todayStr());
      setCount(FREQUENCIES.find((f) => f.value === template.frequency)?.defaultCount || 4);
      setStartTime(template.startTime);
      setEndTime(template.endTime);
    }
  }, [template]);

  const apply = (e) => {
    e.preventDefault();
    const payloads = generateJobs(template.id, { startDate, count: Number(count) || 1, startTime, endTime });
    addJobs(payloads);
    toast(`${payloads.length} job(s) scheduled from template`, { type: 'success' });
    onClose();
  };

  return (
    <Modal open={Boolean(template)} onClose={onClose} title={`Apply: ${template?.name || template?.serviceName || ''}`}>
      <form onSubmit={apply} className="space-y-4">
        <Input id="apply-start" label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <Input id="apply-count" label="Number of occurrences" type="number" min="1" max="60" value={count} onChange={(e) => setCount(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input id="apply-stime" label="Start time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          <Input id="apply-etime" label="End time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Generate Jobs</Button>
        </div>
      </form>
    </Modal>
  );
}
ApplyDialog.propTypes = { template: PropTypes.object, onClose: PropTypes.func.isRequired };

/** Bulk invoice: one invoice containing all completed jobs from this template in a date range. */
function BulkInvoiceDialog({ template, onClose }) {
  const jobs = useJobStore((s) => s.jobs);
  const updateJob = useJobStore((s) => s.updateJob);
  const services = useServiceStore((s) => s.services);
  const addInvoice = useInvoiceStore((s) => s.addInvoice);
  const company = useCompanyStore((s) => s.company);
  const clients = useClientStore((s) => s.clients);
  const toast = useUIStore((s) => s.toast);
  const navigate = useNavigate();
  const [from, setFrom] = useState(todayStr().slice(0, 8) + '01');
  const [to, setTo] = useState(todayStr());

  const eligible = template
    ? jobs.filter(
        (j) => j.templateId === template.id && j.status === 'completed' && !j.invoiceId && j.date >= from && j.date <= to
      )
    : [];

  const create = (e) => {
    e.preventDefault();
    if (!eligible.length) return;
    const client = clients.find((c) => c.id === template.clientId);
    const sv = services.find((s) => s.id === template.serviceId);
    const inv = addInvoice(
      {
        clientId: template.clientId,
        clientName: template.clientName,
        clientEmail: client?.email || '',
        clientAddress: client?.address || '',
        vatRate: company.defaultVatRate || 0,
        lines: eligible.map((j) => ({
          id: generateId(),
          description: j.serviceName,
          date: j.date,
          startTime: j.startTime,
          endTime: j.endTime,
          qty: 1,
          rate: sv?.rate || 0,
          jobId: j.id,
        })),
      },
      company.invoicePrefix
    );
    eligible.forEach((j) => updateJob(j.id, { invoiceId: inv.id }));
    toast(`Invoice created with ${eligible.length} job(s)`, { type: 'success' });
    onClose();
    navigate(`/invoices/${inv.id}`);
  };

  return (
    <Modal open={Boolean(template)} onClose={onClose} title="Bulk Invoice from Template">
      <form onSubmit={create} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input id="bulk-from" label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input id="bulk-to" label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <p className="text-[13px] text-txt-secondary">
          {eligible.length} completed, uninvoiced job(s) from this template in range.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!eligible.length}>Create Invoice</Button>
        </div>
      </form>
    </Modal>
  );
}
BulkInvoiceDialog.propTypes = { template: PropTypes.object, onClose: PropTypes.func.isRequired };
