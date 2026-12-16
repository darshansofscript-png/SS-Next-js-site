'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { prefersReducedMotion } from './usePrefersReducedMotion';

/* Home "CAREWORKS® suite" index: on wide screens with a mouse, a preview of the hovered
   product follows the cursor (eased). Touch and narrow screens never show it (CSS hides
   .h3pvs there), so nothing runs for them. */
export function useCursorPreview() {
  const [active, setActive] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0, cx: 0, cy: 0 });
  const loop = useRef({ enabled: false, start: () => {}, stop: () => {} });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (min-width: 901px)');
    const p = pos.current;
    const l = loop.current;
    let raf = 0;
    const tick = () => {
      const k = prefersReducedMotion() ? 1 : 0.16;
      p.cx += (p.x - p.cx) * k;
      p.cy += (p.y - p.cy) * k;
      if (wrapRef.current) wrapRef.current.style.transform = `translate(${p.cx + 28}px, ${p.cy - 110}px)`;
      raf = requestAnimationFrame(tick);
    };
    l.start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    l.stop = () => cancelAnimationFrame(raf);
    const sync = () => {
      l.enabled = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      cancelAnimationFrame(raf);
    };
  }, []);

  const handlers = {
    onMouseEnter: (e: MouseEvent) => {
      if (!loop.current.enabled) return;
      const p = pos.current;
      p.x = p.cx = e.clientX;
      p.y = p.cy = e.clientY;
      loop.current.start();
    },
    onMouseMove: (e: MouseEvent) => {
      pos.current.x = e.clientX;
      pos.current.y = e.clientY;
    },
    onMouseLeave: () => {
      loop.current.stop();
      setActive(null);
    },
  };

  const show = (id: string) => {
    if (loop.current.enabled) setActive(id);
  };

  return { active, show, handlers, wrapRef };
}
