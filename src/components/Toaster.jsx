import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, Undo2 } from 'lucide-react';
import { useUIStore } from '../store';

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: AlertTriangle,
};

/** Bottom-right toast stack with optional Undo action. */
export function Toaster() {
  const toasts = useUIStore((s) => s.toasts);
  const dismiss = useUIStore((s) => s.dismissToast);

  return (
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col gap-2 sm:bottom-4"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICONS[t.type] || Info;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              className="card pointer-events-auto flex items-center gap-3 px-4 py-3 shadow-lg"
            >
              <Icon size={18} strokeWidth={1.5} className="shrink-0 text-accent" />
              <span className="text-[13px]">{t.message}</span>
              {t.onUndo && (
                <button
                  onClick={() => {
                    t.onUndo();
                    dismiss(t.id);
                  }}
                  className="ml-2 inline-flex items-center gap-1 rounded-md bg-accent-light px-2.5 py-1.5 text-[12px] font-semibold text-accent"
                >
                  <Undo2 size={14} strokeWidth={1.5} /> Undo
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
