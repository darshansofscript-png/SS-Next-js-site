'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

export interface FinderResult {
  tag: string;
  name: string;
  text: string;
  href: string;
  cta: string;
}

interface ProductFinderProps {
  className?: string;
  heading: string;
  groupLabel: string;
  placeholder: string;
  options: { value: string; label: string }[];
  results: Record<string, FinderResult>;
}

/* Products page: pick a hospital size, see the recommended CAREWORKS® edition. */
export default function ProductFinder({ className, heading, groupLabel, placeholder, options, results }: ProductFinderProps) {
  const [choice, setChoice] = useState<string | null>(null);
  const reduceMotion = usePrefersReducedMotion();
  const result = choice ? results[choice] : null;

  return (
    <div className={className} id="finder">
      <div className="stack on-pat">
        <h2 className="text-(length:--text-h2) leading-(--lh-h2) tracking-(--ls-h2) font-(weight:--font-weight-bold)">{heading}</h2>
        <div className="seg flex flex-wrap gap-2" role="group" aria-label={groupLabel}>
          {options.map((o) => (
            <button key={o.value} type="button" aria-pressed={choice === o.value} onClick={() => setChoice(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div
        /* keyed on the choice so the entrance animation replays on every change */
        key={choice ?? 'none'}
        className={'finder__out on-pat' + (result && !reduceMotion ? ' tabpanel is-in' : '')}
        id="finder-out"
        aria-live="polite"
      >
        {result ? (
          <>
            <p className="eyebrow inline-flex items-center text-[length:0.9375rem] tracking-[0] normal-case font-medium text-text-secondary gap-0">{result.tag}</p>
            <h3 className="text-(length:--text-h3) leading-(--lh-h3) tracking-(--ls-h3) font-(weight:--font-weight-semibold)" style={{ marginTop: 12 }}>
              {result.name}
            </h3>
            <p className="muted text-text-secondary" style={{ marginTop: 8 }}>
              {result.text}
            </p>
            <Link className="link-arrow text-(length:--text-body-sm) no-underline inline-flex items-center gap-[.5em] self-start w-fit py-[.5em] px-[.9em] rounded-full text-interactive-link-default font-semibold bg-[color:color-mix(in_srgb,currentColor_8%,transparent)] bg-none [transition:background-color_var(--dur-base)_var(--ease-standard)] hover:bg-[color:color-mix(in_srgb,currentColor_14%,transparent)] hover:bg-none focus-visible:outline-none focus-visible:shadow-(--focus-ring)" href={result.href} style={{ marginTop: 16, display: 'inline-flex' }}>
              {result.cta}
            </Link>
          </>
        ) : (
          <p className="muted text-text-secondary">{placeholder}</p>
        )}
      </div>
    </div>
  );
}
