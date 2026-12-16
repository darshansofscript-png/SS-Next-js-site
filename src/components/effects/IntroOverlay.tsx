'use client';

import { useEffect, useState } from 'react';
import Logo from '@/components/layout/Logo';

/* Logo reveal on a white screen before the first page (legacy sofscript-intro.html).
   Server-rendered so it covers the first paint; plays once per full page load, not on
   client-side navigation. With reduced motion it keeps plain fades (see intro.css).
   The <html> lock classes are added by the boot script in <head>, before first paint. */
const STEPS: [number, string][] = [
  [550, 'is-logo'], // logo blurs into focus
  [2050, 'is-out-logo'], // hold, then logo blurs away
  [2350, 'is-reveal'], // white lifts while the page sharpens
];

export default function IntroOverlay() {
  const [stage, setStage] = useState<string[]>([]);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('ss-intro-lock', 'ss-intro-on');
    const timers = STEPS.map(([ms, cls]) => window.setTimeout(() => setStage((s) => [...s, cls]), ms));
    timers.push(window.setTimeout(() => root.classList.remove('ss-intro-lock'), 2350));
    timers.push(window.setTimeout(() => setGone(true), 3600));
    timers.push(window.setTimeout(() => root.classList.remove('ss-intro-on'), 4400));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      root.classList.remove('ss-intro-lock', 'ss-intro-on');
    };
  }, []);

  if (gone) return null;
  return (
    <div id="ss-intro" className={stage.join(' ') || undefined} aria-hidden="true">
      <div className="ss-intro__mark">
        <Logo className="ss-intro__logo" />
      </div>
    </div>
  );
}
