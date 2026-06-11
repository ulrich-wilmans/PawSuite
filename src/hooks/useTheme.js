import { useEffect } from 'react';
import { useCompanyStore } from '../store';

/** Apply the 3-way theme preference (system / light / dark) to the document. */
export function useTheme() {
  const theme = useCompanyStore((s) => s.preferences.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}
