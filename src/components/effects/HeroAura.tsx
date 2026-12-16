'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import BlobBackground from '@/components/effects/BlobBackground';
import type { BlobBackgroundProps, BlobParams } from '@/components/effects/BlobBackground';
import { useTheme } from '@/components/ui/ThemeToggle';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/* The hero aura: an "eclipse" blob (BlobBackground) behind the hero of every page that has one.
   - One full-width layer behind the page (no pointer events), so the glow sits behind all hero
     text and buttons.
   - As the hero scrolls away the layer fades (and optionally shrinks) into the page, reaching
     zero exactly as the hero leaves, and the renderer pauses.
   - Opacity/scale are written to the layer's style from a rAF-throttled scroll handler, so
     scrolling causes no React re-renders.
   Backups: the previous ring aura is in backups/hero-aura-ring-2026-12-16/, and the files from
   before this cleanup are in backups/aura-before-cleanup-2026-12-16/. */

/** One blob colour: any CSS colour or a brand token such as 'var(--color-brand-accent-500)'. */
type AuraColour = { colour: string; intensity: number };
type AuraSettings = BlobParams &
  Required<
    Pick<BlobBackgroundProps, 'cursorInteraction' | 'cursorTilt' | 'cursorGlow' | 'adaptiveQuality' | 'targetFps' | 'maxFps' | 'dpr' | 'offsetX' | 'offsetY'>
  > & {
    mobileRadiusScale: number;
    mobileBreakpoint: number;
  };
type ThemeSettings = Partial<AuraSettings> & {
  /** rim → mid → deep (the colours drift around the blob in this order) */
  colours: { rim: AuraColour; mid: AuraColour; deep: AuraColour };
  /** opacity of the whole blob, 0–1 */
  opacity: number;
};

/* ═════════════════════════════════════════════ CONTROLS ═════════════════════════════════════════════
   Everything about the aura is set here. All values update live in `npm run dev`.
   `shared` applies to both themes. `light` / `dark` set the colours and opacity for that theme, and
   can override any `shared` value for that theme only (e.g. add `gain: 1.6` to `dark`). */
type Margin = { top: number | string; right: number | string; bottom: number | string; left: number | string };
const AURA: { shared: AuraSettings; light: ThemeSettings; dark: ThemeSettings; layer: {
  heroSelector: string;
  margin: Margin;
  heroPaddingTop: number | string;
  mobile: { margin: Margin; heroPaddingTop: number | string };
  zIndex: number;
  fadeDistance: number;
  shrink: number;
  fadeTransitionMs: number;
  pauseOffscreen: boolean;
  reducedMotion: 'still' | 'hide';
  hideBelow: number;
} } = {
  shared: {
    /* ── motion ── */
    speed: 0.2, //            flow speed of the swirling shells (0 = frozen)
    hueDrift: 3.5, //         how fast the colours travel around the blob
    stagger: 0.9, //          phase offset between shells, so each moves differently
    pulse: 0, //              breathing amplitude (0 = off)
    pulseRate: 1.1, //        breathing speed

    /* ── size & position ── */
    radius: 4, //             blob size: 3.1 ≈ radius 29 % of the shorter screen side, 4.5 ≈ 43 %, 6 ≈ 62 %
    mobileRadiusScale: 1, // radius multiplier on small screens
    mobileBreakpoint: 600, //  px; "small screen" means narrower than this
    cameraDistance: 11.8, //  camera distance (larger = smaller blob, flatter perspective)
    focal: 1, //              zoom
    offsetX: 0, //            move off-centre, share of width  (-0.5 left … 0.5 right)
    offsetY: 0, //            move off-centre, share of height (-0.5 top … 0.5 bottom)

    /* ── shells ── */
    layers: 6, //            concentric shells, 1–32 (more = richer interior, more GPU work)
    density:  1.2, //          emission density of the shells
    softness: 0.35, //       rim softness (lower = thinner, brighter rim)
    warp: 0.8, //             how much the shells wobble and swirl
    warpScale: 0.5, //        size of the wobble pattern (larger = finer detail)
    filaments: 0.25, //        thin curling strands mixed in (0–1)
    contrast: 0.3, //        0 = smooth haze, 1 = wispy

    /* ── light ── */
    backlight: 0.5, //       glow around and through the sphere
    gain: 1.2, //             brightness multiplier
    exposure: 130, //         tone-mapping exposure in % (100 = neutral)

    /* ── grain ── */
    grain: 0.075, //           film-grain strength (0 = off)
    grainSize: 1, //          grain cell size in px
    grainRate: 6, //          grain refreshes per second (0 = static)

    /* ── cursor ── */
    cursorInteraction: true, // react to the mouse
    cursorTilt: 0.05, //      how far the blob moves away from the mouse: share of the mouse's distance from the centre (0 = stays put, 0.15 ≈ 100px with the mouse at the screen edge)
    cursorGlow: 0.1, //      how much the rim lights up near the mouse

    /* ── performance ── */
    adaptiveQuality: true, // lower the resolution when frames drop
    targetFps: 60,
    maxFps: 120, //           hard frame-rate cap
    dpr: 2, //                max pixel density rendered
  },

  light: {
    /* intensity: how strongly each colour shows (1 = as is, 0 = hidden, 1.5 = stronger) */
    colours: {
      rim:  { colour: '#de402e', intensity: 1 },
      mid:  { colour: '#793f55', intensity: 1 },
      deep: { colour: '#373d76', intensity: 1 },
    },
    opacity: 0.8,
  },

  dark: {
    colours: {
      rim:  { colour: '#e94836', intensity: 1 },
      mid:  { colour: '#a7587c', intensity: 1 },
      deep: { colour: '#5b63bd', intensity: 1 },
    },
    opacity: 0.75,
  },

  layer: {
    heroSelector: '.h3hero, .v3hero', // pages whose hero gets the aura
    /* The area the blob is centred and sized in, inset from the first screen's edges (page top,
       sides, bottom of the window). px number or any CSS length ('10%', '5vw'); negative values
       reach outside (top -200 extends above the page top, keeping the blob centred under the
       header). The blob always stays round: it is sized from the area's shorter side and
       centred in it, so margins move and resize it but never squeeze it. */
    margin: { top: -50, right: 0, bottom: 0, left: 0 },
    /* space above the hero text on larger screens: px number or any CSS length ('120px', '8vw');
       'var(--hero-pt)' = the site's default (40–72px) */
    heroPaddingTop: '8vw',
    /* Small screens (narrower than `shared.mobileBreakpoint`): the blob sits at the top, just under
       the site header (64px tall), and the hero text starts below it instead of on top of it. */
    mobile: {
      /* a square area as wide as the screen, starting under the header (100% = window height) */
      margin: { top: 64, right: 0, bottom: 'calc(100% - 64px - 100vw)', left: 0 },
      /* space above the hero text; '90vw' clears the blob at radius 4 (raise it if you make the blob bigger) */
      heroPaddingTop: '40vw',
    },
    zIndex: -1,
    fadeDistance: 0.8, //      fully faded once this share of the hero has scrolled past
    shrink: 0.4, //            how much it scales down while fading (0 = none, 0.4 = to 60 %), around the blob's centre
    fadeTransitionMs: 120, //  smoothing of the scroll fade
    pauseOffscreen: true, //   stop rendering when the hero is off screen (saves battery)
    reducedMotion: 'still', // visitors who prefer reduced motion: 'still' frame or 'hide'
    hideBelow: 0, //           px; hide the aura on screens narrower than this (0 = always show)
  },
};
/* ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

/* For reference, values chosen in the React Bits Pro configurator for the licensed <AuraBlob>
   (same prop names as `shared`; not tested with this renderer, whose exposure scale may differ):
   { speed: 0.15, layers: 3, stagger: 0, radius: 3, density: 1.45, softness: 0.076, warp: 0.66,
     warpScale: 0.7, gain: 2.6, exposure: 20, contrast: 3, cameraDistance: 11.4, focal: 0.85,
     hueDrift: 0, pulse: 0.09, pulseRate: 0.2, grain: 0.03, cursorTilt: 0.35 } */

/** Whether a media query matches (false during server render and hydration). */
function useMatches(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** A px number or a CSS length as a CSS value. */
const cssLength = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

export default function HeroAura() {
  const pathname = usePathname();
  const layerRef = useRef<HTMLDivElement>(null);
  const scalerRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  /* which page's hero is on screen (keyed by path, so a page without a hero reads as off) */
  const [visibleOn, setVisibleOn] = useState<string | null>(null);
  const theme = useTheme();
  const reduceMotion = usePrefersReducedMotion();
  const heroOnScreen = visibleOn === pathname;
  const { layer } = AURA;

  const { colours, opacity, mobileRadiusScale, mobileBreakpoint, ...settings } = { ...AURA.shared, ...AURA[theme] };
  const small = useMatches(`(max-width: ${mobileBreakpoint - 0.02}px)`);
  const narrow = useMatches(layer.hideBelow ? `(max-width: ${layer.hideBelow - 0.02}px)` : 'not all');
  const hidden = narrow || (reduceMotion && layer.reducedMotion === 'hide');

  /* follow this page's hero */
  useEffect(() => {
    const el = layerRef.current;
    const scaler = scalerRef.current;
    const area = areaRef.current;
    const hero = document.querySelector<HTMLElement>(`main :is(${layer.heroSelector})`);
    if (!el || !scaler || !area) return;
    if (!hero) {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const r = hero.getBoundingClientRect();
      /* 0 at the top of the page → 1 once `fadeDistance` of the hero has scrolled past */
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * layer.fadeDistance)));
      const eased = 1 - p * p * (3 - 2 * p); // smoothstep: soft start, soft landing
      el.style.opacity = eased.toFixed(3);
      /* scales down in step with the fade, around the blob's centre (uniform, so it stays round) */
      scaler.style.transformOrigin = `${area.offsetLeft + area.offsetWidth / 2}px ${area.offsetTop + area.offsetHeight / 2}px`;
      scaler.style.transform = `scale(${(1 - layer.shrink * (1 - eased)).toFixed(4)})`;
      el.style.visibility = eased < 0.005 ? 'hidden' : 'visible';
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([entry]) => setVisibleOn(entry.isIntersecting ? pathname : null));
    io.observe(hero);
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [pathname, layer.heroSelector, layer.fadeDistance, layer.shrink]);

  return (
    <div
      ref={layerRef}
      className="hero-aura absolute inset-x-0 top-0 bottom-0 pointer-events-none [will-change:opacity] print:hidden"
      style={{ zIndex: layer.zIndex, transition: `opacity ${layer.fadeTransitionMs}ms linear` }}
      aria-hidden="true"
    >
      {/* scaled on scroll, around the blob's centre */}
      <div ref={scalerRef} className="absolute inset-0 [will-change:transform]" style={{ transition: `transform ${layer.fadeTransitionMs}ms linear` }}>
      {/* the blob area (invisible): the blob is centred in it and sized from its shorter side */}
      <div ref={areaRef} className="absolute invisible" style={small ? layer.mobile.margin : layer.margin} />
      {/* space above the hero text, desktop and small screens (server-rendered, so no jump on load) */}
      <style>{`main :is(${layer.heroSelector}) { padding-top: ${cssLength(layer.heroPaddingTop)}; }
@media (max-width: ${mobileBreakpoint - 0.02}px) { main :is(${layer.heroSelector}) { padding-top: ${cssLength(layer.mobile.heroPaddingTop)}; } }`}</style>
      {!hidden && (
        <BlobBackground
          {...settings}
          areaRef={areaRef}
          theme={theme}
          radius={settings.radius * (small ? mobileRadiusScale : 1)}
          color={colours.rim.colour}
          midColor={colours.mid.colour}
          deepColor={colours.deep.colour}
          strength={[colours.rim.intensity, colours.mid.intensity, colours.deep.intensity]}
          opacity={opacity}
          /* no cursor reaction (and no redraws) while the hero is off screen or motion is reduced */
          cursorInteraction={settings.cursorInteraction && heroOnScreen && !reduceMotion}
          /* reduced motion: one still frame */
          paused={reduceMotion || (layer.pauseOffscreen && !heroOnScreen)}
        />
      )}
      </div>
    </div>
  );
}
