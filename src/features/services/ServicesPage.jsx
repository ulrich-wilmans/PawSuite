import { useEffect, useState } from 'react';
import { Plus, Archive, Pencil } from 'lucide-react';
import PropTypes from 'prop-types';
import { PageHeader, Button, Card, EmptyState, Modal, Input, Select, Textarea } from '../../components/ui';
import { useServiceStore, useCompanyStore, useUIStore } from '../../store';
import { formatCurrency } from '../../utils';
import { SERVICE_UNITS } from '../../constants';

export function ServicesPage() {
  const services = useServiceStore((s) => s.services);
  const updateService = useServiceStore((s) => s.updateService);
  const prefs = useCompanyStore((s) => s.preferences);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  return (
    <div>
      <PageHeader title="Services">
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={16} strokeWidth={1.5} /> New Service
        </Button>
      </PageHeader>

      {services.length === 0 ? (
        <EmptyState
          headline="No services yet"
          sub="Services are your billing primitives — everything invoiced is a service at a rate."
          actionLabel="Add a Service"
          onAction={() => setFormOpen(true)}
          icon="🏷️"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((sv) => (
            <Card key={sv.id} className={sv.isActive ? '' : 'opacity-60'}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-light text-xl">
                  {sv.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{sv.name}</h3>
                  <p className="font-mono text-[13px] text-txt-secondary">
                    {formatCurrency(sv.rate, prefs.locale, prefs.currencySymbol)}{' '}
                    <span className="text-txt-muted">{sv.unit}</span>
                  </p>
                  {sv.description && (
                    <p className="mt-1 text-[13px] text-txt-muted">{sv.description}</p>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-bdr pt-3">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-txt-secondary">
                  <input
                    type="checkbox"
                    checked={sv.isActive}
                    onChange={(e) => updateService(sv.id, { isActive: e.target.checked })}
                    className="h-4 w-4 accent-[rgb(var(--accent))]"
                  />
                  {sv.isActive ? 'Active' : 'Archived'}
                </label>
                <div className="flex gap-1">
                  <button
                    aria-label={`Edit ${sv.name}`}
                    onClick={() => { setEditing(sv); setFormOpen(true); }}
                    className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-txt-primary"
                  >
                    <Pencil size={16} strokeWidth={1.5} />
                  </button>
                  {sv.isActive && (
                    <button
                      aria-label={`Archive ${sv.name}`}
                      onClick={() => updateService(sv.id, { isActive: false })}
                      className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-txt-primary"
                    >
                      <Archive size={16} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ServiceFormModal open={formOpen} onClose={() => setFormOpen(false)} service={editing} />
    </div>
  );
}

const EMPTY = {
  emoji: '🐾',
  name: '',
  description: '',
  rate: 0,
  unit: 'per visit',
  vatApplicable: true,
};

function ServiceFormModal({ open, onClose, service }) {
  const addService = useServiceStore((s) => s.addService);
  const updateService = useServiceStore((s) => s.updateService);
  const toast = useUIStore((s) => s.toast);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (open) setForm(service ? { ...service } : EMPTY);
  }, [open, service]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = { ...form, rate: Number(form.rate) || 0 };
    if (service) {
      updateService(service.id, payload);
      toast('Service updated', { type: 'success' });
    } else {
      addService(payload);
      toast('Service added', { type: 'success' });
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={service ? 'Edit Service' : 'New Service'}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-[80px_1fr] gap-4">
          <Input
            id="sv-emoji"
            label="Emoji"
            value={form.emoji}
            onChange={(e) => setField('emoji', e.target.value)}
          />
          <Input
            id="sv-name"
            label="Name *"
            required
            value={form.name}
            onChange={(e) => setField('name', e.target.value)}
          />
        </div>
        <Textarea
          id="sv-desc"
          label="Description"
          value={form.description}
          onChange={(e) => setField('description', e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            id="sv-rate"
            label="Rate"
            type="number"
            min="0"
            step="0.01"
            value={form.rate}
            onChange={(e) => setField('rate', e.target.value)}
          />
          <Select
            id="sv-unit"
            label="Unit"
            value={form.unit}
            onChange={(e) => setField('unit', e.target.value)}
            options={SERVICE_UNITS.map((u) => ({ value: u, label: u }))}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[14px]">
          <input
            type="checkbox"
            checked={form.vatApplicable}
            onChange={(e) => setField('vatApplicable', e.target.checked)}
            className="h-4 w-4 accent-[rgb(var(--accent))]"
          />
          VAT applicable
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{service ? 'Save Changes' : 'Add Service'}</Button>
        </div>
      </form>
    </Modal>
  );
}
ServiceFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  service: PropTypes.object,
};
