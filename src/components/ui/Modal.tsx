'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { focusWhenReady, trapFocus } from '@/lib/focus';

interface ModalProps {
  id: string;
  labelledBy: string;
  trigger: ReactNode;
  triggerClassName?: string;
  boxClassName?: string;
  /** Box content. Any element inside with a `data-close` attribute closes the modal. */
  children: ReactNode;
}

/* Dialog with backdrop, Escape to close, Tab kept inside, focus moved in on open and restored on close.
   Visuals and the open transition come from .modal / .modal.is-open in site.css. */
export default function Modal({ id, labelledBy, trigger, triggerClassName, boxClassName, children }: ModalProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      /* .modal fades in and its visibility flips during the transition; an element is only
         focusable once visible, so focus on the first frame where it is (max ~0.5 s). */
      const cancelFocus = focusWhenReady(() => boxRef.current?.querySelector<HTMLElement>('button, a, input'));
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setOpen(false);
        if (e.key === 'Tab') trapFocus(e, boxRef.current);
      };
      document.addEventListener('keydown', onKey);
      return () => {
        cancelFocus();
        document.removeEventListener('keydown', onKey);
      };
    }
    if (wasOpen.current) triggerRef.current?.focus();
  }, [open]);

  const onBackdrop = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) setOpen(false);
  };
  const onBoxClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-close]')) setOpen(false);
  };

  return (
    <>
      <button ref={triggerRef} className={triggerClassName} type="button" onClick={() => setOpen(true)}>
        {trigger}
      </button>
      <div
        className={'modal' + (open ? ' is-open' : '')}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        inert={!open}
        onClick={onBackdrop}
      >
        <div ref={boxRef} className={boxClassName} onClick={onBoxClick}>
          {children}
        </div>
      </div>
    </>
  );
}
