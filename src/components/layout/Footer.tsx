import Link from 'next/link';
import { CONTACT, PRODUCT_ORDER, SOLUTIONS } from '@/content/navigation';

const SOCIAL = [
  {
    label: 'SOFSCRIPT on LinkedIn',
    href: 'https://www.linkedin.com/company/sofscript-systems-and-services-ltd/',
    path: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4v11H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2 3.77-2 4.03 0 4.77 2.6 4.77 6v5.4h-4v-4.8c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.88h-4z',
  },
  {
    label: 'SOFSCRIPT on Facebook',
    href: 'https://www.facebook.com/careworkshmis/',
    path: 'M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.46A21 21 0 0 0 14.3 4.3c-2.3 0-3.8 1.4-3.8 3.96v2.24H7.9v3h2.6V21z',
  },
  {
    label: 'SOFSCRIPT on Instagram',
    href: 'https://www.instagram.com/sofscript_systems/',
    path: 'M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 3.6c2.7 0 3 0 4.1.06 2.7.12 4 1.4 4.1 4.1.06 1.1.06 1.4.06 4.1s0 3-.06 4.1c-.12 2.7-1.4 4-4.1 4.1-1.1.06-1.4.06-4.1.06s-3 0-4.1-.06c-2.7-.12-4-1.4-4.1-4.1C3.6 15 3.6 14.7 3.6 12s0-3 .06-4.1c.12-2.7 1.4-4 4.1-4.1C8.9 3.6 9.3 3.6 12 3.6z',
  },
];

export default function Footer() {
  return (
    <footer className="footer footer--big relative overflow-hidden pt-(--space-20) [border-top-style:solid] border-t-border-default [border-image:none] [--footer-bg:var(--color-brand-primary-800)] [--footer-text:var(--color-brand-primary-100)] [--footer-muted:var(--color-brand-primary-200)] [--footer-line:color-mix(in_srgb,var(--color-neutral-0)_16%,transparent)] [background:var(--footer-bg)] text-(color:--footer-muted) border-t-0 print:hidden">
      <div className="container w-[min(var(--container),100%_-_2_*_var(--page-x))] mx-auto relative">
        <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-y-6 gap-x-[clamp(32px,6vw,96px)] items-start max680:grid-cols-1">
          <h2 className="footer__headline leading-[1.04] tracking-[-.03em] text-neutral-0 max-w-[15ch] [overflow-wrap:anywhere]">See CAREWORKS® with your own workflows.</h2>
          <div className="footer__cta-row flex flex-col items-start gap-5 m-0 pt-[.4em]">
            <p>
              Request a free demo or speak to a CAREWORKS® specialist. Healthcare technology since 1996, for hospitals and
              laboratories in India and Kuwait.
            </p>
            <Link className="footer__pill" href="/contact">
              Request a demo
            </Link>
          </div>
        </div>
        <nav className="footer__grid relative z-1 grid grid-cols-[1.5fr_repeat(4,minmax(0,1fr))] gap-(--space-8) max1024:grid-cols-3 max680:grid-cols-2 [overflow-wrap:anywhere]" aria-label="Footer">
          <div>
            <h2>PRODUCTS</h2>
            <ul>
              {PRODUCT_ORDER.map((p) => (
                <li key={p.href}>
                  <Link href={p.href}>{p.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Solutions</h2>
            <ul>
              {SOLUTIONS.map((s) => (
                <li key={s.href}>
                  <Link href={s.href}>{s.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Company</h2>
            <ul>
              <li>
                <Link href="/about">About us</Link>
              </li>
              <li>
                <Link href="/industries">Industries</Link>
              </li>
              <li>
                <Link href="/resources">Resources</Link>
              </li>
              <li>
                <a href="https://www.sofscript.com/open-positions/" target="_blank" rel="noopener">
                  Careers
                </a>
              </li>
              <li>
                <a href="https://www.sofscript.com/partner-program/" target="_blank" rel="noopener">
                  Partner program
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2>Contact</h2>
            <ul>
              <li>
                <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              </li>
              <li>
                <a href={`mailto:${CONTACT.info}`}>{CONTACT.info}</a>
              </li>
              <li>
                <a href={`mailto:${CONTACT.inquiry}`}>{CONTACT.inquiry}</a>
              </li>
              <li className="text-[length:14px] leading-[1.6] mt-1.5 text-(color:--footer-muted)">
                Kailash Industrial Estate, Park-Side Road
                <br />
                Vikhroli West, Mumbai, India
              </li>
            </ul>
          </div>
        </nav>
        <div className="footer__legal relative z-1 flex flex-wrap justify-between gap-3 mt-(--space-12) py-(--space-6) border-t [border-top-style:solid] text-(length:--text-caption) text-(color:--footer-muted) border-t-(color:--footer-line)">
          <span>© 2026 Sofscript Systems &amp; Services Ltd. All rights reserved.</span>
          <div className="social flex gap-2.5 mt-(--space-6)">
            {SOCIAL.map((s) => (
              <a key={s.href} href={s.href} target="_blank" rel="noopener" aria-label={s.label}>
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
          <div>
            <a href="https://www.sofscript.com/privacy-policy/" target="_blank" rel="noopener">
              Privacy policy
            </a>
            <a href="https://www.sofscript.com/terms-and-conditions/" target="_blank" rel="noopener">
              Terms and conditions
            </a>
            <Link href="/design-system">Design system</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
