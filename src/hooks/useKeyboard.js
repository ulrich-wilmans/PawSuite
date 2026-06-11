import { useEffect } from 'react';

/**
 * Global keyboard shortcuts. Handlers map: { 'mod+k': fn, 'escape': fn, '?': fn }
 * 'mod' = Cmd on Mac, Ctrl elsewhere.
 */
export function useKeyboard(handlers) {
  useEffect(() => {
    const onKeyDown = (e) => {
      const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const combo = `${mod ? 'mod+' : ''}${key}`;
      // Plain-key shortcuts (like '?') must not fire while typing in a field.
      if (!mod && key !== 'escape' && inField) return;
      const handler = handlers[combo] || (key === '?' && !mod ? handlers['?'] : null);
      if (handler) {
        e.preventDefault();
        handler(e);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
