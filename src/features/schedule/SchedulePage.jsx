import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Check, FileText, Pencil, Trash2, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import {
  addDays,
  addWeeks,
  addMonths,
  startOfWeek,
  startOfMonth,
  endOfMonth,
  format,
} from 'date-fns';
import PropTypes from 'prop-types';
import { PageHeader, Button, Card, Badge, EmptyState, Select } from '../../components/ui';
import { JobFormModal } from './JobFormModal';
import { useJobStore, useClientStore, useServiceStore, useCompanyStore, useUIStore } from '../../store';
import { useUndoableDelete } from '../../hooks/useUndoableDelete';
import { formatDuration, todayStr, formatDate } from '../../utils';
import { confettiBurst } from '../../utils/confetti';
import { JOB_STATUS } from '../../constants';

const VIEWS = ['Today', 'Week', 'Month', 'List'];

export function SchedulePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const jobs = useJobStore((s) => s.jobs);
  const prefs = useCompanyStore((s) => s.preferences);
  const isMobile = window.innerWidth <= 768;
  const [view, setView] = useState(isMobile ? 'Today' : 'Week');
  const [anchor, setAnchor] = useState(new Date());
  const [formOpen, setFormOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState(null);
  const [dayFilter, setDayFilter] = useState(params.get('date') || '');

  useEffect(() => {
    if (params.get('new') === '1') {
      setFormOpen(true);
      params.delete('new');
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEdit = (job) => {
    setEditing(job);
    setFormOpen(true);
  };

  return (
    <div>
      <PageHeader title="Schedule">
        <Button variant="secondary" onClick={() => navigate('/timeline')}>
          <MapPin size={15} strokeWidth={1.5} /> Import Timeline
        </Button>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={16} strokeWidth={1.5} /> New Job
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-bdr bg-bg-surface p-1" role="tablist">
          {VIEWS.map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${
                view === v ? 'bg-accent text-white dark:text-bg-primary' : 'text-txt-secondary'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        {(view === 'Week' || view === 'Month') && (
          <div className="flex items-center gap-1">
            <button
              aria-label="Previous"
              onClick={() => setAnchor((a) => (view === 'Week' ? addWeeks(a, -1) : addMonths(a, -1)))}
              className="rounded-lg border border-bdr p-2 hover:bg-bg-alt"
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <button
              onClick={() => setAnchor(new Date())}
              className="rounded-lg border border-bdr px-3 py-2 text-[13px] hover:bg-bg-alt"
            >
              Today
            </button>
            <button
              aria-label="Next"
              onClick={() => setAnchor((a) => (view === 'Week' ? addWeeks(a, 1) : addMonths(a, 1)))}
              className="rounded-lg border border-bdr p-2 hover:bg-bg-alt"
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
            <span className="ml-2 text-[14px] font-semibold">
              {format(anchor, view === 'Week' ? "'Week of' d MMM yyyy" : 'MMMM yyyy')}
            </span>
          </div>
        )}
      </div>

      {view === 'Today' && <TodayView jobs={jobs} onEdit={openEdit} />}
      {view === 'Week' && (
        <WeekView jobs={jobs} anchor={anchor} weekStartsOn={prefs.firstDayOfWeek} onEdit={openEdit} />
      )}
      {view === 'Month' && (
        <MonthView
          jobs={jobs}
          anchor={anchor}
          weekStartsOn={prefs.firstDayOfWeek}
          dayFilter={dayFilter}
          setDayFilter={setDayFilter}
          onEdit={openEdit}
        />
      )}
      {view === 'List' && <ListView jobs={jobs} onEdit={openEdit} />}

      <JobFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        job={editing}
        presetClientId={params.get('client') || ''}
      />
    </div>
  );
}

function JobCard({ job, onEdit, compact = false }) {
  const markDone = useJobStore((s) => s.markDone);
  const removeJob = useJobStore((s) => s.removeJob);
  const restoreJob = useJobStore((s) => s.restoreJob);
  const toast = useUIStore((s) => s.toast);
  const undoDelete = useUndoableDelete();
  const prefs = useCompanyStore((s) => s.preferences);
  const navigate = useNavigate();

  const done = () => {
    markDone(job.id);
    confettiBurst();
    toast('Job completed 🎉', {
      type: 'success',
      onUndo: () => useJobStore.getState().updateJob(job.id, { status: JOB_STATUS.SCHEDULED }),
    });
  };

  if (compact) {
    return (
      <button
        onClick={() => onEdit(job)}
        className="block w-full rounded-md border-l-2 border-accent bg-accent-light px-2 py-1.5 text-left text-[12px] hover:bg-accent-light/70"
      >
        <span className="block truncate font-semibold">{job.clientName}</span>
        <span className="block truncate font-mono text-[11px] text-txt-secondary">
          {job.startTime} · {job.serviceName}
        </span>
      </button>
    );
  }

  return (
    <motion.div layout className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="w-14 shrink-0 text-center">
        <div className="text-[18px] font-bold leading-none">{job.date.slice(8)}</div>
        <div className="label-text">{format(new Date(`${job.date}T00:00:00`), 'MMM')}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold">{job.clientName}</span>
          {job.recurring && (
            <span className="label-text rounded-full bg-accent-light px-2 py-0.5 text-accent">
              recurring
            </span>
          )}
        </div>
        <div className="text-[13px] text-txt-secondary">
          {job.serviceName} ·{' '}
          <span className="font-mono">
            {job.startTime}–{job.endTime}
          </span>{' '}
          · {formatDuration(job.durationMinutes)}
        </div>
      </div>
      <Badge status={job.status} />
      <div className="flex gap-1">
        {job.status === JOB_STATUS.SCHEDULED && (
          <button
            aria-label="Mark done"
            title="Mark Done"
            onClick={done}
            className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-[#166534]"
          >
            <Check size={16} strokeWidth={1.5} />
          </button>
        )}
        {job.status === JOB_STATUS.COMPLETED && !job.invoiceId && (
          <button
            aria-label="Create invoice from job"
            title="Invoice"
            onClick={() => navigate(`/invoices?new=1&client=${job.clientId}&job=${job.id}`)}
            className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-accent"
          >
            <FileText size={16} strokeWidth={1.5} />
          </button>
        )}
        <button
          aria-label="Edit job"
          title="Edit"
          onClick={() => onEdit(job)}
          className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-txt-primary"
        >
          <Pencil size={16} strokeWidth={1.5} />
        </button>
        <button
          aria-label="Delete job"
          title="Delete"
          onClick={() =>
            undoDelete(job, () => removeJob(job.id), restoreJob, `Job on ${formatDate(job.date, prefs.dateFormat)} deleted`)
          }
          className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-[#991B1B]"
        >
          <Trash2 size={16} strokeWidth={1.5} />
        </button>
      </div>
    </motion.div>
  );
}
JobCard.propTypes = {
  job: PropTypes.object.isRequired,
  onEdit: PropTypes.func.isRequired,
  compact: PropTypes.bool,
};

function TodayView({ jobs, onEdit }) {
  const today = todayStr();
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  const todayJobs = jobs.filter((j) => j.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const tomorrowJobs = jobs.filter((j) => j.date === tomorrow).sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-[16px] font-semibold">Today</h2>
        {todayJobs.length === 0 ? (
          <EmptyState headline="Nothing scheduled today" icon="☀️" />
        ) : (
          <Card className="divide-y divide-bdr p-0">
            {todayJobs.map((j) => (
              <JobCard key={j.id} job={j} onEdit={onEdit} />
            ))}
          </Card>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-[16px] font-semibold text-txt-secondary">Tomorrow</h2>
        {tomorrowJobs.length === 0 ? (
          <p className="text-[13px] text-txt-muted">Nothing scheduled tomorrow.</p>
        ) : (
          <Card className="divide-y divide-bdr p-0">
            {tomorrowJobs.map((j) => (
              <JobCard key={j.id} job={j} onEdit={onEdit} />
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
TodayView.propTypes = { jobs: PropTypes.array.isRequired, onEdit: PropTypes.func.isRequired };

function WeekView({ jobs, anchor, weekStartsOn, onEdit }) {
  const start = startOfWeek(anchor, { weekStartsOn });
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = todayStr();

  return (
    <div className="grid grid-cols-7 gap-2 overflow-x-auto">
      {days.map((d) => {
        const key = format(d, 'yyyy-MM-dd');
        const dayJobs = jobs
          .filter((j) => j.date === key)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));
        return (
          <div key={key} className="min-w-[120px]">
            <div
              className={`mb-2 rounded-lg px-2 py-1.5 text-center ${
                key === today ? 'bg-accent text-white dark:text-bg-primary' : 'text-txt-secondary'
              }`}
            >
              <div className="label-text opacity-80">{format(d, 'EEE')}</div>
              <div className="text-[16px] font-bold">{format(d, 'd')}</div>
            </div>
            <div className="max-h-[420px] space-y-1.5 overflow-y-auto">
              {dayJobs.map((j) => (
                <JobCard key={j.id} job={j} onEdit={onEdit} compact />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
WeekView.propTypes = {
  jobs: PropTypes.array.isRequired,
  anchor: PropTypes.instanceOf(Date).isRequired,
  weekStartsOn: PropTypes.number.isRequired,
  onEdit: PropTypes.func.isRequired,
};

function MonthView({ jobs, anchor, weekStartsOn, dayFilter, setDayFilter, onEdit }) {
  const monthStart = startOfMonth(anchor);
  const monthEnd = endOfMonth(anchor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn });
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const today = todayStr();
  const filtered = dayFilter
    ? jobs.filter((j) => j.date === dayFilter).sort((a, b) => a.startTime.localeCompare(b.startTime))
    : [];

  return (
    <div>
      <div className="grid grid-cols-7 gap-1">
        {days.slice(0, 7).map((d) => (
          <div key={format(d, 'EEE')} className="label-text py-1 text-center">
            {format(d, 'EEE')}
          </div>
        ))}
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd');
          const count = jobs.filter((j) => j.date === key).length;
          const inMonth = d >= monthStart && d <= monthEnd;
          return (
            <button
              key={key}
              onClick={() => setDayFilter(key === dayFilter ? '' : key)}
              className={`flex min-h-[60px] flex-col items-center rounded-lg border p-1.5 text-[13px] ${
                key === dayFilter ? 'border-accent bg-accent-light' : 'border-bdr'
              } ${inMonth ? '' : 'opacity-40'} ${key === today ? 'font-bold text-accent' : ''}`}
            >
              {format(d, 'd')}
              {count > 0 && (
                <span className="mt-1 rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white dark:text-bg-primary">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {dayFilter && (
        <Card className="mt-4 divide-y divide-bdr p-0">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-[13px] text-txt-muted">No jobs on this day.</p>
          ) : (
            filtered.map((j) => <JobCard key={j.id} job={j} onEdit={onEdit} />)
          )}
        </Card>
      )}
    </div>
  );
}
MonthView.propTypes = {
  jobs: PropTypes.array.isRequired,
  anchor: PropTypes.instanceOf(Date).isRequired,
  weekStartsOn: PropTypes.number.isRequired,
  dayFilter: PropTypes.string.isRequired,
  setDayFilter: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
};

function ListView({ jobs, onEdit }) {
  const clients = useClientStore((s) => s.clients);
  const services = useServiceStore((s) => s.services);
  const [clientF, setClientF] = useState('');
  const [serviceF, setServiceF] = useState('');
  const [statusF, setStatusF] = useState('');
  const [sort, setSort] = useState('date-desc');

  const filtered = useMemo(
    () =>
      jobs
        .filter((j) => (!clientF || j.clientId === clientF))
        .filter((j) => (!serviceF || j.serviceId === serviceF))
        .filter((j) => (!statusF || j.status === statusF))
        .sort((a, b) => {
          if (sort === 'date-asc') return (a.date + a.startTime).localeCompare(b.date + b.startTime);
          if (sort === 'client') return a.clientName.localeCompare(b.clientName);
          return (b.date + b.startTime).localeCompare(a.date + a.startTime);
        }),
    [jobs, clientF, serviceF, statusF, sort]
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Select
          aria-label="Filter by client"
          value={clientF}
          onChange={(e) => setClientF(e.target.value)}
          options={[{ value: '', label: 'All clients' }, ...clients.map((c) => ({ value: c.id, label: c.name }))]}
          className="w-44"
        />
        <Select
          aria-label="Filter by service"
          value={serviceF}
          onChange={(e) => setServiceF(e.target.value)}
          options={[{ value: '', label: 'All services' }, ...services.map((sv) => ({ value: sv.id, label: sv.name }))]}
          className="w-44"
        />
        <Select
          aria-label="Filter by status"
          value={statusF}
          onChange={(e) => setStatusF(e.target.value)}
          options={[
            { value: '', label: 'All statuses' },
            ...Object.values(JOB_STATUS).map((st) => ({ value: st, label: st })),
          ]}
          className="w-40"
        />
        <Select
          aria-label="Sort jobs"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={[
            { value: 'date-desc', label: 'Newest first' },
            { value: 'date-asc', label: 'Oldest first' },
            { value: 'client', label: 'By client' },
          ]}
          className="w-40"
        />
      </div>
      {filtered.length === 0 ? (
        <EmptyState headline="No jobs match" sub="Adjust the filters or schedule a new job." icon="📅" />
      ) : (
        <Card className="divide-y divide-bdr p-0">
          {filtered.map((j) => (
            <JobCard key={j.id} job={j} onEdit={onEdit} />
          ))}
        </Card>
      )}
    </div>
  );
}
ListView.propTypes = { jobs: PropTypes.array.isRequired, onEdit: PropTypes.func.isRequired };
