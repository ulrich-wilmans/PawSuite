import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarDays,
  FileText,
  Users,
  Tag,
  Repeat,
  BarChart3,
  Settings,
  Search,
  Moon,
  Sun,
  MonitorSmartphone,
  PawPrint,
} from 'lucide-react';
import { NAV_ITEMS } from '../../constants';
import { useCompanyStore, useUIStore } from '../../store';

const ICONS = { LayoutDashboard, CalendarDays, FileText, Users, Tag, Repeat, BarChart3, Settings };
const THEME_CYCLE = { system: 'light', light: 'dark', dark: 'system' };
const THEME_ICONS = { system: MonitorSmartphone, light: Sun, dark: Moon };

export function Sidebar() {
  const company = useCompanyStore((s) => s.company);
  const theme = useCompanyStore((s) => s.preferences.theme);
  const updatePreferences = useCompanyStore((s) => s.updatePreferences);
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  const setCompanyModalOpen = useUIStore((s) => s.setCompanyModalOpen);
  const ThemeIcon = THEME_ICONS[theme];

  return (
    <aside className="hidden h-screen w-[240px] shrink-0 flex-col border-r border-bdr bg-bg-surface md:flex lg:w-[240px]">
      <div className="flex items-center gap-2.5 px-5 pb-2 pt-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white dark:text-bg-primary">
          <PawPrint size={20} strokeWidth={1.5} />
        </span>
        <div>
          <div className="text-[16px] font-bold leading-tight">PawSuite</div>
          <button
            onClick={() => setCompanyModalOpen(true)}
            className="text-left text-[11px] text-txt-muted hover:text-accent"
          >
            {company.businessName || 'Set up company'}
          </button>
        </div>
      </div>

      <button
        onClick={() => setPaletteOpen(true)}
        className="mx-4 mt-4 flex items-center gap-2 rounded-lg border border-bdr bg-bg-alt px-3 py-2 text-[13px] text-txt-muted hover:border-accent"
        title="Search (Ctrl+K)"
      >
        <Search size={15} strokeWidth={1.5} />
        Search…
        <kbd className="ml-auto rounded border border-bdr bg-bg-surface px-1.5 font-mono text-[11px]">
          ⌘K
        </kbd>
      </button>

      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item, i) => {
          const Icon = ICONS[item.icon];
          return (
            <motion.div
              key={item.to}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04, duration: 0.12 }}
            >
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-light text-accent before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-[3px] before:rounded-full before:bg-accent'
                      : 'text-txt-secondary hover:bg-bg-alt hover:text-txt-primary'
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.5} />
                {item.label}
              </NavLink>
            </motion.div>
          );
        })}
      </nav>

      <div className="border-t border-bdr p-4">
        <button
          onClick={() => updatePreferences({ theme: THEME_CYCLE[theme] })}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-txt-secondary hover:bg-bg-alt"
          aria-label={`Theme: ${theme}. Click to change.`}
        >
          <ThemeIcon size={16} strokeWidth={1.5} />
          Theme: <span className="capitalize">{theme}</span>
        </button>
      </div>
    </aside>
  );
}
