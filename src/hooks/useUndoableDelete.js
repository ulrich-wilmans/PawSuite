import { useUIStore } from '../store';

/**
 * Soft-delete with a 5-second undo window.
 * remove() runs immediately (optimistic); the toast's Undo button calls restore(record).
 */
export function useUndoableDelete() {
  const toast = useUIStore((s) => s.toast);
  return (record, remove, restore, label = 'Deleted') => {
    remove();
    toast(label, { type: 'info', onUndo: () => restore(record) });
  };
}
