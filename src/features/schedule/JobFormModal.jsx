import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Modal, Input, Button, Select, Textarea } from '../../components/ui';
import { useClientStore, useServiceStore, useJobStore, useUIStore } from '../../store';
import { todayStr } from '../../utils';
import { JOB_STATUS, FREQUENCIES } from '../../constants';

export function JobFormModal({ open, onClose, job = null, presetClientId = '' }) {
  const clients = useClientStore((s) => s.clients);
  const services = useServiceStore((s) => s.services.filter((sv) => sv.isActive));
  const addJob = useJobStore((s) => s.addJob);
  const updateJob = useJobStore((s) => s.updateJob);
  const toast = useUIStore((s) => s.toast);

  const empty = {
    clientId: presetClientId,
    serviceId: '',
    date: todayStr(),
    startTime: '09:00',
    endTime: '10:00',
    status: JOB_STATUS.SCHEDULED,
    notes: '',
    recurring: false,
    recurrFreq: 'weekly',
  };
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (open) setForm(job ? { ...job } : { ...empty, clientId: presetClientId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, job, presetClientId]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === form.clientId);
    const service = services.find((sv) => sv.id === form.serviceId);
    if (!client || !service) return;
    const payload = {
      ...form,
      clientName: client.name,
      serviceName: service.name,
    };
    if (job) {
      updateJob(job.id, payload);
      toast('Job updated', { type: 'success' });
    } else {
      addJob(payload);
      toast('Job scheduled', { type: 'success' });
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={job ? 'Edit Job' : 'Schedule Job'}>
      <form onSubmit={submit} className="space-y-4">
        <Select
          id="job-client"
          label="Client *"
          required
          value={form.clientId}
          onChange={(e) => setField('clientId', e.target.value)}
          options={[
            { value: '', label: 'Select client…' },
            ...clients.map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` })),
          ]}
        />
        <Select
          id="job-service"
          label="Service *"
          required
          value={form.serviceId}
          onChange={(e) => setField('serviceId', e.target.value)}
          options={[
            { value: '', label: 'Select service…' },
            ...services.map((sv) => ({ value: sv.id, label: `${sv.emoji} ${sv.name}` })),
          ]}
        />
        <div className="grid grid-cols-3 gap-3">
          <Input
            id="job-date"
            label="Date"
            type="date"
            required
            value={form.date}
            onChange={(e) => setField('date', e.target.value)}
          />
          <Input
            id="job-start"
            label="Start"
            type="time"
            required
            value={form.startTime}
            onChange={(e) => setField('startTime', e.target.value)}
          />
          <Input
            id="job-end"
            label="End"
            type="time"
            required
            value={form.endTime}
            onChange={(e) => setField('endTime', e.target.value)}
          />
        </div>
        {job && (
          <Select
            id="job-status"
            label="Status"
            value={form.status}
            onChange={(e) => setField('status', e.target.value)}
            options={Object.values(JOB_STATUS).map((st) => ({ value: st, label: st }))}
          />
        )}
        <Textarea
          id="job-notes"
          label="Notes"
          value={form.notes}
          onChange={(e) => setField('notes', e.target.value)}
        />
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={form.recurring}
              onChange={(e) => setField('recurring', e.target.checked)}
              className="h-4 w-4 accent-[rgb(var(--accent))]"
            />
            Recurring
          </label>
          {form.recurring && (
            <Select
              aria-label="Recurrence frequency"
              value={form.recurrFreq}
              onChange={(e) => setField('recurrFreq', e.target.value)}
              options={FREQUENCIES.map((f) => ({ value: f.value, label: f.label }))}
              className="w-36"
            />
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{job ? 'Save Changes' : 'Schedule'}</Button>
        </div>
      </form>
    </Modal>
  );
}
JobFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  job: PropTypes.object,
  presetClientId: PropTypes.string,
};
