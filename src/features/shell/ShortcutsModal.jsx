import { Modal } from '../../components/ui';
import { useUIStore } from '../../store';

const SHORTCUTS = [
  ['Cmd/Ctrl + K', 'Open command palette'],
  ['Cmd/Ctrl + N', 'New invoice'],
  ['Cmd/Ctrl + J', 'New job'],
  ['Cmd/Ctrl + ,', 'Open settings'],
  ['Escape', 'Close any open modal'],
  ['?', 'Show this reference'],
];

export function ShortcutsModal() {
  const open = useUIStore((s) => s.shortcutsOpen);
  const setOpen = useUIStore((s) => s.setShortcutsOpen);

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts">
      <table className="w-full text-[13px]">
        <tbody>
          {SHORTCUTS.map(([key, action]) => (
            <tr key={key} className="border-b border-bdr last:border-0">
              <td className="py-2.5 pr-4">
                <kbd className="rounded border border-bdr bg-bg-alt px-2 py-1 font-mono text-[12px]">
                  {key}
                </kbd>
              </td>
              <td className="py-2.5 text-txt-secondary">{action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
