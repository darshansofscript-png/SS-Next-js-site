'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/* Subtle image parallax ([data-px="0.05"] moves the image layer against its frame) and
   pausing of looping CTA glows when off screen (.cta → .is-off). One passive scroll
   listener, one rAF per frame, and only for elements an IntersectionObserver reports as
   near the viewport. Halved on small screens, off for reduced motion. From legacy v4.js. */
export default function Parallax() {
  const pathname = usePathname();

  useEffect(() => {
    const main = document.getElementById('main');
    if (!main) return;
    const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    const smallQ = window.matchMedia('(max-width: 800px)');
    const layers = Array.from(main.querySelectorAll<HTMLElement>('[data-px]'));
    const ctas = Array.from(main.querySelectorAll<HTMLElement>('.cta'));
    const near = new Set<HTMLElement>();

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          const el = en.target as HTMLElement;
          if (en.isIntersecting) near.add(el);
          else near.delete(el);
          el.classList.toggle('is-off', !en.isIntersecting);
        }),
      { rootMargin: '20% 0px' },
    );
    [...layers, ...ctas].forEach((el) => io.observe(el));

    let raf = 0;
    const frame = () => {
      raf = 0;
      if (reduceQ.matches) return;
      const vh = window.innerHeight;
      const k = smallQ.matches ? 0.5 : 1;
      near.forEach((el) => {
        if (!el.dataset.px || !el.parentElement) return;
        /* measure the frame, not the moving layer, so the value never feeds back on itself */
        const r = el.parentElement.getBoundingClientRect();
        const offset = r.top + r.height / 2 - vh / 2;
        el.style.translate = `0 ${(-offset * parseFloat(el.dataset.px) * k).toFixed(1)}px`;
      });
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onMotionPref = () => {
      if (reduceQ.matches) layers.forEach((el) => (el.style.translate = ''));
      else request();
    };

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    reduceQ.addEventListener('change', onMotionPref);
    request();

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      reduceQ.removeEventListener('change', onMotionPref);
    };
  }, [pathname]);

  return null;
}
