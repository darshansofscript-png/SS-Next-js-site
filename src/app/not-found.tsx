import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: { absolute: 'Page not found · SOFSCRIPT' },
  robots: { index: false },
};

export default function NotFound() {
  return (
    <section className="v3hero nf relative isolate overflow-visible min-h-[60vh] grid content-center py-[clamp(64px,10vw,140px)]" aria-labelledby="h-404">
      <div className="container w-[min(var(--container),100%_-_2_*_var(--page-x))] mx-auto">
        <div className="v3hero__grid overflow-visible grid-cols-1 gap-0 items-start mb-0">
          <h1 className="v3hero__title text-(length:--fs-67) leading-[1.05] tracking-[-.03em] font-bold max-w-[20ch] overflow-visible mb-0 pb-0" id="h-404">
            Page not found.
          </h1>
          <div className="v3hero__side overflow-visible mt-[1em]">
            <p className="lead text-(length:--text-body-lg) leading-(--lh-body-lg) text-text-secondary max-w-[64ch]">The page you are looking for has moved or does not exist.</p>
            <div className="h3row flex flex-wrap gap-3 mt-8">
              <Link className="btn btn--primary btn--lg " href="/">
                Go to the homepage
              </Link>
              <Link className="btn btn--secondary btn--lg " href="/products">
                Explore products
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
