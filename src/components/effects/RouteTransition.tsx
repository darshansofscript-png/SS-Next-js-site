'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

/* Page-change transition (the legacy router's .route.is-entering fade-up, site.css).
   Not played on the first load, where the intro overlay already introduces the page.
   After a client-side navigation, focus moves to the new page's heading so keyboard and
   screen-reader users start at the top of the new content. */
/* Last path seen. Comparing paths (not a "has run" flag) keeps React Strict Mode's double
   effect run in development from being mistaken for a navigation. */
let lastPath: string | null = null;

export default function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [entering] = useState(() => lastPath !== null && lastPath !== pathname);

  useEffect(() => {
    if (lastPath === null || lastPath === pathname) {
      lastPath = pathname;
      return;
    }
    lastPath = pathname;
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1) {
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  }, [pathname]);

  // site.css switches the animation off for prefers-reduced-motion
  return <div className={'route' + (entering ? ' is-entering' : '')}>{children}</div>;
}
