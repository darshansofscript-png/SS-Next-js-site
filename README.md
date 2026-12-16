# SOFSCRIPT website (Next.js)

The SOFSCRIPT marketing site, migrated from the single-file preview build (`legacy/index.html`)
to Next.js 16 (App Router, React 19, TypeScript). Content, class names, styles and assets are
carried over unchanged; the behaviour of `site.js`, `v4.js` and `aura-blob.js` is now React.

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck  # tsc --noEmit
npm run build && npm start
```

## Routes

| Path | Legacy hash route |
|---|---|
| `/` | `#home` |
| `/about` | `#about` |
| `/solutions` (`/services` redirects here) | `#solutions` |
| `/solutions/hospital-operations`, `clinical-documentation`, `laboratory`, `pharmacy-inventory`, `billing-revenue`, `interoperability` | `#sol-*` |
| `/products` | `#products` |
| `/products/hmis`, `lis`, `mobile`, `totem`, `slate`, `inventory-basket`, `lite` | `#careworks-hmis` … |
| `/industries`, `/resources`, `/contact`, `/design-system` | same names |

All pages are statically prerendered. `/api/contact` is the only server route. The legacy site
has no "Services" section; its equivalent is **Solutions**, so `/services` permanently
redirects to `/solutions`.

## Structure

```
src/
  app/                 routes (page.tsx per route: metadata + page content), layout, template,
                       not-found, error, sitemap, robots, icon, api/contact
  content/pages/       page markup, one server component per route (generated, see below)
  content/navigation.ts header, drawer and footer links
  components/
    layout/            Header, Navigation (mega menus), MobileMenu (drawer), Footer, Logo
    ui/                Tabs (the one tab system), Accordion, Modal, ThemeToggle, BackToTop
    effects/           HeroAura, BlobBackground (eclipse blob, see "Hero aura"), ScrollReveal,
                       Parallax, CardGlow, SplitText, IntroOverlay, RouteTransition
    sections/          ContactForm, ProductFinder, generated/ (EditionPicker, ProductIndex)
  hooks/               usePrefersReducedMotion, useCursorPreview
  lib/                 routes, metadata, theme boot script, contact validation, focus helpers
  app/globals.css      Tailwind entry: layer order and imports (see "Styling")
  styles/              theme.css (Tailwind @theme + variants), tokens.css, base.css,
                       components.css, contextual.css, properties.css
  assets/img/          photos (served through next/image: AVIF/WebP, responsive sizes, blur)
legacy/                the original files, kept for reference; legacy/tools/convert.mjs
```

Only components that need the browser are client components; every page body is a server
component.

### Page content and the converter

`src/content/pages/*.tsx`, the route `page.tsx` files, `src/lib/routes.ts`,
`src/components/layout/Logo.tsx` and `src/components/sections/generated/*` were produced from
`legacy/index.html` by the one-off converter (`legacy/tools/convert.mjs`), then rewritten to
Tailwind utilities. They are the source of truth: **edit them directly**. The `migrate:legacy`
script was removed, because re-running the converter would bring back class names whose CSS
no longer exists.

## Styling (Tailwind CSS v4)

Tailwind 4 runs through `@tailwindcss/turbopack` (`turbopack.rules` in `next.config.ts`). Most
styling is utility classes in the markup; the original look is unchanged (every route was
pixel-compared in light/dark at 1440 and 390 px against the pre-Tailwind build).

- **No preflight.** Only Tailwind's theme and utilities are imported. The site's own reset is
  `base.css`; preflight's `[hidden] { display: none !important }` breaks the cross-fading tabs.
- **Layer order** (`globals.css`): `theme → base → components → utilities → contextual`.
  `components.css` holds classes toggled from JS (`is-open`, tabs, `.btn` variants …) and
  low-specificity patterns; `contextual.css` holds rules that depend on context (descendant
  selectors, `:hover` of a parent, `!important` overrides) and therefore can't be utilities.
- **Tokens as utilities.** Every primitive and semantic colour token is a Tailwind colour:
  `text-text-primary`, `bg-surface-primary`, `border-border-default`, `bg-brand-primary-800` …
  Tailwind's default palette is switched off, so only brand colours exist.
- **Variants.** `dark:` / `light:` follow `<html data-theme>`. Breakpoints match the original
  CSS exactly: `max1180:` = `@media (max-width: 1180px)`, `min1024:` = `(min-width: 1024px)`, etc.
  (Tailwind's own `max-*` excludes the edge pixel, so it is not used.)
- `container` is the site's class, not Tailwind's utility (`@source not inline('container')`).

## Theme

Light and dark use the semantic tokens in `tokens.css` (primitive 0–950 scales, 500 = base).
The inline boot script (`src/lib/theme.ts`) applies the saved choice or the OS preference to
`<html data-theme>` before first paint, so there is no flash. The toggle saves to
`localStorage` (`sofscript-theme`); with no saved choice, OS changes are followed.

## Motion

All reveal and scroll motion is class-based CSS driven by IntersectionObserver
(`ScrollReveal`, `Parallax`) or one rAF per frame; nothing re-renders React on scroll.
`prefers-reduced-motion` shows everything immediately, stops parallax and the aura, and turns
CSS animation off (`base.css`, `contextual.css`). The intro overlay plays once per full page load.

## Accessibility

Target: WCAG 2.1 AA. axe-core reports no violations on any route (light and dark, desktop and
mobile). Keyboard behaviour that axe can't test was checked by hand:

- "Skip to content" moves focus to `<main>`; every tab stop shows the focus ring.
- Mega menus open with Enter and close with Escape, returning focus to their button.
- The mobile drawer and the modal keep Tab inside while open (`src/lib/focus.ts`), close on
  Escape and give focus back to the button that opened them; the page behind the drawer is
  `inert`.
- Tabs follow the ARIA tabs pattern (arrow keys, Home/End); wide tables scroll with the keyboard.
- `prefers-reduced-motion` is honoured everywhere (see "Motion").

## Hero aura

`<HeroAura>` (layout) is the only aura on the site: an "eclipse" blob (a WebGL sphere of
noise-warped shells with a glowing rim, `src/components/effects/BlobBackground.tsx` + `.css`,
no dependencies) in one layer behind the page. The layer fades continuously as the current
page's hero scrolls away (smoothstep, no jumps), pauses rendering when the hero is off screen,
and draws one still frame for reduced motion.

**Every setting** is in the commented `AURA` object at the top of
`src/components/effects/HeroAura.tsx`:

- `shared`: motion, size (with a multiplier for small screens), position, shells, light, grain,
  cursor and performance.
- `light` / `dark`: the three colours (rim → mid → deep), each with its own intensity, and the
  opacity for that theme. Either can also override any `shared` value for that theme only.
  Colours accept any CSS colour or a brand token (`var(--color-brand-…)`).
- `layer`: which heroes get the aura, `margin` (top/right/bottom/left: the area the blob is
  centred and sized in; it always stays round), scroll fade with scale-down, reduced motion,
  hiding on small screens. `heroPaddingTop` sets the space above the hero text on desktop
  (default `var(--hero-pt)`). `layer.mobile` applies below `shared.mobileBreakpoint`: its own
  `margin` (by default a screen-wide square under the header) and `heroPaddingTop`, which pushes
  the hero text below the blob (raise it if you make the blob bigger on phones).

Backups (not built or linted): the previous ring aura in `backups/hero-aura-ring-2026-12-16/`,
and the aura files from before the code cleanup in `backups/aura-before-cleanup-2026-12-16/`.

**React Bits Pro is not installed.** The licence key was not available during the migration,
so the aura is drawn by our own renderer. To switch to the licensed component:

1. Put `REACTBITS_LICENSE_KEY` in `.env.local`.
2. `npx react-bits-pro init` (registers the React Bits registries in `components.json`).
3. `npx shadcn@latest add @reactbits-starter/aura-blob-css` (the `-css` variant needs no Tailwind).
4. Render the installed `<AuraBlob>` in `src/components/effects/HeroAura.tsx` in place of
   `<BlobBackground>` (the configurator values are kept in a comment there; pass
   `backgroundColor="transparent"`), and delete `BlobBackground`.

## Contact form

`ContactForm` sends `name`, `designation`, `email`, `phone`, `org` (hospital / clinic name),
`city` and `message`; all but `designation` are required. The validation rules are shared with
the server in `src/lib/contact.ts`. It posts to `/api/contact`, which validates again and
forwards JSON to `CONTACT_WEBHOOK_URL` (optional Bearer `CONTACT_WEBHOOK_TOKEN`).
**Without `CONTACT_WEBHOOK_URL` the API answers 503 and the form shows a delivery error with
the phone number and email; it never reports a false success.** A hidden honeypot field
drops simple bots. See `.env.example`.

A Cloudflare Turnstile CAPTCHA (`src/components/ui/Turnstile.tsx`) sits above the Send button.
The form will not submit without a token, and the API verifies every token with Cloudflare
before forwarding. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`; without
them the form shows "security check could not load" and the API answers 503. The widget follows
the site's light/dark theme and is reset after every submit, because tokens are single-use.

## Before launch

- Photos in `src/assets/img/` are AI-generated 1024 px placeholders marked "Dummy image"
  (full-size originals and the slot list are in `legacy/CHANGES.md`). Replace the files, then
  delete the `.ph--photo::after` chip rule in `contextual.css`.
- Product-mockup backdrops reference `--backdrop-a/b/c`, which were never defined in the
  original CSS, so those soft colour glows have never rendered (the plain tertiary background
  shows). Define the three variables if the glow is wanted; the conversion kept the behaviour.
- Product visuals are illustrative interfaces labelled "Sample data"; swap for approved
  screenshots if preferred (each slot keeps its brief as a comment).
- Contact success message: the legacy copy described a preview build, so the success text
  ("Thank you. A CAREWORKS® specialist will contact you…") is new and needs approval.
- Pattern tiles: the legacy CSS referenced `assets/patterns/*.svg`, which were never supplied
  and are used by no page; those dead rules were removed.
