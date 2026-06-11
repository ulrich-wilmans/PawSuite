import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
} from 'recharts';
import { FilePlus2, CalendarPlus, MapPin, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { subMonths, format, startOfMonth, subDays, startOfWeek, endOfWeek } from 'date-fns';
import { Card, Badge, PageHeader } from '../../components/ui';
import { useInvoiceStore, useJobStore, useCompanyStore } from '../../store';
import { formatCurrency, formatDate, effectiveStatus, todayStr } from '../../utils';

const PIE_COLORS = ['#1A3557', '#2A5080', '#38B2F5', '#5BC4F8', '#8A95A3', '#4A5568'];

export function DashboardPage() {
  const invoices = useInvoiceStore((s) => s.invoices);
  const jobs = useJobStore((s) => s.jobs);
  const prefs = useCompanyStore((s) => s.preferences);
  const navigate = useNavigate();
  const fmt = (n) => formatCurrency(n, prefs.locale, prefs.currencySymbol);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonthStart = format(startOfMonth(now), 'yyyy-MM-dd');
    const prevMonthStart = format(startOfMonth(subMonths(now, 1)), 'yyyy-MM-dd');

    const paid = invoices.filter((i) => i.status === 'paid');
    const revThisMonth = paid
      .filter((i) => (i.paidAt || i.date) >= thisMonthStart)
      .reduce((a, i) => a + i.total, 0);
    const revPrevMonth = paid
      .filter((i) => {
        const d = (i.paidAt || i.date).slice(0, 10);
        return d >= prevMonthStart && d < thisMonthStart;
      })
      .reduce((a, i) => a + i.total, 0);
    const pctChange = revPrevMonth > 0 ? ((revThisMonth - revPrevMonth) / revPrevMonth) * 100 : null;

    const outstanding = invoices.filter((i) => effectiveStatus(i) === 'sent');
    const overdue = invoices.filter((i) => effectiveStatus(i) === 'overdue');

    const weekStart = format(startOfWeek(now, { weekStartsOn: prefs.firstDayOfWeek }), 'yyyy-MM-dd');
    const weekEnd = format(endOfWeek(now, { weekStartsOn: prefs.firstDayOfWeek }), 'yyyy-MM-dd');
    const jobsThisWeek = jobs.filter((j) => j.date >= weekStart && j.date <= weekEnd);

    const sparkline = Array.from({ length: 7 }, (_, i) => {
      const d = format(subDays(now, 6 - i), 'yyyy-MM-dd');
      return { day: d.slice(8), count: jobs.filter((j) => j.date === d).length };
    });

    const revenueByMonth = Array.from({ length: 6 }, (_, i) => {
      const m = subMonths(now, 5 - i);
      const key = format(m, 'yyyy-MM');
      return {
        month: format(m, 'MMM'),
        revenue: paid
          .filter((inv) => (inv.paidAt || inv.date).slice(0, 7) === key)
          .reduce((a, inv) => a + inv.total, 0),
      };
    });

    const cutoff30 = format(subDays(now, 30), 'yyyy-MM-dd');
    const serviceRevenue = {};
    invoices
      .filter((i) => i.status === 'paid' && i.date >= cutoff30)
      .forEach((i) =>
        (i.lines || []).forEach((l) => {
          const key = l.description.split(' — ')[0] || 'Other';
          serviceRevenue[key] = (serviceRevenue[key] || 0) + (l.qty || 0) * (l.rate || 0);
        })
      );
    const pieData = Object.entries(serviceRevenue).map(([name, value]) => ({ name, value }));

    const upcoming = jobs
      .filter((j) => j.status === 'scheduled' && j.date >= todayStr())
      .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
      .slice(0, 5);

    const recentInvoices = [...invoices]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);

    return {
      revThisMonth,
      pctChange,
      outstanding,
      overdue,
      jobsThisWeek,
      sparkline,
      revenueByMonth,
      pieData,
      upcoming,
      recentInvoices,
    };
  }, [invoices, jobs, prefs.firstDayOfWeek]);

  return (
    <div>
      <PageHeader title="Overview" />

      {stats.overdue.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] p-4 text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#450A0A] dark:text-[#F87171]"
          role="alert"
        >
          <AlertTriangle size={20} strokeWidth={1.5} />
          <span className="font-semibold">
            {stats.overdue.length} overdue invoice{stats.overdue.length > 1 ? 's' : ''} —{' '}
            {fmt(stats.overdue.reduce((a, i) => a + i.total, 0))}
          </span>
          <button
            onClick={() => navigate('/invoices?status=overdue')}
            className="ml-auto rounded-lg bg-[#991B1B] px-3 py-1.5 text-[13px] font-semibold text-white"
          >
            Review Overdue
          </button>
        </motion.div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Revenue (month)" value={fmt(stats.revThisMonth)}>
          {stats.pctChange !== null && (
            <span
              className={`inline-flex items-center gap-1 text-[12px] font-semibold ${stats.pctChange >= 0 ? 'text-[#166534] dark:text-[#4ADE80]' : 'text-[#991B1B] dark:text-[#F87171]'}`}
            >
              {stats.pctChange >= 0 ? (
                <TrendingUp size={14} strokeWidth={1.5} />
              ) : (
                <TrendingDown size={14} strokeWidth={1.5} />
              )}
              {Math.abs(stats.pctChange).toFixed(0)}% vs last month
            </span>
          )}
        </KpiCard>
        <KpiCard
          label="Outstanding"
          value={fmt(stats.outstanding.reduce((a, i) => a + i.total, 0))}
        >
          <span className="text-[12px] text-txt-muted">{stats.outstanding.length} invoices</span>
        </KpiCard>
        <KpiCard
          label="Overdue"
          value={fmt(stats.overdue.reduce((a, i) => a + i.total, 0))}
          danger={stats.overdue.length > 0}
        >
          <span className="text-[12px] text-txt-muted">{stats.overdue.length} invoices</span>
        </KpiCard>
        <KpiCard label="Jobs This Week" value={String(stats.jobsThisWeek.length)}>
          <div className="mt-1 flex h-6 items-end gap-1" aria-hidden="true">
            {stats.sparkline.map((d, i) => (
              <div
                key={i}
                className="w-2 rounded-sm bg-accent/60"
                style={{ height: `${Math.max(8, Math.min(100, d.count * 25))}%` }}
              />
            ))}
          </div>
        </KpiCard>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <QuickAction icon={FilePlus2} label="New Invoice" onClick={() => navigate('/invoices?new=1')} />
        <QuickAction icon={CalendarPlus} label="Schedule Job" onClick={() => navigate('/schedule?new=1')} />
        <QuickAction icon={MapPin} label="Import Timeline" onClick={() => navigate('/timeline')} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Monthly Revenue</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.revenueByMonth}>
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="currentColor" />
              <YAxis tick={{ fontSize: 12 }} stroke="currentColor" width={48} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Bar dataKey="revenue" fill="rgb(var(--accent))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Service Breakdown (30 days)</h2>
          {stats.pieData.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-txt-muted">
              No paid invoices in the last 30 days yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.pieData} dataKey="value" nameKey="name" outerRadius={80} label>
                  {stats.pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Upcoming Jobs</h2>
          {stats.upcoming.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-txt-muted">No upcoming jobs.</p>
          ) : (
            <ul className="divide-y divide-bdr">
              {stats.upcoming.map((j) => (
                <li key={j.id} className="flex items-center gap-3 py-2.5">
                  <span className="font-mono text-[13px] text-txt-muted">
                    {formatDate(j.date, prefs.dateFormat)}
                  </span>
                  <span className="font-medium">{j.clientName}</span>
                  <span className="text-txt-secondary">{j.serviceName}</span>
                  <span className="ml-auto font-mono text-[13px]">{j.startTime}</span>
                  <Badge status={j.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-[16px] font-semibold">Recent Invoices</h2>
          {stats.recentInvoices.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-txt-muted">No invoices yet.</p>
          ) : (
            <ul className="divide-y divide-bdr">
              {stats.recentInvoices.map((i) => (
                <li key={i.id}>
                  <Link to={`/invoices/${i.id}`} className="flex items-center gap-3 py-2.5 hover:bg-bg-alt">
                    <span className="font-mono text-[13px]">{i.id}</span>
                    <span className="truncate font-medium">{i.clientName}</span>
                    <span className="ml-auto font-mono text-[13px]">{fmt(i.total)}</span>
                    <Badge status={effectiveStatus(i)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

import PropTypes from 'prop-types';

function KpiCard({ label, value, children, danger = false }) {
  return (
    <Card className={danger ? 'border-[#FCA5A5] dark:border-[#7F1D1D]' : ''}>
      <div className="label-text mb-1">{label}</div>
      <div className={`text-[26px] font-bold leading-tight ${danger ? 'text-[#991B1B] dark:text-[#F87171]' : ''}`}>
        {value}
      </div>
      {children}
    </Card>
  );
}
KpiCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  children: PropTypes.node,
  danger: PropTypes.bool,
};

function QuickAction({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-[44px] items-center gap-2 rounded-xl border border-bdr bg-bg-surface px-5 py-3 text-[14px] font-semibold transition-all hover:-translate-y-px hover:border-accent hover:shadow-md"
    >
      <Icon size={18} strokeWidth={1.5} className="text-accent" />
      {label}
    </button>
  );
}
QuickAction.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  onClick: PropTypes.func.isRequired,
};
