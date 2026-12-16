'use client';

import { useEffect } from 'react';

/* Hover cards (.card--hover): a soft glow follows the cursor (sets --mx / --my on the card;
   the look is in v4.css). On touch, a tap blooms the glow at the finger, then it fades.
   Delegated document listeners, so it works for cards on every page. From legacy v4.js. */
export default function CardGlow() {
  useEffect(() => {
    let card: HTMLElement | null = null;
    let x = 0, y = 0, queued = false;
    const timers = new WeakMap<HTMLElement, number>();
    const find = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>('.card--hover') : null);

    const paint = () => {
      queued = false;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(x - r.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(y - r.top).toFixed(1)}px`);
    };
    const track = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!queued) {
        queued = true;
        requestAnimationFrame(paint);
      }
    };
    const release = (c: HTMLElement, delay: number) => {
      window.clearTimeout(timers.get(c));
      timers.set(c, window.setTimeout(() => c.classList.remove('is-tap'), delay));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        card = find(e);
        if (card) track(e);
      } else if (card && card.classList.contains('is-tap')) track(e);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      const c = find(e);
      if (!c) return;
      card = c;
      window.clearTimeout(timers.get(c));
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
      c.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
      c.classList.remove('is-tap');
      void c.offsetWidth; // restart the bloom on repeated taps
      c.classList.add('is-tap');
      release(c, 2500); // never stay lit if pointerup is lost
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !card || !card.classList.contains('is-tap')) return;
      release(card, 650);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointercancel', onUp, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return null;
}
