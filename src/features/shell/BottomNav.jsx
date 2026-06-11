import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, FileText, Users, MoreHorizontal } from 'lucide-react';
import { Modal } from '../../components/ui';

const TABS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/clients', label: 'Clients', icon: Users },
];

const MORE_LINKS = [
  { to: '/services', label: 'Services' },
  { to: '/templates', label: 'Templates' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/settings', label: 'Settings' },
  { to: '/timeline', label: 'Import Timeline' },
];

export function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-bdr bg-bg-surface md:hidden"
        aria-label="Mobile navigation"
      >
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                isActive ? 'text-accent' : 'text-txt-muted'
              }`
            }
          >
            <Icon size={20} strokeWidth={1.5} />
            {label}
          </NavLink>
        ))}
        <button
          onClick={() => setMoreOpen(true)}
          className="flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-txt-muted"
        >
          <MoreHorizontal size={20} strokeWidth={1.5} />
          More
        </button>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
        <div className="grid gap-1">
          {MORE_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMoreOpen(false)}
              className="rounded-lg px-3 py-3 text-[14px] font-medium hover:bg-bg-alt"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </Modal>
    </>
  );
}
