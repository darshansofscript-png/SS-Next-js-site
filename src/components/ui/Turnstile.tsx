'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useTheme } from '@/components/ui/ThemeToggle';

/* Cloudflare Turnstile CAPTCHA widget (https://developers.cloudflare.com/turnstile/).
   Site key comes from NEXT_PUBLIC_TURNSTILE_SITE_KEY; the token it produces is verified
   server-side in /api/contact with TURNSTILE_SECRET_KEY. */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')));
    s.onerror = () => {
      scriptPromise = null;
      s.remove();
      reject(new Error('turnstile failed to load'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

export type TurnstileHandle = { reset: () => void };

type Props = {
  onToken: (token: string) => void;
  onError?: () => void;
  describedBy?: string;
};

const Turnstile = forwardRef<TurnstileHandle, Props>(function Turnstile({ onToken, onError, describedBy }, ref) {
  const theme = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const cb = useRef({ onToken, onError });

  useEffect(() => {
    cb.current = { onToken, onError };
  });

  useImperativeHandle(ref, () => ({
    reset: () => {
      if (widget.current && window.turnstile) window.turnstile.reset(widget.current);
      cb.current.onToken('');
    },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !box.current) return;
    let cancelled = false;
    const el = box.current;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        widget.current = api.render(el, {
          sitekey: TURNSTILE_SITE_KEY,
          theme,
          action: 'contact',
          callback: (token: string) => cb.current.onToken(token),
          'expired-callback': () => cb.current.onToken(''),
          'error-callback': () => {
            cb.current.onToken('');
            cb.current.onError?.();
          },
        });
      })
      .catch(() => cb.current.onError?.());
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
      cb.current.onToken('');
    };
    // re-render the widget when the site theme changes so it matches light/dark
  }, [theme]);

  return <div ref={box} className="captcha" aria-describedby={describedBy} />;
});

export default Turnstile;
