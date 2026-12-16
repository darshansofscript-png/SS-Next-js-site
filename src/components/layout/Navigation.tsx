'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { FocusEvent } from 'react';
import { MAIN_NAV } from '@/content/navigation';
import type { MenuLink, NavMenu } from '@/content/navigation';

const Chevron = () => (
  <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

function MenuItemLink({ link, onNavigate }: { link: MenuLink; onNavigate: () => void }) {
  const inner = (
    <span>
      <b>{link.label}</b>
      {link.description && <span>{link.description}</span>}
    </span>
  );
  return link.external ? (
    <a className="menu__link flex gap-3 py-2.5 px-3 rounded-md no-underline hover:bg-background-tertiary hover:bg-none" href={link.href} target="_blank" rel="noopener">
      {inner}
    </a>
  ) : (
    <Link className="menu__link flex gap-3 py-2.5 px-3 rounded-md no-underline hover:bg-background-tertiary hover:bg-none" href={link.href} onClick={onNavigate}>
      {inner}
    </Link>
  );
}

function MenuPanel({ menu, open, onNavigate }: { menu: NavMenu; open: boolean; onNavigate: () => void }) {
  const cls = ['menu', menu.variant === 'mega' && 'menu--mega', menu.className, open && 'is-open'].filter(Boolean).join(' ');
  return (
    <div className={cls} id={menu.id}>
      {menu.links?.map((l) => <MenuItemLink key={l.label} link={l} onNavigate={onNavigate} />)}
      {menu.groups?.map((g) => (
        <div key={g.heading} className="menu__group" style={g.wide ? { gridColumn: 'span 2' } : undefined}>
          <h3>{g.heading}</h3>
          {g.wide ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              {g.links.map((l) => <MenuItemLink key={l.label} link={l} onNavigate={onNavigate} />)}
            </div>
          ) : (
            g.links.map((l) => <MenuItemLink key={l.label} link={l} onNavigate={onNavigate} />)
          )}
        </div>
      ))}
      {menu.feature && (
        <div className="menu__feature rounded-lg p-(--space-5) flex flex-col gap-2.5 relative overflow-hidden bg-background-secondary bg-none text-text-primary border border-solid border-border-default">
          <b>{menu.feature.title}</b>
          <p>{menu.feature.text}</p>
          <Link className="btn btn--primary btn--on-dark [--h:var(--control-height-sm)] py-0 px-4 text-(length:--text-body-sm)" href={menu.feature.cta.href} onClick={onNavigate}>
            {menu.feature.cta.label}
          </Link>
        </div>
      )}
    </div>
  );
}

/* Desktop navigation: dropdown and mega menus open on hover (mouse) or click/Enter (touch,
   keyboard), close on Escape, outside click, focus leaving the item, or navigation. */
export default function Navigation({ currentTop }: { currentTop: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});

  const canHover = () => window.matchMedia('(hover: hover)').matches;
  const open = (id: string) => {
    window.clearTimeout(closeTimer.current);
    setOpenId(id);
  };
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenId(null), 160);
  };
  const closeNow = () => {
    window.clearTimeout(closeTimer.current);
    setOpenId(null);
  };

  useEffect(() => {
    if (!openId) return;
    const onDoc = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.nav__item')) closeNow();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const t = triggers.current[openId];
      closeNow();
      t?.focus();
    };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [openId]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const onFocusOut = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) scheduleClose();
  };

  return (
    <nav className="flex items-center gap-0.5 ml-auto max1180:hidden" aria-label="Main">
      {MAIN_NAV.map((entry) =>
        entry.kind === 'link' ? (
          <div key={entry.label} className="nav__item relative">
            <Link className="nav__link inline-flex items-center gap-1.5 h-11 py-0 px-3.5 border-0 bg-transparent bg-none rounded-md text-(length:--text-body-sm) font-(weight:--font-weight-medium) text-text-primary no-underline cursor-pointer hover:bg-background-tertiary hover:bg-none hover:text-text-brand" data-top={entry.top} href={entry.href} aria-current={currentTop === entry.top ? 'page' : undefined}>
              {entry.label}
            </Link>
          </div>
        ) : (
          <div
            key={entry.id}
            className="nav__item relative"
            onMouseEnter={() => canHover() && open(entry.id)}
            onMouseLeave={() => canHover() && scheduleClose()}
            onBlur={onFocusOut}
          >
            <button
              ref={(el) => {
                triggers.current[entry.id] = el;
              }}
              type="button"
              className="nav__link inline-flex items-center gap-1.5 h-11 py-0 px-3.5 border-0 bg-transparent bg-none rounded-md text-(length:--text-body-sm) font-(weight:--font-weight-medium) text-text-primary no-underline cursor-pointer hover:bg-background-tertiary hover:bg-none hover:text-text-brand"
              data-top={entry.top}
              aria-expanded={openId === entry.id}
              aria-controls={entry.id}
              aria-current={currentTop === entry.top ? 'page' : undefined}
              onClick={(e) => {
                e.stopPropagation();
                if (openId === entry.id) scheduleClose();
                else open(entry.id);
              }}
            >
              {entry.label}
              <Chevron />
            </button>
            <MenuPanel menu={entry} open={openId === entry.id} onNavigate={closeNow} />
          </div>
        ),
      )}
    </nav>
  );
}
