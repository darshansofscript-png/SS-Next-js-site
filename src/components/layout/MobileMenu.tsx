'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';
import { CONTACT, PRODUCT_ORDER, SOLUTIONS } from '@/content/navigation';
import { focusWhenReady, trapFocus } from '@/lib/focus';

const Chevron = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/* Mobile drawer (below the header breakpoint). Opened by the burger in <Header>. Locks page
   scroll and makes the page behind it inert while open, moves focus into it, keeps Tab inside
   it, and closes on Escape or when a link is followed. */
export default function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const drawer = ref.current;
    const burger = document.querySelector<HTMLElement>('[aria-controls="drawer"]');
    // the page behind the drawer leaves the tab order and the accessibility tree while it is open
    const behind = [...document.querySelectorAll<HTMLElement>('#main, body > footer, .footer')].filter((el) => !el.inert);
    behind.forEach((el) => (el.inert = true));
    const cancelFocus = focusWhenReady(() => drawer?.querySelector<HTMLElement>('summary, a'));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // Tab cycles through the burger (Close) button and the drawer only
      if (e.key === 'Tab') trapFocus(e, burger, drawer);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelFocus();
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      behind.forEach((el) => (el.inert = false));
      // closing makes the drawer inert; if focus was in it, hand it back to the burger
      const a = document.activeElement;
      if (!a || a === document.body || drawer?.contains(a)) burger?.focus();
    };
  }, [open, onClose]);

  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest('a')) onClose();
  };

  return (
    <nav ref={ref} className={'drawer' + (open ? ' is-open' : '')} id="drawer" aria-label="Mobile" inert={!open} onClick={onClick}>
      <details>
        <summary>
          About us
          <Chevron />
        </summary>
        <div>
          <Link href="/about">Company overview</Link>
        </div>
      </details>
      <details>
        <summary>
          Solutions
          <Chevron />
        </summary>
        <div>
          {SOLUTIONS.map((s) => (
            <Link key={s.href} href={s.href}>
              {s.label}
            </Link>
          ))}
          <Link href="/solutions">All solutions</Link>
        </div>
      </details>
      <details>
        <summary>
          Products
          <Chevron />
        </summary>
        <div>
          {PRODUCT_ORDER.map((p) => (
            <Link key={p.href} href={p.href}>
              {p.label}
            </Link>
          ))}
          <Link href="/products">All products</Link>
        </div>
      </details>
      <Link href="/industries">Industries</Link>
      <Link href="/resources">Resources</Link>
      <Link href="/contact">Contact us</Link>
      <Link className="btn btn--primary btn--lg " href="/contact">
        Request a demo
      </Link>
      <a className="btn btn--secondary btn--lg " href={CONTACT.phoneHref}>
        Call {CONTACT.phone}
      </a>
    </nav>
  );
}
