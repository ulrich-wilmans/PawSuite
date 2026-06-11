import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Plus, Trash2 } from 'lucide-react';
import { Modal, Input, Button, Textarea } from '../../components/ui';
import { useClientStore, useUIStore } from '../../store';

const EMOJIS = ['🐾', '🐕', '🐈', '🐇', '🦜', '🐹', '🐢', '🐠'];

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  address: '',
  emoji: '🐾',
  tags: '',
  pets: [],
};

export function ClientFormModal({ open, onClose, client = null }) {
  const addClient = useClientStore((s) => s.addClient);
  const updateClient = useClientStore((s) => s.updateClient);
  const toast = useUIStore((s) => s.toast);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (open) {
      setForm(
        client
          ? { ...client, tags: (client.tags || []).join(', '), pets: client.pets || [] }
          : EMPTY
      );
    }
  }, [open, client]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setPet = (i, k, v) =>
    setForm((f) => ({
      ...f,
      pets: f.pets.map((p, idx) => (idx === i ? { ...p, [k]: v } : p)),
    }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      ...form,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };
    if (client) {
      updateClient(client.id, payload);
      toast('Client updated', { type: 'success' });
    } else {
      addClient(payload);
      toast('Client added', { type: 'success' });
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={client ? 'Edit Client' : 'New Client'}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <span className="label-text mb-1.5 block">Avatar</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar emoji">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={form.emoji === e}
                onClick={() => setField('emoji', e)}
                className={`flex h-11 w-11 items-center justify-center rounded-lg border text-xl ${
                  form.emoji === e ? 'border-accent bg-accent-light' : 'border-bdr bg-bg-alt'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
        <Input
          id="client-name"
          label="Name *"
          required
          value={form.name}
          onChange={(e) => setField('name', e.target.value)}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="client-email"
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setField('email', e.target.value)}
          />
          <Input
            id="client-phone"
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={(e) => setField('phone', e.target.value)}
          />
        </div>
        <Textarea
          id="client-address"
          label="Address (used for Timeline matching)"
          value={form.address}
          onChange={(e) => setField('address', e.target.value)}
        />
        <Input
          id="client-tags"
          label="Tags (comma-separated)"
          placeholder="monthly, overnight-ok"
          value={form.tags}
          onChange={(e) => setField('tags', e.target.value)}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label-text">Pets</span>
            <button
              type="button"
              onClick={() =>
                setForm((f) => ({ ...f, pets: [...f.pets, { name: '', breed: '', notes: '' }] }))
              }
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent"
            >
              <Plus size={14} strokeWidth={1.5} /> Add pet
            </button>
          </div>
          {form.pets.map((p, i) => (
            <div key={i} className="mb-2 flex gap-2">
              <input
                aria-label={`Pet ${i + 1} name`}
                className="input-base"
                placeholder="Name"
                value={p.name}
                onChange={(e) => setPet(i, 'name', e.target.value)}
              />
              <input
                aria-label={`Pet ${i + 1} breed`}
                className="input-base"
                placeholder="Breed"
                value={p.breed}
                onChange={(e) => setPet(i, 'breed', e.target.value)}
              />
              <button
                type="button"
                aria-label={`Remove pet ${i + 1}`}
                onClick={() => setForm((f) => ({ ...f, pets: f.pets.filter((_, x) => x !== i) }))}
                className="shrink-0 rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-[#991B1B]"
              >
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{client ? 'Save Changes' : 'Add Client'}</Button>
        </div>
      </form>
    </Modal>
  );
}
ClientFormModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  client: PropTypes.object,
};
