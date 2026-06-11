import { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, FilePlus2, CalendarPlus, MapPin, Settings, BarChart3 } from 'lucide-react';
import { useClientStore, useInvoiceStore, useJobStore, useServiceStore, useUIStore } from '../../store';

const ACTIONS = [
  { label: 'New invoice', to: '/invoices?new=1', icon: FilePlus2 },
  { label: 'New job', to: '/schedule?new=1', icon: CalendarPlus },
  { label: 'Import timeline', to: '/timeline', icon: MapPin },
  { label: 'Go to settings', to: '/settings', icon: Settings },
  { label: 'Go to analytics', to: '/analytics', icon: BarChart3 },
];

const RECENTS_KEY = 'pawsuite-recents';

export function pushRecent(item) {
  try {
    const recents = JSON.parse(sessionStorage.getItem(RECENTS_KEY) || '[]');
    const next = [item, ...recents.filter((r) => r.to !== item.to)].slice(0, 5);
    sessionStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  } catch {
    /* non-critical */
  }
}

export function CommandPalette() {
  const open = useUIStore((s) => s.paletteOpen);
  const setOpen = useUIStore((s) => s.setPaletteOpen);
  const clients = useClientStore((s) => s.clients);
  const invoices = useInvoiceStore((s) => s.invoices);
  const jobs = useJobStore((s) => s.jobs);
  const services = useServiceStore((s) => s.services);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) {
      let recents = [];
      try {
        recents = JSON.parse(sessionStorage.getItem(RECENTS_KEY) || '[]');
      } catch {
        /* ignore */
      }
      return [
        ...recents.map((r) => ({ ...r, group: 'Recent' })),
        ...ACTIONS.map((a) => ({ ...a, group: 'Actions' })),
      ];
    }
    const out = [];
    ACTIONS.filter((a) => a.label.toLowerCase().includes(q)).forEach((a) =>
      out.push({ ...a, group: 'Actions' })
    );
    clients
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((c) =>
        out.push({ label: `${c.emoji} ${c.name}`, to: `/clients/${c.id}`, group: 'Clients' })
      );
    invoices
      .filter(
        (i) => i.id.toLowerCase().includes(q) || (i.clientName || '').toLowerCase().includes(q)
      )
      .slice(0, 5)
      .forEach((i) =>
        out.push({ label: `${i.id} — ${i.clientName}`, to: `/invoices/${i.id}`, group: 'Invoices' })
      );
    jobs
      .filter(
        (j) =>
          (j.clientName || '').toLowerCase().includes(q) ||
          (j.serviceName || '').toLowerCase().includes(q) ||
          (j.notes || '').toLowerCase().includes(q)
      )
      .slice(0, 5)
      .forEach((j) =>
        out.push({
          label: `${j.serviceName} · ${j.clientName} · ${j.date}`,
          to: `/schedule?date=${j.date}`,
          group: 'Jobs',
        })
      );
    services
      .filter((sv) => sv.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((sv) => out.push({ label: `${sv.emoji} ${sv.name}`, to: '/services', group: 'Services' }));
    return out;
  }, [query, clients, invoices, jobs, services]);

  const go = (item) => {
    pushRecent({ label: item.label, to: item.to });
    setOpen(false);
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected((s) => Math.min(s + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected((s) => Math.max(s - 1, 0));
    } else if (e.key === 'Enter' && results[selected]) {
      go(results[selected]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="card w-full max-w-xl overflow-hidden p-0"
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 border-b border-bdr px-4 py-3">
              <Search size={18} strokeWidth={1.5} className="text-txt-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Search clients, invoices, jobs… or run an action"
                aria-label="Search"
                className="w-full bg-transparent text-[14px] outline-none placeholder:text-txt-muted"
              />
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
              {results.length === 0 && (
                <li className="px-3 py-6 text-center text-[13px] text-txt-muted">No results</li>
              )}
              {results.map((r, i) => {
                const Icon = r.icon;
                const showGroup = i === 0 || results[i - 1].group !== r.group;
                return (
                  <li key={`${r.to}-${i}`}>
                    {showGroup && <div className="label-text px-3 pb-1 pt-2">{r.group}</div>}
                    <button
                      role="option"
                      aria-selected={i === selected}
                      onMouseEnter={() => setSelected(i)}
                      onClick={() => go(r)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[14px] ${
                        i === selected ? 'bg-accent-light text-accent' : ''
                      }`}
                    >
                      {Icon && <Icon size={16} strokeWidth={1.5} />}
                      {r.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

