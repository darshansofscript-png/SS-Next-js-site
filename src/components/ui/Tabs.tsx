'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/* The site's single tab system (ARIA tabs pattern). Used by:
   - the home "workflows" tabs (.h3work / .h3tabs, vertical on desktop),
   - every product "In detail" section (.dtabs, numbered tabs with a sliding indicator),
   - the design-system demo (.tabs__list).
   Panels stay mounted and are toggled with `hidden`, so content is in the HTML for SEO and
   the product panels share one grid cell (see v4.css), which prevents layout shift. */

export interface TabItem {
  id: string;
  panelId: string;
  label: ReactNode;
  content: ReactNode;
  tabClassName?: string;
  panelClassName?: string;
  panelStyle?: CSSProperties;
}

type Attrs = HTMLAttributes<HTMLDivElement> & Record<`data-${string}`, string | undefined>;

interface TabsProps {
  items: TabItem[];
  /** Attributes of the element that wraps the list and the panels (rendered only when given). */
  wrapper?: Attrs;
  /** Attributes of the tab list (class, aria-label, aria-orientation). */
  list?: Attrs;
  /** Attributes of the element that wraps the panels (rendered only when given). */
  panels?: Attrs;
  defaultIndex?: number;
  /** Sliding active-tab indicator (product pages). */
  indicator?: boolean;
  /** Class added to the shown panel after the first user selection, to play its entrance. */
  animateClass?: string;
  /** Arrow keys that move between tabs. */
  keys?: 'horizontal' | 'vertical' | 'both';
}

export default function Tabs({
  items,
  wrapper,
  list,
  panels,
  defaultIndex = 0,
  indicator = false,
  animateClass = 'is-in',
  keys = 'horizontal',
}: TabsProps) {
  const [index, setIndex] = useState(defaultIndex);
  const [interacted, setInteracted] = useState(false);
  const [dir, setDir] = useState<'next' | 'prev'>((wrapper?.['data-dir'] as 'next' | 'prev') ?? 'next');
  const [ink, setInk] = useState<{ x: number; w: number; animate: boolean }>({ x: 0, w: 0, animate: false });
  const [edges, setEdges] = useState({ l: false, r: false });
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = usePrefersReducedMotion();

  const select = (next: number, focus = false) => {
    if (next !== index) setDir(next > index ? 'next' : 'prev');
    setIndex(next);
    setInteracted(true);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = items.length;
    const fwd = keys === 'vertical' ? ['ArrowDown'] : keys === 'horizontal' ? ['ArrowRight'] : ['ArrowDown', 'ArrowRight'];
    const back = keys === 'vertical' ? ['ArrowUp'] : keys === 'horizontal' ? ['ArrowLeft'] : ['ArrowUp', 'ArrowLeft'];
    let next: number | null = null;
    if (fwd.includes(e.key)) next = (index + 1) % n;
    else if (back.includes(e.key)) next = (index - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next !== null) {
      e.preventDefault();
      select(next, true);
    }
  };

  /* indicator position + keep the active tab in view when the list scrolls horizontally */
  const measure = useCallback(
    (animate: boolean) => {
      const listEl = listRef.current;
      const tab = tabRefs.current[index];
      if (!indicator || !listEl || !tab || !tab.offsetWidth) return;
      setInk({ x: tab.offsetLeft, w: tab.offsetWidth, animate });
      if (listEl.scrollWidth > listEl.clientWidth + 4) {
        const left = Math.max(0, tab.offsetLeft - (listEl.clientWidth - tab.offsetWidth) / 2);
        listEl.scrollTo({ left, behavior: animate && !reduceMotion ? 'smooth' : 'auto' });
      }
    },
    [index, indicator, reduceMotion],
  );

  const updateEdges = useCallback(() => {
    const listEl = listRef.current;
    if (!indicator || !listEl) return;
    const max = listEl.scrollWidth - listEl.clientWidth;
    setEdges({ l: listEl.scrollLeft > 4, r: max > 4 && listEl.scrollLeft < max - 4 });
  }, [indicator]);

  useLayoutEffect(() => {
    measure(interacted);
    updateEdges();
  }, [measure, updateEdges, interacted]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!indicator || !listEl) return;
    const ro = new ResizeObserver(() => {
      measure(false);
      updateEdges();
    });
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [indicator, measure, updateEdges]);

  const { className: listClass, ...listRest } = list ?? {};
  const listClassName = [listClass, edges.l && 'has-l', edges.r && 'has-r'].filter(Boolean).join(' ');

  const tablist = (
    <div
      {...listRest}
      ref={listRef}
      role="tablist"
      className={listClassName || undefined}
      onScroll={indicator ? updateEdges : undefined}
    >
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => {
            tabRefs.current[i] = el;
          }}
          type="button"
          className={item.tabClassName || undefined}
          role="tab"
          id={item.id}
          aria-controls={item.panelId}
          aria-selected={i === index}
          tabIndex={i === index ? 0 : -1}
          onClick={() => select(i)}
          onKeyDown={onKeyDown}
        >
          {item.label}
        </button>
      ))}
      {indicator && (
        <span
          className={'dtabs__ink' + (ink.animate ? '' : ' is-instant')}
          aria-hidden="true"
          style={{ '--ink-x': `${ink.x}px`, '--ink-w': `${ink.w}px` }}
        />
      )}
    </div>
  );

  const panelEls = items.map((item, i) => {
    const on = i === index;
    const cls = [item.panelClassName, on && interacted && !reduceMotion && animateClass].filter(Boolean).join(' ');
    return (
      <div
        key={item.panelId}
        className={cls || undefined}
        style={item.panelStyle}
        role="tabpanel"
        id={item.panelId}
        aria-labelledby={item.id}
        hidden={!on}
      >
        {item.content}
      </div>
    );
  });

  const body = (
    <>
      {tablist}
      {panels ? <div {...panels}>{panelEls}</div> : panelEls}
    </>
  );

  if (!wrapper) return body;
  return (
    <div {...wrapper} data-dir={dir}>
      {body}
    </div>
  );
}
