'use client';

import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/* Arrow-only "back to top" button: appears after about two thirds of a screen of scrolling,
   scrolls smoothly (instantly with reduced motion) and moves focus to the page heading. */
export default function BackToTop() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setOn(window.scrollY > Math.max(320, window.innerHeight * 0.66));
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, []);

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1) {
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  };

  return (
    <button
      type="button"
      className={'totop' + (on ? ' is-on' : '')}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={on ? 0 : -1}
      onClick={toTop}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M12 19V5" />
        <path d="M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
