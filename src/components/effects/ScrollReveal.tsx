'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/* One-shot scroll reveals for the whole page, re-armed on every route change.
   Replaces the reveal code of legacy site.js and v4.js. The look of each state lives in
   the CSS; this only adds the class once an element is on screen:
     .reveal, [data-split], .h3scale      → .is-in    (fade/rise, word masks, bed scale)
     [data-reveal-img]                    → .is-in    (image unmask)
     .mk__bars, .mk__ink                  → .is-live  (chart bars grow, handwriting draws)
     [data-moment="highlight"]            → .is-lit   (marker highlight)
   With reduced motion everything is shown at once. Elements that start hidden (inactive
   tab panels) reveal when they are first shown, because only visible boxes intersect. */

type Group = { selector: string; cls: string; options: IntersectionObserverInit };

const GROUPS: Group[] = [
  { selector: '.reveal, [data-split], .h3scale', cls: 'is-in', options: { rootMargin: '0px 0px -8% 0px', threshold: 0.08 } },
  { selector: '.mk__bars, .mk__ink', cls: 'is-live', options: { threshold: 0.3 } },
  { selector: '[data-moment="highlight"]', cls: 'is-lit', options: { threshold: 0.45 } },
];

export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const main = document.getElementById('main');
    if (!main) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: (() => void)[] = [];

    for (const g of GROUPS) {
      const els = Array.from(main.querySelectorAll<HTMLElement>(g.selector)).filter((el) => !el.classList.contains(g.cls));
      if (reduce || !('IntersectionObserver' in window)) {
        els.forEach((el) => el.classList.add(g.cls));
        continue;
      }
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add(g.cls);
            io.unobserve(en.target);
          }
        }
      }, g.options);
      els.forEach((el) => io.observe(el));
      cleanups.push(() => io.disconnect());
    }

    /* Image reveals start fully clipped (clip-path), and Chrome reports a fully clipped
       element as never intersecting, so these are revealed from their box position. */
    let pending = Array.from(main.querySelectorAll<HTMLElement>('[data-reveal-img]:not(.is-in)'));
    if (reduce) {
      pending.forEach((el) => el.classList.add('is-in'));
      pending = [];
    }
    if (pending.length) {
      let raf = 0;
      const check = () => {
        raf = 0;
        const vh = window.innerHeight;
        pending = pending.filter((el) => {
          if (!el.offsetParent) return true;
          const r = el.getBoundingClientRect();
          if (r.top < vh * 0.9 && r.bottom > 0) {
            el.classList.add('is-in');
            return false;
          }
          return true;
        });
        if (!pending.length) detach();
      };
      const request = () => {
        if (!raf) raf = requestAnimationFrame(check);
      };
      const detach = () => {
        window.removeEventListener('scroll', request);
        window.removeEventListener('resize', request);
      };
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
      request();
      /* the intro overlay holds reveals; check again once it lifts */
      const t = window.setTimeout(request, 2500);
      cleanups.push(() => {
        detach();
        cancelAnimationFrame(raf);
        window.clearTimeout(t);
      });
    }

    return () => cleanups.forEach((c) => c());
  }, [pathname]);

  return null;
}
