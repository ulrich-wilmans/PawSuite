import { create } from 'zustand';
import { generateId } from '../utils';
import { TOAST_DURATION_MS, UNDO_WINDOW_MS } from '../constants';

export const useUIStore = create((set, get) => ({
  paletteOpen: false,
  shortcutsOpen: false,
  companyModalOpen: false,
  toasts: [],

  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setCompanyModalOpen: (companyModalOpen) => set({ companyModalOpen }),

  /** Show a toast. Pass onUndo to render an Undo button (5s window). */
  toast: (message, { type = 'info', onUndo = null } = {}) => {
    const id = generateId();
    const duration = onUndo ? UNDO_WINDOW_MS : TOAST_DURATION_MS;
    set((s) => ({ toasts: [...s.toasts, { id, message, type, onUndo }] }));
    setTimeout(() => get().dismissToast(id), duration);
    return id;
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
