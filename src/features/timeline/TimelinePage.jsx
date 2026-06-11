import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, ChevronRight, ChevronLeft, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { PageHeader, Card, Button, Select } from '../../components/ui';
import {
  useClientStore,
  useJobStore,
  useInvoiceStore,
  useServiceStore,
  useCompanyStore,
  useUIStore,
} from '../../store';
import { addressMatches, generateId } from '../../utils';
import { TIMELINE_MIN_DURATION_DEFAULT } from '../../constants';

const STEPS = ['Instructions', 'Import', 'Review', 'Generate'];

/** Parse Google Takeout timeline JSON — supports semantic timelineObjects and legacy locations. */
export function parseTimeline(json) {
  const visits = [];
  if (Array.isArray(json.timelineObjects)) {
    json.timelineObjects.forEach((obj) => {
      const pv = obj.placeVisit;
      if (!pv) return;
      const start = pv.duration?.startTimestamp || pv.duration?.startTimestampMs;
      const end = pv.duration?.endTimestamp || pv.duration?.endTimestampMs;
      const startD = start ? new Date(isNaN(start) ? start : Number(start)) : null;
      const endD = end ? new Date(isNaN(end) ? end : Number(end)) : null;
      if (!startD || isNaN(startD)) return;
      visits.push({
        id: generateId(),
        placeName: pv.location?.name || 'Unknown place',
        address: pv.location?.address || '',
        date: format(startD, 'yyyy-MM-dd'),
        arrival: format(startD, 'HH:mm'),
        departure: endD && !isNaN(endD) ? format(endD, 'HH:mm') : '',
        durationMinutes: endD && !isNaN(endD) ? Math.round((endD - startD) / 60000) : 0,
      });
    });
  } else if (Array.isArray(json.locations)) {
    // Legacy format: cluster consecutive points at the same coordinates into visits
    let current = null;
    json.locations.forEach((loc) => {
      const ts = loc.timestamp
        ? new Date(loc.timestamp)
        : loc.timestampMs
          ? new Date(Number(loc.timestampMs))
          : null;
      if (!ts || isNaN(ts)) return;
      const key = `${Math.round(loc.latitudeE7 / 1e4)},${Math.round(loc.longitudeE7 / 1e4)}`;
      if (current && current.key === key) {
        current.end = ts;
      } else {
        if (current) pushLegacy(visits, current);
        current = { key, start: ts, end: ts, lat: loc.latitudeE7 / 1e7, lng: loc.longitudeE7 / 1e7 };
      }
    });
    if (current) pushLegacy(visits, current);
  }
  return visits;
}

function pushLegacy(visits, c) {
  const durationMinutes = Math.round((c.end - c.start) / 60000);
  if (durationMinutes < 1) return;
  visits.push({
    id: generateId(),
    placeName: `Location ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`,
    address: `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`,
    date: format(c.start, 'yyyy-MM-dd'),
    arrival: format(c.start, 'HH:mm'),
    departure: format(c.end, 'HH:mm'),
    durationMinutes,
  });
}

export function TimelinePage() {
  const navigate = useNavigate();
  const clients = useClientStore((s) => s.clients);
  const jobs = useJobStore((s) => s.jobs);
  const addJobs = useJobStore((s) => s.addJobs);
  const invoices = useInvoiceStore((s) => s.invoices);
  const updateInvoice = useInvoiceStore((s) => s.updateInvoice);
  const addInvoice = useInvoiceStore((s) => s.addInvoice);
  const services = useServiceStore((s) => s.services.filter((sv) => sv.isActive));
  const company = useCompanyStore((s) => s.company);
  const toast = useUIStore((s) => s.toast);

  const [step, setStep] = useState(0);
  const [pasted, setPasted] = useState('');
  const [visits, setVisits] = useState([]);
  const [minDuration, setMinDuration] = useState(TIMELINE_MIN_DURATION_DEFAULT);
  const [selected, setSelected] = useState(new Set());
  const [assignments, setAssignments] = useState({}); // visitId -> clientId
  const [target, setTarget] = useState('jobs'); // jobs | new-invoice | existing-draft
  const [draftId, setDraftId] = useState('');
  const [serviceId, setServiceId] = useState('');

  const drafts = invoices.filter((i) => i.status === 'draft');

  const loadJson = (text) => {
    try {
      const parsed = parseTimeline(JSON.parse(text));
      if (!parsed.length) {
        toast('No place visits found in this file', { type: 'error' });
        return;
      }
      // Smart matching: pre-assign and pre-select visits whose address matches a client
      const nextAssign = {};
      const nextSel = new Set();
      parsed.forEach((v) => {
        const match = clients.find(
          (c) => c.address && (addressMatches(v.address, c.address) || addressMatches(v.placeName, c.address))
        );
        if (match) {
          nextAssign[v.id] = match.id;
          nextSel.add(v.id);
        }
      });
      setVisits(parsed);
      setAssignments(nextAssign);
      setSelected(nextSel);
      setStep(2);
      toast(`${parsed.length} visits parsed, ${nextSel.size} matched to clients`, { type: 'success' });
    } catch {
      toast('Invalid JSON — check the file and try again', { type: 'error' });
    }
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => loadJson(reader.result);
    reader.readAsText(file);
    e.target.value = '';
  };

  const visible = useMemo(
    () => visits.filter((v) => v.durationMinutes >= minDuration),
    [visits, minDuration]
  );

  const isDuplicate = (v) => {
    const clientId = assignments[v.id];
    return (
      jobs.some((j) => j.date === v.date && j.clientId === clientId && clientId) ||
      invoices.some((i) => (i.lines || []).some((l) => l.date === v.date && i.clientId === clientId && clientId))
    );
  };

  const generate = () => {
    const chosen = visible.filter((v) => selected.has(v.id) && assignments[v.id]);
    if (!chosen.length) {
      toast('Select at least one visit with an assigned client', { type: 'error' });
      return;
    }
    const dupes = chosen.filter(isDuplicate);
    if (dupes.length && !window.confirm(`${dupes.length} visit(s) look like duplicates of existing jobs or invoice lines. Add anyway?`)) {
      return;
    }
    const sv = services.find((s) => s.id === serviceId) || services[0];

    if (target === 'jobs') {
      addJobs(
        chosen.map((v) => {
          const client = clients.find((c) => c.id === assignments[v.id]);
          return {
            clientId: client.id,
            clientName: client.name,
            serviceId: sv?.id || '',
            serviceName: sv?.name || 'Visit',
            date: v.date,
            startTime: v.arrival,
            endTime: v.departure || v.arrival,
            notes: `Imported from Timeline: ${v.placeName}`,
          };
        })
      );
      toast(`${chosen.length} job(s) created`, { type: 'success' });
      navigate('/schedule');
      return;
    }

    const lines = chosen.map((v) => ({
      id: generateId(),
      description: `${sv?.name || 'Visit'} — ${v.placeName}`,
      date: v.date,
      startTime: v.arrival,
      endTime: v.departure || '',
      qty: 1,
      rate: sv?.rate || 0,
    }));

    if (target === 'existing-draft' && draftId) {
      const draft = invoices.find((i) => i.id === draftId);
      updateInvoice(draftId, { lines: [...(draft?.lines || []), ...lines] });
      toast(`${lines.length} line(s) added to ${draftId}`, { type: 'success' });
      navigate(`/invoices/${draftId}`);
    } else {
      const first = clients.find((c) => c.id === assignments[chosen[0].id]);
      const inv = addInvoice(
        {
          clientId: first?.id || '',
          clientName: first?.name || '',
          clientEmail: first?.email || '',
          clientAddress: first?.address || '',
          vatRate: company.defaultVatRate || 0,
          lines,
        },
        company.invoicePrefix
      );
      toast(`Invoice ${inv.id} created with ${lines.length} line(s)`, { type: 'success' });
      navigate(`/invoices/${inv.id}`);
    }
  };

  return (
    <div>
      <PageHeader title="Timeline Importer" />

      <div className="mb-6 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold ${
                i <= step ? 'bg-accent text-white dark:text-bg-primary' : 'bg-bg-alt text-txt-muted'
              }`}
            >
              {i + 1}
            </span>
            <span className={`text-[13px] font-medium ${i <= step ? 'text-txt-primary' : 'text-txt-muted'}`}>{s}</span>
            {i < STEPS.length - 1 && <ChevronRight size={14} className="text-txt-muted" />}
          </div>
        ))}
      </div>

      {step === 0 && (
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">How to export your Google Maps Timeline</h2>
          <ol className="list-decimal space-y-2 pl-5 text-[14px] text-txt-secondary">
            <li>Open <span className="font-semibold">Google Takeout</span> (takeout.google.com) and sign in.</li>
            <li>Deselect all, then select only <span className="font-semibold">Location History (Timeline)</span>.</li>
            <li>Choose JSON format and export. Download and unzip the archive.</li>
            <li>Find the <span className="font-mono text-[13px]">Semantic Location History</span> folder and pick a monthly JSON file.</li>
            <li>Upload that file in the next step (or paste its contents).</li>
          </ol>
          <div className="mt-4 rounded-lg bg-bg-alt p-6 text-center text-[13px] text-txt-muted">
            [ Screenshots placeholder — visual guide coming soon ]
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={() => setStep(1)}>
              Next <ChevronRight size={15} strokeWidth={1.5} />
            </Button>
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Import your Timeline JSON</h2>
          <label className="mb-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-bdr p-8 text-center hover:border-accent">
            <Upload size={24} strokeWidth={1.5} className="text-accent" />
            <span className="font-semibold">Choose a .json file</span>
            <span className="text-[12px] text-txt-muted">Supports semantic timeline and legacy locations formats</span>
            <input type="file" accept=".json,application/json" onChange={onFile} className="hidden" />
          </label>
          <div className="label-text mb-1.5">Or paste JSON directly</div>
          <textarea
            aria-label="Paste timeline JSON"
            className="input-base min-h-[140px] font-mono text-[12px]"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder='{"timelineObjects": [...]}'
          />
          <div className="mt-4 flex justify-between">
            <Button variant="secondary" onClick={() => setStep(0)}>
              <ChevronLeft size={15} strokeWidth={1.5} /> Back
            </Button>
            <Button onClick={() => loadJson(pasted)} disabled={!pasted.trim()}>
              Parse JSON <ChevronRight size={15} strokeWidth={1.5} />
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Review detected visits</h2>
          <div className="mb-4 flex items-center gap-3">
            <label htmlFor="min-dur" className="label-text">
              Min duration: {minDuration} min
            </label>
            <input
              id="min-dur"
              type="range"
              min="0"
              max="120"
              step="5"
              value={minDuration}
              onChange={(e) => setMinDuration(Number(e.target.value))}
              className="flex-1 accent-[rgb(var(--accent))]"
            />
            <span className="text-[13px] text-txt-muted">{visible.length} of {visits.length} visits</span>
          </div>
          <div className="max-h-[420px] divide-y divide-bdr overflow-y-auto rounded-lg border border-bdr">
            {visible.map((v) => {
              const matched = Boolean(assignments[v.id]);
              const dupe = selected.has(v.id) && isDuplicate(v);
              return (
                <div key={v.id} className={`flex flex-wrap items-center gap-3 px-3 py-2.5 ${matched ? 'bg-accent-light/40' : ''}`}>
                  <input
                    type="checkbox"
                    aria-label={`Select visit to ${v.placeName}`}
                    checked={selected.has(v.id)}
                    onChange={() =>
                      setSelected((s) => {
                        const n = new Set(s);
                        if (n.has(v.id)) n.delete(v.id);
                        else n.add(v.id);
                        return n;
                      })
                    }
                    className="h-4 w-4 accent-[rgb(var(--accent))]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{v.placeName}</div>
                    <div className="truncate text-[12px] text-txt-muted">{v.address}</div>
                  </div>
                  <span className="font-mono text-[12px] text-txt-secondary">
                    {v.date} · {v.arrival}{v.departure && `–${v.departure}`} · {v.durationMinutes}m
                  </span>
                  {dupe && (
                    <span title="Possible duplicate" className="text-[#991B1B] dark:text-[#F87171]">
                      <AlertTriangle size={15} strokeWidth={1.5} />
                    </span>
                  )}
                  <Select
                    aria-label={`Assign client for ${v.placeName}`}
                    value={assignments[v.id] || ''}
                    onChange={(e) => setAssignments((a) => ({ ...a, [v.id]: e.target.value }))}
                    options={[{ value: '', label: 'Assign client…' }, ...clients.map((c) => ({ value: c.id, label: c.name }))]}
                    className="w-44"
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex justify-between">
            <Button variant="secondary" onClick={() => setStep(1)}>
              <ChevronLeft size={15} strokeWidth={1.5} /> Back
            </Button>
            <Button onClick={() => setStep(3)} disabled={selected.size === 0}>
              Next <ChevronRight size={15} strokeWidth={1.5} />
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Generate from {selected.size} selected visit(s)</h2>
          <div className="space-y-4">
            <Select
              id="gen-service"
              label="Service to bill / schedule as"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              options={services.map((sv) => ({ value: sv.id, label: `${sv.emoji} ${sv.name}` }))}
            />
            <fieldset>
              <legend className="label-text mb-2">Destination</legend>
              <div className="space-y-2">
                {[
                  { value: 'jobs', label: 'Create scheduled job records' },
                  { value: 'new-invoice', label: 'Add to a new invoice' },
                  { value: 'existing-draft', label: 'Add to an existing draft invoice' },
                ].map((opt) => (
                  <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-[14px]">
                    <input
                      type="radio"
                      name="target"
                      value={opt.value}
                      checked={target === opt.value}
                      onChange={() => setTarget(opt.value)}
                      className="h-4 w-4 accent-[rgb(var(--accent))]"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {target === 'existing-draft' && (
              <Select
                id="gen-draft"
                label="Draft invoice"
                value={draftId}
                onChange={(e) => setDraftId(e.target.value)}
                options={[{ value: '', label: 'Select draft…' }, ...drafts.map((d) => ({ value: d.id, label: `${d.id} — ${d.clientName}` }))]}
              />
            )}
          </div>
          <div className="mt-4 flex justify-between">
            <Button variant="secondary" onClick={() => setStep(2)}>
              <ChevronLeft size={15} strokeWidth={1.5} /> Back
            </Button>
            <Button onClick={generate} disabled={target === 'existing-draft' && !draftId}>
              Generate
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

