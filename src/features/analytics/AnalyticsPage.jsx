import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { subMonths, subDays, subWeeks, format, startOfWeek, startOfYear, differenceInCalendarDays } from 'date-fns';
import PropTypes from 'prop-types';
import { PageHeader, Card } from '../../components/ui';
import { useInvoiceStore, useJobStore, useTemplateStore, useCompanyStore, useServiceStore } from '../../store';
import { formatCurrency, effectiveStatus, todayStr } from '../../utils';

const PIE_COLORS = ['#1A3557', '#2A5080', '#38B2F5', '#5BC4F8', '#8A95A3', '#4A5568'];
const RANGE_OPTIONS = [30, 90, 365];

export function AnalyticsPage() {
  const invoices = useInvoiceStore((s) => s.invoices);
  const jobs = useJobStore((s) => s.jobs);
  const templates = useTemplateStore((s) => s.templates);
  const services = useServiceStore((s) => s.services);
  const prefs = useCompanyStore((s) => s.preferences);
  const navigate = useNavigate();
  const [donutRange, setDonutRange] = useState(30);
  const fmt = (n) => formatCurrency(n, prefs.locale, prefs.currencySymbol);

  const data = useMemo(() => {
    const now = new Date();
    const today = todayStr();

    // Monthly revenue, last 12 months: paid vs outstanding
    const monthly = Array.from({ length: 12 }, (_, i) => {
      const m = subMonths(now, 11 - i);
      const key = format(m, 'yyyy-MM');
      const monthInvoices = invoices.filter((inv) => inv.date.slice(0, 7) === key);
      return {
        month: format(m, 'MMM'),
        key,
        paid: monthInvoices.filter((inv) => inv.status === 'paid').reduce((a, inv) => a + inv.total, 0),
        outstanding: monthInvoices.filter((inv) => ['sent', 'overdue'].includes(effectiveStatus(inv))).reduce((a, inv) => a + inv.total, 0),
      };
    });

    // Revenue by service (donut, range toggle)
    const cutoff = format(subDays(now, donutRange), 'yyyy-MM-dd');
    const byService = {};
    invoices
      .filter((i) => i.status === 'paid' && i.date >= cutoff)
      .forEach((i) =>
        (i.lines || []).forEach((l) => {
          const name = l.description || 'Other';
          byService[name] = (byService[name] || 0) + (Number(l.qty) || 0) * (Number(l.rate) || 0);
        })
      );
    const donut = Object.entries(byService).map(([name, value]) => ({ name, value }));

    // Job volume per week, last 12 weeks
    const weekly = Array.from({ length: 12 }, (_, i) => {
      const ws = startOfWeek(subWeeks(now, 11 - i), { weekStartsOn: prefs.firstDayOfWeek });
      const we = format(subWeeks(now, 10 - i), 'yyyy-MM-dd');
      const wsKey = format(ws, 'yyyy-MM-dd');
      return {
        week: format(ws, 'd MMM'),
        completed: jobs.filter((j) => j.status === 'completed' && j.date >= wsKey && j.date < we).length,
      };
    });

    // Top 10 clients by total invoiced
    const byClient = {};
    invoices.forEach((i) => {
      if (!i.clientId) return;
      byClient[i.clientId] = byClient[i.clientId] || { name: i.clientName, total: 0, id: i.clientId };
      byClient[i.clientId].total += i.total;
    });
    const topClients = Object.values(byClient).sort((a, b) => b.total - a.total).slice(0, 10);

    // Invoice ageing buckets
    const buckets = { '0–7 days': 0, '8–14 days': 0, '15–30 days': 0, '30+ days': 0 };
    invoices
      .filter((i) => ['sent', 'overdue'].includes(effectiveStatus(i)))
      .forEach((i) => {
        const age = differenceInCalendarDays(new Date(`${today}T00:00:00`), new Date(`${i.due}T00:00:00`));
        if (age <= 7) buckets['0–7 days'] += i.total;
        else if (age <= 14) buckets['8–14 days'] += i.total;
        else if (age <= 30) buckets['15–30 days'] += i.total;
        else buckets['30+ days'] += i.total;
      });
    const ageing = Object.entries(buckets).map(([bucket, value]) => ({ bucket, value }));

    // Heatmap: job count per day, last 365 days
    const heat = {};
    jobs.forEach((j) => {
      heat[j.date] = (heat[j.date] || 0) + 1;
    });

    // KPIs
    const paid = invoices.filter((i) => i.status === 'paid');
    const avgAll = invoices.length ? invoices.reduce((a, i) => a + i.total, 0) / invoices.length : 0;
    const recent = invoices.filter((i) => i.date >= format(subDays(now, 30), 'yyyy-MM-dd'));
    const avg30 = recent.length ? recent.reduce((a, i) => a + i.total, 0) / recent.length : 0;
    const paymentDays = paid
      .filter((i) => i.sentAt && i.paidAt)
      .map((i) => differenceInCalendarDays(new Date(i.paidAt), new Date(i.sentAt)));
    const avgDaysToPay = paymentDays.length ? paymentDays.reduce((a, b) => a + b, 0) / paymentDays.length : null;

    const cutoff90 = format(subDays(now, 90), 'yyyy-MM-dd');
    const svc90 = {};
    invoices
      .filter((i) => i.status === 'paid' && i.date >= cutoff90)
      .forEach((i) => (i.lines || []).forEach((l) => {
        svc90[l.description] = (svc90[l.description] || 0) + (Number(l.qty) || 0) * (Number(l.rate) || 0);
      }));
    const topService = Object.entries(svc90).sort((a, b) => b[1] - a[1])[0];

    const jobCount90 = {};
    jobs.filter((j) => j.date >= cutoff90).forEach((j) => {
      jobCount90[j.clientName] = (jobCount90[j.clientName] || 0) + 1;
    });
    const topClient90 = Object.entries(jobCount90).sort((a, b) => b[1] - a[1])[0];

    // MRR estimate from templates: rate * occurrences per month
    const perMonth = { daily: 30, weekly: 4.33, biweekly: 2.17, monthly: 1 };
    const mrr = templates.reduce((a, t) => {
      const sv = services.find((s) => s.id === t.serviceId);
      return a + (sv?.rate || 0) * (perMonth[t.frequency] || 0);
    }, 0);

    // YTD vs same period last year
    const ytdStart = format(startOfYear(now), 'yyyy-MM-dd');
    const ytd = paid.filter((i) => i.date >= ytdStart).reduce((a, i) => a + i.total, 0);
    const lastYearStart = format(startOfYear(subMonths(now, 12)), 'yyyy-MM-dd');
    const lastYearSame = format(subMonths(now, 12), 'yyyy-MM-dd');
    const ytdPrev = paid.filter((i) => i.date >= lastYearStart && i.date <= lastYearSame).reduce((a, i) => a + i.total, 0);
    const ytdChange = ytdPrev > 0 ? ((ytd - ytdPrev) / ytdPrev) * 100 : null;

    return { monthly, donut, weekly, topClients, ageing, heat, avgAll, avg30, avgDaysToPay, topService, topClient90, mrr, ytd, ytdChange };
  }, [invoices, jobs, templates, services, donutRange, prefs.firstDayOfWeek]);

  return (
    <div>
      <PageHeader title="Analytics" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Kpi label="Avg invoice (all / 30d)" value={`${fmt(data.avgAll)} / ${fmt(data.avg30)}`} />
        <Kpi label="Avg days to payment" value={data.avgDaysToPay === null ? '—' : `${data.avgDaysToPay.toFixed(1)} days`} />
        <Kpi label="Most profitable service (90d)" value={data.topService ? data.topService[0] : '—'} />
        <Kpi label="Most active client (90d)" value={data.topClient90 ? `${data.topClient90[0]} (${data.topClient90[1]} jobs)` : '—'} />
        <Kpi label="Est. monthly recurring revenue" value={fmt(data.mrr)} />
        <Kpi
          label="YTD revenue vs last year"
          value={`${fmt(data.ytd)}${data.ytdChange !== null ? ` (${data.ytdChange >= 0 ? '▲' : '▼'} ${Math.abs(data.ytdChange).toFixed(0)}%)` : ''}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Monthly Revenue (12 months)</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.monthly} onClick={(e) => e?.activePayload && navigate('/invoices')}>
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="currentColor" />
              <YAxis tick={{ fontSize: 12 }} stroke="currentColor" width={48} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Legend />
              <Bar dataKey="paid" stackId="a" fill="rgb(var(--accent))" name="Paid" />
              <Bar dataKey="outstanding" stackId="a" fill="#8A95A3" name="Outstanding" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Revenue by Service</h2>
            <div className="flex gap-1">
              {RANGE_OPTIONS.map((r) => (
                <button
                  key={r}
                  onClick={() => setDonutRange(r)}
                  className={`rounded-md px-2.5 py-1 text-[12px] font-semibold ${donutRange === r ? 'bg-accent text-white dark:text-bg-primary' : 'text-txt-secondary'}`}
                >
                  {r}d
                </button>
              ))}
            </div>
          </div>
          {data.donut.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-txt-muted">No paid revenue in range.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={data.donut} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
                  {data.donut.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => fmt(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Job Volume (12 weeks)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.weekly}>
              <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="currentColor" />
              <YAxis tick={{ fontSize: 12 }} stroke="currentColor" width={32} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="completed" stroke="rgb(var(--accent))" strokeWidth={2} dot={false} name="Jobs completed" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Top Clients by Revenue</h2>
          {data.topClients.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-txt-muted">No invoiced clients yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(160, data.topClients.length * 32)}>
              <BarChart data={data.topClients} layout="vertical" onClick={(e) => {
                const id = e?.activePayload?.[0]?.payload?.id;
                if (id) navigate(`/clients/${id}`);
              }}>
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="currentColor" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} stroke="currentColor" width={110} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="total" fill="rgb(var(--accent))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Invoice Ageing (outstanding)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.ageing}>
              <XAxis dataKey="bucket" tick={{ fontSize: 12 }} stroke="currentColor" />
              <YAxis tick={{ fontSize: 12 }} stroke="currentColor" width={48} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Bar dataKey="value" fill="#F87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Busy Days (last 365 days)</h2>
          <Heatmap heat={data.heat} />
        </Card>
      </div>
    </div>
  );
}

function Kpi({ label, value }) {
  return (
    <Card>
      <div className="label-text mb-1">{label}</div>
      <div className="truncate text-[18px] font-bold">{value}</div>
    </Card>
  );
}
Kpi.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.string.isRequired };

/** GitHub-style calendar heatmap of job frequency. */
function Heatmap({ heat }) {
  const weeks = [];
  const end = new Date();
  const start = subDays(end, 364);
  // Align to start of week
  let cursor = startOfWeek(start, { weekStartsOn: 0 });
  while (cursor <= end) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const key = format(subDays(cursor, -d), 'yyyy-MM-dd');
      week.push({ key, count: heat[key] || 0, future: key > format(end, 'yyyy-MM-dd') });
    }
    weeks.push(week);
    cursor = subDays(cursor, -7);
  }
  const level = (c) => (c === 0 ? 'bg-bg-alt' : c === 1 ? 'bg-accent/30' : c === 2 ? 'bg-accent/55' : c <= 4 ? 'bg-accent/80' : 'bg-accent');
  return (
    <div className="overflow-x-auto">
      <div className="flex gap-[3px]">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((d) => (
              <div
                key={d.key}
                title={`${d.key}: ${d.count} job(s)`}
                className={`h-[10px] w-[10px] rounded-[2px] ${d.future ? 'opacity-0' : level(d.count)}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
Heatmap.propTypes = { heat: PropTypes.object.isRequired };
