import { Fragment } from 'react';

/* Word masks for [data-split] headings. Rendered on the server; ScrollReveal adds .is-in
   when the heading enters the viewport and the CSS (v3.css) slides each word up in turn.
   The heading itself carries aria-label, so the words are hidden from assistive tech. */
export default function SplitText({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return words.map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="w" aria-hidden="true">
        <span style={{ '--i': start + i }}>{word}</span>
      </span>
    </Fragment>
  ));
}
