'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';

export interface AccordionItem {
  id: string;
  question: ReactNode;
  answer: ReactNode;
}

/* Disclosure list. The open/close height animation is pure CSS (grid-template-rows
   0fr → 1fr on .acc__item.is-open, site.css), so it needs no measuring. */
export default function Accordion({ items, className = 'acc' }: { items: AccordionItem[]; className?: string }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={className}>
      {items.map((item) => {
        const isOpen = open.has(item.id);
        return (
          <div key={item.id} className={'acc__item' + (isOpen ? ' is-open' : '')}>
            <button
              type="button"
              className="acc__btn w-full flex justify-between items-center gap-4 py-5 px-0 border-0 bg-transparent bg-none text-left font-bold text-(length:--text-h4) text-text-primary cursor-pointer"
              aria-expanded={isOpen}
              aria-controls={item.id}
              onClick={() => toggle(item.id)}
            >
              {item.question}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <div className="acc__panel grid grid-rows-[0fr] [transition:grid-template-rows_var(--dur-slow)_var(--ease-standard)]" id={item.id} inert={!isOpen}>
              <div>
                <div className="pb-6">{item.answer}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
