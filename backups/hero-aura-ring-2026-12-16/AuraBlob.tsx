'use client';

/* ─────────────────────────────────────────────────────────────────────────────────────────
   INTERIM AURA BLOB — replace with the licensed React Bits Pro component.

   React Bits Pro could not be installed during the migration: the licence key was not
   available to the build environment. This file is a React port of the site's existing
   WebGL aura (a soft glowing ring that drifts between three colours), exposing the React Bits
   <AuraBlob> prop names it can honour plus every tuning value of the port, so <HeroAura>
   does not change when the real component lands.

   To switch (see README.md › Hero aura):
     1. put REACTBITS_LICENSE_KEY in .env.local and register the registry (npx react-bits-pro init)
     2. npx shadcn@latest add @reactbits-starter/aura-blob-css
     3. point the import in src/components/effects/HeroAura.tsx at the installed file
        (or let the CLI overwrite this one) and delete this port.
   Only one aura implementation is ever mounted: HeroAura renders exactly one <AuraBlob>.

   All settings are controlled from the AURA object in src/components/effects/HeroAura.tsx.
   Every prop is live: changing it updates the running animation without a restart
   (except `dpr`, which rebuilds the canvas).
   ───────────────────────────────────────────────────────────────────────────────────────── */

import { useEffect, useRef } from 'react';

export type AuraMode = 'ink' | 'glow';
export type AuraCycle = 'even' | 'original';
type Triple = [number, number, number];

export interface AuraBlobProps {
  /* ── colour ── */
  /** Ring colours, cycled color → midColor → deepColor. Any CSS colour or var(). */
  color?: string;
  midColor?: string;
  deepColor?: string;
  /** 'ink': tints a light page like ink on paper (invisible on dark pages).
      'glow': paints the colours themselves, semi-transparent (works on light and dark). */
  mode?: AuraMode;
  /** Strength of each colour [color, midColor, deepColor]. Raise one to make that colour stronger. */
  strength?: number | Triple;
  /** Overall multiplier on top of `strength`. */
  intensity?: number;
  /** Opacity of the whole canvas (0–1). */
  opacity?: number;

  /* ── motion ── */
  /** Time scale for everything that moves (1 = normal, 0 = frozen). */
  speed?: number;
  /** Seconds (at speed 1) for one full colour cycle through all three colours. */
  cyclePeriod?: number;
  /** 'even': each colour gets an equal share of the cycle (color → mid → deep → color).
      'original': the legacy ping-pong, which spends most of the time on `color`. */
  cycle?: AuraCycle;
  /** 'even' cycle only: share of each colour's turn spent fully on that colour (0 = always blending, 0.9 = quick switches). */
  colourHold?: number;
  /** How much the colour change sweeps across the ring instead of changing all at once (0 = uniform). */
  sweep?: number;
  /** How fast the sweep direction rotates around the ring. */
  sweepSpin?: number;

  /* ── shape ── */
  /** Ring radius as a share of the shorter canvas side. */
  radius?: number;
  /** Radius multiplier below `mobileBreakpoint`. */
  mobileRadiusScale?: number;
  /** Width in px under which `mobileRadiusScale` applies. */
  mobileBreakpoint?: number;
  /** Horizontal / vertical position of the ring centre, as a share of the canvas (0 = centre, ±0.5 = edge). */
  centerX?: number;
  centerY?: number;
  /** How much colour fills the inside of the ring (0 = hollow ring, 1 = solid disc). */
  centerFill?: number;
  /** Softness of the ring's inner edge (larger = glow reaches further inwards). */
  innerSoftness?: number;
  /** Softness of the ring's outer edge (larger = thicker, blurrier ring). */
  outerSoftness?: number;
  /** Share of the outer falloff given to the wide outer halo (0 = no halo). */
  halo?: number;
  /** How far the wide outer halo spreads. */
  haloSpread?: number;

  /* ── haze & grain ── */
  /** Drifting haze behind the ring (0 hides it). */
  haze?: number;
  /** Size of the haze shapes (larger = bigger, smoother clouds). */
  hazeScale?: number;
  /** Speed of the haze drift (relative to `speed`). */
  hazeSpeed?: number;
  /** Film-grain dither that prevents colour banding (1 = one colour step; 0 = off). */
  grain?: number;

  /* ── cursor ── */
  cursorInteraction?: boolean;
  /** How far the ring drifts away from the cursor (share of the cursor's distance from centre). */
  cursorTilt?: number;
  /** Vertical drift relative to horizontal (0 = horizontal only). */
  cursorVertical?: number;
  /** How quickly the ring follows the cursor (per second; larger = snappier). */
  cursorFollow?: number;

  /* ── performance ── */
  paused?: boolean;
  /** Lower the resolution automatically when frames are slow. */
  adaptiveQuality?: boolean;
  targetFps?: number;
  /** Maximum device-pixel ratio rendered. */
  dpr?: number;
  /** Lowest device-pixel ratio adaptive quality may drop to. */
  minDpr?: number;
  className?: string;
}

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uCenter; uniform float uR; uniform float uTime; uniform float uPeriod;
uniform vec3 uInk0; uniform vec3 uInk1; uniform vec3 uInk2; uniform vec3 uStrength;
uniform float uIntensity; uniform float uHaze; uniform float uHazeScale; uniform float uHazeSpeed;
uniform float uGrain; uniform float uMode; uniform float uSweep; uniform float uSpin;
uniform float uEven; uniform float uHold;
uniform float uFill; uniform float uInner; uniform float uOuter; uniform float uHalo; uniform float uHaloSpread;
const float TAU = 6.2831853;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int k = 0; k < 4; k++) { v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return v; }
float phase(float t){ return pow(.5 - .5 * cos(TAU * t / uPeriod), 1.5); }
/* weight of each colour at time t (sums to 1) */
vec3 mixWeights(float t){
  if (uEven > .5) {
    /* even loop: color → mid → deep → color, equal time each, holding on each colour */
    float u = fract(t / uPeriod) * 3.;
    float seg = floor(u);
    float f = smoothstep(uHold * .5, 1. - uHold * .5, fract(u));
    vec3 a = seg < .5 ? vec3(1., 0., 0.) : seg < 1.5 ? vec3(0., 1., 0.) : vec3(0., 0., 1.);
    vec3 b = seg < .5 ? vec3(0., 1., 0.) : seg < 1.5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
    return mix(a, b, f);
  }
  /* original ping-pong */
  float s = phase(t);
  float w1 = smoothstep(0., .5, s), w2 = smoothstep(.4, 1., s);
  return vec3((1. - w1) * (1. - w2), w1 * (1. - w2), w2);
}
float profile(float rho){
  float d = rho - 1.;
  if (d < 0.) return uFill + (1. - uFill) * exp(d / uInner);
  return (1. - uHalo) * exp(-d / uOuter) + uHalo * exp(-d / uHaloSpread);
}
void main(){
  vec2 q = (gl_FragCoord.xy - uCenter) / uR;
  float rho = length(q);
  float ang = uTime * uSpin;
  float x = dot(q, vec2(cos(ang), sin(ang)));
  vec3 w = mixWeights(uTime + uSweep * x / sqrt(1. + .6 * x * x));
  vec3 c = uInk0 * w.x + uInk1 * w.y + uInk2 * w.z;
  float amt = profile(rho) * dot(uStrength, w) * uIntensity;
  float h = 0.;
  if (uHaze > 0.) {
    vec2 hq = q / uHazeScale; float ht = uTime * uHazeSpeed;
    vec2 hw = hq + 3.2 * (vec2(fbm(hq * .22 + vec2(ht * .06, 0.)), fbm(hq * .22 + vec2(3.1, ht * .05))) - .5)
                 + .9 * (vec2(fbm(hq * .7 - vec2(0., ht * .1)), fbm(hq * .7 + vec2(7.7, ht * .08))) - .5);
    float band = exp(-(hw.x * hw.x / 8. + hw.y * hw.y / 49.));
    float lx = abs(hw.x) - 3.2;
    float lobes = exp(-(lx * lx / 4.4 + hw.y * hw.y / 7.));
    h = smoothstep(.3, .6, mix(band, lobes, smoothstep(.3, .9, phase(uTime)))) * uHaze;
  }
  float n = (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255. * uGrain;
  if (uMode < .5) {
    /* ink: subtract the colour's complement from white (light pages only). Capped at full
       strength: beyond it every hue would turn black instead of showing its colour. */
    vec3 k = (1. - c) * min(amt, 1.) + h * (2. / 255.);
    k = max(k + n, 0.);
    float a = clamp(max(max(k.r, k.g), k.b), 0., 1.);
    gl_FragColor = vec4(vec3(a) - min(k, vec3(a)), a);
  } else {
    /* glow: the colour itself, faded in by alpha (light and dark pages) */
    float a = clamp(amt + h * (6. / 255.) + n, 0., 1.);
    gl_FragColor = vec4(c * a, a);
  }
}`;

/** Defaults reproduce the original aura exactly. */
export const AURA_DEFAULTS = {
  mode: 'ink' as AuraMode,
  strength: [0.169, 0.094, 0.073] as number | Triple,
  intensity: 1,
  opacity: 1,
  speed: 1,
  cyclePeriod: 5.6,
  cycle: 'original' as AuraCycle,
  colourHold: 0.4,
  sweep: 0.4,
  sweepSpin: 0.07,
  radius: 0.3,
  mobileRadiusScale: 1.2,
  mobileBreakpoint: 800,
  centerX: 0,
  centerY: 0,
  centerFill: 0.3,
  innerSoftness: 0.212,
  outerSoftness: 0.121,
  halo: 0.22,
  haloSpread: 0.833,
  haze: 1,
  hazeScale: 1,
  hazeSpeed: 1,
  grain: 1,
  cursorInteraction: true,
  cursorTilt: 1,
  cursorVertical: 0.7,
  cursorFollow: 1,
  adaptiveQuality: true,
  targetFps: 60,
  dpr: 2,
  minDpr: 0.75,
};

function toRgb(css: string): Triple {
  const probe = document.createElement('i');
  probe.style.color = css;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const m = getComputedStyle(probe).color.match(/[\d.]+/g);
  probe.remove();
  return m ? [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255] : [1, 1, 1];
}

const UNIFORMS = ['uCenter', 'uR', 'uTime', 'uPeriod', 'uInk0', 'uInk1', 'uInk2', 'uStrength', 'uIntensity', 'uHaze', 'uHazeScale', 'uHazeSpeed', 'uGrain', 'uMode', 'uSweep', 'uSpin', 'uEven', 'uHold', 'uFill', 'uInner', 'uOuter', 'uHalo', 'uHaloSpread'];

export default function AuraBlob({
  color = '#DE402E',
  midColor = '#793F55',
  deepColor = '#755ace',
  dpr: maxDpr = AURA_DEFAULTS.dpr,
  opacity = AURA_DEFAULTS.opacity,
  paused = false,
  className,
  ...rest
}: AuraBlobProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /* live settings read by the render loop every frame, so any change applies without a restart */
  const settings = { ...AURA_DEFAULTS, ...stripUndefined(rest), paused };
  const live = useRef(settings);
  const colours = useRef<[string, string, string]>([color, midColor, deepColor]);
  const api = useRef<{ start: () => void; stop: () => void; draw: () => void; setColours: () => void } | null>(null);

  useEffect(() => {
    live.current = settings;
    if (!api.current) return;
    if (paused) {
      api.current.stop();
      api.current.draw();
    } else api.current.start();
  });

  useEffect(() => {
    colours.current = [color, midColor, deepColor];
    api.current?.setColours();
  }, [color, midColor, deepColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const U: Record<string, WebGLUniformLocation | null> = {};
    const build = () => {
      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG);
      const prog = gl.createProgram();
      if (!vs || !fs || !prog) return false;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const n of UNIFORMS) U[n] = gl.getUniformLocation(prog, n);
      return true;
    };
    if (!build()) return;

    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    let vw = 1, vh = 1, t = 0, last = 0, slow = 0, raf = 0, running = false;
    const offset = [0, 0], target = [0, 0];

    const size = () => {
      const r = canvas.getBoundingClientRect();
      vw = Math.max(1, r.width);
      vh = Math.max(1, r.height);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const setColours = () => {
      colours.current.forEach((c, i) => gl.uniform3f(U[`uInk${i}`], ...toRgb(c)));
      draw();
    };
    const render = () => {
      const L = live.current;
      const small = window.matchMedia(`(max-width: ${L.mobileBreakpoint}px)`).matches;
      const r = Math.min(vw, vh) * L.radius * (small ? L.mobileRadiusScale : 1);
      const cx = vw * (0.5 + L.centerX) + offset[0];
      const cy = vh * (0.5 + L.centerY) + offset[1];
      const s = typeof L.strength === 'number' ? [L.strength, L.strength, L.strength] : L.strength;
      gl.uniform2f(U.uCenter, cx * dpr, (vh - cy) * dpr);
      gl.uniform1f(U.uR, Math.max(1, r * dpr));
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uPeriod, Math.max(0.1, L.cyclePeriod));
      gl.uniform3f(U.uStrength, s[0], s[1], s[2]);
      gl.uniform1f(U.uIntensity, L.intensity);
      gl.uniform1f(U.uHaze, L.haze);
      gl.uniform1f(U.uHazeScale, Math.max(0.01, L.hazeScale));
      gl.uniform1f(U.uHazeSpeed, L.hazeSpeed);
      gl.uniform1f(U.uGrain, L.grain);
      gl.uniform1f(U.uMode, L.mode === 'glow' ? 1 : 0);
      gl.uniform1f(U.uEven, L.cycle === 'even' ? 1 : 0);
      gl.uniform1f(U.uHold, Math.min(0.98, Math.max(0, L.colourHold)));
      gl.uniform1f(U.uSweep, L.sweep);
      gl.uniform1f(U.uSpin, L.sweepSpin);
      gl.uniform1f(U.uFill, L.centerFill);
      gl.uniform1f(U.uInner, Math.max(0.001, L.innerSoftness));
      gl.uniform1f(U.uOuter, Math.max(0.001, L.outerSoftness));
      gl.uniform1f(U.uHalo, L.halo);
      gl.uniform1f(U.uHaloSpread, Math.max(0.001, L.haloSpread));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    function draw() {
      if (!gl!.isContextLost()) render();
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const L = live.current;
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      if (dt > 0 && dt < 0.25) {
        t += dt * L.speed;
        const k = 1 - Math.exp(-dt * L.cursorFollow);
        offset[0] += (target[0] - offset[0]) * k;
        offset[1] += (target[1] - offset[1]) * k;
      }
      if (L.adaptiveQuality) {
        if (dt > 1.6 / L.targetFps) slow++;
        else slow = Math.max(0, slow - 1);
        if (slow > 45 && dpr > L.minDpr) {
          dpr = Math.max(L.minDpr, dpr - 0.25);
          slow = 0;
          size();
        }
      }
      render();
    };
    const start = () => {
      if (running || live.current.paused) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    api.current = { start, stop, draw, setColours };

    const onPointer = (e: PointerEvent) => {
      const L = live.current;
      if (!L.cursorInteraction || e.pointerType === 'touch' || L.paused) return;
      target[0] = -(e.clientX - vw / 2) * L.cursorTilt;
      target[1] = -(e.clientY - vh / 2) * L.cursorTilt * L.cursorVertical;
    };
    const recentre = () => {
      target[0] = target[1] = 0;
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) recentre();
    };
    const onResize = () => {
      size();
      draw();
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
    };
    const onRestored = () => {
      if (!build()) return;
      setColours();
      start();
    };

    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('mouseout', onOut);
    window.addEventListener('blur', recentre);
    window.addEventListener('resize', onResize);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    size();
    setColours();
    start();

    return () => {
      stop();
      api.current = null;
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('blur', recentre);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [maxDpr]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%', opacity }} />;
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
