'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import AuraBlob from '@/components/react-bits/AuraBlob';
import type { AuraBlobProps } from '@/components/react-bits/AuraBlob';
import { useTheme } from '@/components/ui/ThemeToggle';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/* The one hero aura on the site.
   - One full-width layer behind the page (no pointer events), so the glow sits behind all hero
     text and buttons on every page that has a hero.
   - As the page's hero scrolls away the layer fades and shrinks continuously into the page
     background, reaching zero exactly as the hero leaves (no jump), and the renderer pauses.
   - Opacity/scale are written to the layer's style from a rAF-throttled scroll handler, so
     scrolling causes no React re-renders.
   - Colours come from the SOFSCRIPT brand tokens and are re-read when the theme changes. */

/** One ring colour and how strongly it shows (0 = invisible; 'glow' mode: peak opacity, ≈ 0.15–0.8). */
type AuraColour = { colour: string; intensity: number };
type ThemeSettings = Omit<AuraBlobProps, 'color' | 'midColor' | 'deepColor' | 'strength' | 'paused' | 'className'> & {
  /** Cycled accent → mulberry → indigo. */
  colours: { accent: AuraColour; mulberry: AuraColour; indigo: AuraColour };
};

/* ═════════════════════════════════════════════ CONTROLS ═════════════════════════════════════════════
   Everything about the aura is set here. All values update live in `npm run dev`.
   `shared` applies to both themes; `light` / `dark` override any shared value for that theme. */
const AURA: {
  shared: Omit<ThemeSettings, 'colours'>;
  light: ThemeSettings;
  dark: ThemeSettings;
  layer: {
    heroSelector: string;
    extendTop: number;
    zIndex: number;
    fadeDistance: number;
    shrink: number;
    fadeTransitionMs: number;
    pauseOffscreen: boolean;
    reducedMotion: 'still' | 'hide';
    hideBelow: number;
  };
} = {
  shared: {
    /* ── motion ── */
    speed: 1, //               time scale for all movement (0 = frozen, 2 = twice as fast)
    cyclePeriod: 4, //       seconds for one colour cycle (at speed 1)
    sweep: 0.5, //             colour change travels across the ring (0 = whole ring changes at once)
    sweepSpin: 0.5, //        how fast the sweep direction rotates

    /* ── shape ── */
    radius: 0.25, //           ring radius, share of the shorter screen side
    mobileRadiusScale: 1.2, // radius multiplier on small screens
    mobileBreakpoint: 800, //  px; "small screen" means narrower than this
    centerX: 0, //             ring centre offset, share of width  (-0.5 left edge … 0.5 right edge)
    centerY: 0, //             ring centre offset, share of height (-0.5 top … 0.5 bottom)
    centerFill: 0, //        colour inside the ring (0 = hollow ring, 1 = solid disc)
    innerSoftness: 0.2, //   how far the glow reaches inwards from the ring
    outerSoftness: 0.5, //   ring thickness / blur on the outside
    halo: 1, //             share of the wide outer halo (0 = none)
    haloSpread: 0.2, //      how far the halo spreads

    /* ── texture ── */
    haze: 1, //                drifting haze behind the ring (0 = off)
    hazeScale: 1, //           size of the haze clouds
    hazeSpeed: 1, //           drift speed of the haze
    grain: 1, //               anti-banding dither (0 = off)
    opacity: 0.3, //             opacity of the whole aura (0–1)

    /* ── cursor ── */
    cursorInteraction: true, // ring drifts away from the mouse
    cursorTilt: 0.1, //        how far it drifts (share of cursor distance from centre)
    cursorVertical: 0.7, //    vertical drift relative to horizontal
    cursorFollow: 1, //        how quickly it follows (larger = snappier)

    /* ── performance ── */
    adaptiveQuality: true, //  drop resolution when frames are slow
    targetFps: 60,
    dpr: 2, //                 max pixel density rendered
    minDpr: 0.75, //           lowest pixel density adaptive quality may use
  },

  light: {
    /* 'ink' tints the page like ink on paper (original look); 'glow' paints the colours themselves */
    mode:'ink',
    colours: {
      accent:   { colour: 'var(--color-brand-accent-500)',   intensity: 0.5 },
      mulberry: { colour: 'var(--color-brand-mulberry-500)', intensity: 0.5 },
      indigo:   { colour: 'var(--color-brand-indigo-600)',   intensity: 0.5 },
    },
    intensity: 1, // master: multiplies all three colour intensities
  },

  dark: {
    /* 'ink' cannot show on a dark page, so dark uses 'glow' */
    mode: 'ink',
    colours: {
      accent:   { colour: 'var(--color-brand-accent-500)',   intensity: 0.5 },
      mulberry: { colour: 'var(--color-brand-mulberry-400)', intensity: 0.8 },
      indigo:   { colour: 'var(--color-brand-indigo-400)',   intensity: 0.8 },
    },
    intensity: 1, // master: multiplies all three colour intensities
  },

  layer: {
    heroSelector: '.h3hero, .v3hero', // pages whose hero gets the aura
    extendTop: 200, //          px the layer extends above the page top (keeps the ring centred under the header)
    zIndex: -1,
    fadeDistance: 0.5, //      fully faded once this share of the hero has scrolled past
    shrink: 0, //             how much it shrinks while fading (0 = no shrink, 0.3 = to 70 %)
    fadeTransitionMs: 120, //   smoothing of the scroll fade
    pauseOffscreen: true, //    stop rendering when the hero is off screen (saves battery)
    reducedMotion: 'still', //  visitors who prefer reduced motion: 'still' frame or 'hide'
    hideBelow: 0, //            px; hide the aura on screens narrower than this (0 = always show)
  },
};
/* ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

/* For the React Bits Pro switch-over: values chosen in its configurator for the licensed
   component (3D-only props have no equivalent in the interim renderer):
   { speed: 0.15, layers: 3, stagger: 0, radius: 3, density: 1.45, softness: 0.076, warp: 0.66,
     warpScale: 0.7, gain: 2.6, exposure: 20, contrast: 3, cameraDistance: 11.4, focal: 0.85,
     hueDrift: 0, pulse: 0.09, pulseRate: 0.2, grain: 0.03, cursorTilt: 0.35 } */

export default function HeroAura() {
  const pathname = usePathname();
  const layerRef = useRef<HTMLDivElement>(null);
  /* which page's hero is on screen (keyed by path, so a page without a hero reads as off) */
  const [visibleOn, setVisibleOn] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);
  const theme = useTheme();
  const reduceMotion = usePrefersReducedMotion();
  const heroOnScreen = visibleOn === pathname;
  const { layer } = AURA;

  /* follow this page's hero */
  useEffect(() => {
    const el = layerRef.current;
    const hero = document.querySelector<HTMLElement>(`main :is(${layer.heroSelector})`);
    if (!el) return;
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
      el.style.transform = `scale(${(1 - layer.shrink * p).toFixed(4)})`;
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

  /* optional: no aura on narrow screens */
  useEffect(() => {
    if (!layer.hideBelow) return;
    const mq = window.matchMedia(`(max-width: ${layer.hideBelow - 0.02}px)`);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [layer.hideBelow]);

  const { colours, ...themed } = { ...AURA.shared, ...(theme === 'dark' ? AURA.dark : AURA.light) };
  const hidden = narrow || (reduceMotion && layer.reducedMotion === 'hide');

  return (
    <div
      ref={layerRef}
      className="hero-aura inset-x-0 bottom-0 pointer-events-none [transform-origin:50%_50%] [will-change:opacity,transform] absolute print:hidden"
      style={{ top: -layer.extendTop, zIndex: layer.zIndex, transition: `opacity ${layer.fadeTransitionMs}ms linear` }}
      aria-hidden="true"
    >
      {!hidden && (
        <AuraBlob
          {...themed}
          color={colours.accent.colour}
          midColor={colours.mulberry.colour}
          deepColor={colours.indigo.colour}
          strength={[colours.accent.intensity, colours.mulberry.intensity, colours.indigo.intensity]}
          paused={reduceMotion || (layer.pauseOffscreen && !heroOnScreen)}
        />
      )}
    </div>
  );
}
