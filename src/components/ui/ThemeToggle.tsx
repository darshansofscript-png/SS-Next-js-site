'use client';

import { useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY } from '@/lib/theme';

/* Light / dark switch. The theme lives on <html data-theme>, set before first paint by the
   inline script in the root layout (saved choice, else the OS preference), so there is no
   flash. Choosing here saves the preference; without one, OS changes are followed. */

type Theme = 'light' | 'dark';

const read = (): Theme => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const follow = (e: MediaQueryListEvent) => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    if (!saved) document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
  };
  mq.addEventListener('change', follow);
  return () => {
    mo.disconnect();
    mq.removeEventListener('change', follow);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => 'light');
}

export default function ThemeToggle() {
  const theme = useTheme();
  const dark = theme === 'dark';

  const toggle = () => {
    const next: Theme = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* storage unavailable: the theme still applies for this visit */
    }
  };

  return (
    <button
      className="theme-toggle flex-none w-(--control-height-sm) h-(--control-height-sm) inline-grid place-items-center p-0 border border-solid border-interactive-secondary-border rounded-(--button-radius) bg-interactive-secondary-default bg-none text-text-secondary cursor-pointer [transition:background-color_.25s,color_.25s,transform_.35s_var(--ease-out)] hover:bg-interactive-secondary-hover hover:bg-none hover:text-text-primary"
      type="button"
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={toggle}
    >
      <svg className="[display:var(--theme-icon-moon)]" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
      <svg className="[display:var(--theme-icon-sun)]" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
      </svg>
    </button>
  );
}
