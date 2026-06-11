import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { CommandPalette } from './CommandPalette';
import { ShortcutsModal } from './ShortcutsModal';
import { CompanyModal } from '../settings/CompanyModal';
import { Toaster } from '../../components/Toaster';
import { useKeyboard } from '../../hooks/useKeyboard';
import { useUIStore } from '../../store';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);

  const handlers = useMemo(
    () => ({
      'mod+k': () => setPaletteOpen(true),
      'mod+n': () => navigate('/invoices?new=1'),
      'mod+j': () => navigate('/schedule?new=1'),
      'mod+,': () => navigate('/settings'),
      '?': () => setShortcutsOpen(true),
    }),
    [navigate, setPaletteOpen, setShortcutsOpen]
  );
  useKeyboard(handlers);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-20 md:pb-0">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto max-w-6xl px-4 py-6 md:px-8"
        >
          <Outlet />
        </motion.div>
      </main>
      <BottomNav />
      <CommandPalette />
      <ShortcutsModal />
      <CompanyModal />
      <Toaster />
    </div>
  );
}
