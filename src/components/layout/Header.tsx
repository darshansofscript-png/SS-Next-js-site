'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Logo from './Logo';
import Navigation from './Navigation';
import MobileMenu from './MobileMenu';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { sectionForPath } from '@/lib/sections';

/* Site header: logo, main navigation with mega menus, CTAs, theme toggle and the burger
   that opens the mobile drawer. Gains .is-scrolled (shadow, solid background) once the
   page scrolls. */
export default function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPath, setDrawerPath] = useState(pathname);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // close the drawer whenever the route changes (state adjusted during render, no effect)
  if (drawerPath !== pathname) {
    setDrawerPath(pathname);
    setDrawerOpen(false);
  }

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <header className={'header' + (scrolled ? ' is-scrolled' : '')}>
        <div className="container w-[min(var(--container),100%_-_2_*_var(--page-x))] mx-auto h-full flex items-center gap-(--space-8)">
          <Link className="block flex-none" href="/" aria-label="SOFSCRIPT home">
            <Logo className="logo " />
          </Link>
          <Navigation key={pathname} currentTop={sectionForPath(pathname)} />
          <div className="header__cta flex gap-(--space-2) ml-(--space-4) max1180:ml-0">
            <Link className="btn btn--secondary [--h:var(--control-height-sm)] py-0 px-4 text-(length:--text-body-sm)" href="/contact">
              Talk to an expert
            </Link>
            <Link className="btn btn--primary [--h:var(--control-height-sm)] py-0 px-4 text-(length:--text-body-sm)" href="/contact">
              Request a demo
            </Link>
            <ThemeToggle />
          </div>
          <button
            type="button"
            className="group burger hidden relative ml-auto flex-none w-(--control-height-sm) h-(--control-height-sm) p-0 place-items-center border-0 bg-background-secondary bg-none text-text-primary rounded-(--button-radius) cursor-pointer [transition:background-color_.25s] hover:bg-background-tertiary max1180:inline-grid"
            aria-expanded={drawerOpen}
            aria-controls="drawer"
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setDrawerOpen((o) => !o)}
          >
            {/* three lines that fold into an X while the drawer is open */}
            <span className="absolute left-1/2 top-1/2 w-[18px] h-[2px] -ml-[9px] -mt-px rounded-full bg-current [transition:translate_.35s_var(--ease-out),rotate_.35s_var(--ease-out)] translate-y-[-6px] group-aria-expanded:translate-y-0 group-aria-expanded:rotate-45" aria-hidden="true" />
            <span className="absolute left-1/2 top-1/2 w-[18px] h-[2px] -ml-[9px] -mt-px rounded-full bg-current [transition:opacity_.2s,scale_.35s_var(--ease-out)] group-aria-expanded:opacity-0 group-aria-expanded:scale-x-0" aria-hidden="true" />
            <span className="absolute left-1/2 top-1/2 w-[18px] h-[2px] -ml-[9px] -mt-px rounded-full bg-current [transition:translate_.35s_var(--ease-out),rotate_.35s_var(--ease-out)] translate-y-[6px] group-aria-expanded:translate-y-0 group-aria-expanded:-rotate-45" aria-hidden="true" />
          </button>
        </div>
      </header>
      <MobileMenu open={drawerOpen} onClose={closeDrawer} />
    </>
  );
}
