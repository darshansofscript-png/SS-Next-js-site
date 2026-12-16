"use client";

/**
 * BlobBackground
 * ---------------------------------------------------------------------------
 * A volumetric "eclipse" blob rendered with raw WebGL (no dependencies).
 * Concentric noise-warped shells are lit from behind, giving a glowing rim,
 * a dark core and drifting filaments. It fills its nearest positioned parent,
 * sits behind that parent's content and is transparent, so the page shows through.
 *
 * The site renders it once, from HeroAura; every setting lives in the AURA object
 * in src/components/effects/HeroAura.tsx. Original component (before it was trimmed to what the
 * site uses): backups/aura-before-cleanup-2026-12-16/.
 */

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import "./BlobBackground.css";

/* ========================================================================== */
/* Types                                                                      */
/* ========================================================================== */

type RGB = [number, number, number];

export interface BlobParams {
  /** Flow speed of the noise field. */
  speed: number;
  /** Number of concentric shells (1–32). More = richer interior, more GPU. */
  layers: number;
  /** Time / phase offset between shells, so each one moves differently. */
  stagger: number;
  /** Sphere radius in world units (seen from `cameraDistance`). */
  radius: number;
  /** Emission density of the shells. */
  density: number;
  /** Rim softness. Lower = thinner, brighter rim. */
  softness: number;
  /** Domain-warp strength (how much the shells wobble and swirl). */
  warp: number;
  /** Frequency of the noise on the sphere surface. */
  warpScale: number;
  /** Amount of thin, ridged filaments mixed into the shells (0–1). */
  filaments: number;
  /** Corona / back-light glow around and through the sphere. */
  backlight: number;
  /** Emission multiplier. */
  gain: number;
  /** Tone-mapping exposure, in percent (100 = neutral). */
  exposure: number;
  /** Contrast of the noise (0 = smooth haze, 1 = wispy). */
  contrast: number;
  /** Camera distance from the sphere centre. */
  cameraDistance: number;
  /** Focal length (zoom). */
  focal: number;
  /** How fast the colour field drifts across the sphere. */
  hueDrift: number;
  /** Breathing amplitude (0 = off). */
  pulse: number;
  /** Breathing speed. */
  pulseRate: number;
  /** Film-grain strength. */
  grain: number;
  /** Grain cell size in CSS pixels. */
  grainSize: number;
  /** Grain refreshes per second (0 = static grain). */
  grainRate: number;
}

export interface BlobBackgroundProps extends Partial<BlobParams> {
  /** "light": pigment over a light page. "dark": additive glow over a dark page. */
  theme: "light" | "dark";
  /** Main rim colour. Any CSS colour, or a design token such as var(--color-brand-accent-500). */
  color?: string;
  /** Transition colour between `color` and `deepColor`. */
  midColor?: string;
  /** Cool / shadow colour. */
  deepColor?: string;
  /** How strongly each colour shows: [color, midColor, deepColor] (1 = as is, 0 = hidden). */
  strength?: RGB;
  /** Overall opacity of the blob (0–1). */
  opacity?: number;
  /** React to the pointer. */
  cursorInteraction?: boolean;
  /** How far the blob moves away from the pointer, as a share of the pointer's distance from its centre (0 = stays put). */
  cursorTilt?: number;
  /** How much the rim lights up near the pointer. */
  cursorGlow?: number;
  /** Freeze the animation (still re-renders on resize / theme change). */
  paused?: boolean;
  /** Lower the render resolution automatically when frames drop. */
  adaptiveQuality?: boolean;
  /** Frame rate adaptive quality tries to hold. */
  targetFps?: number;
  /** Hard frame-rate cap. */
  maxFps?: number;
  /** Maximum device-pixel-ratio to render at. */
  dpr?: number;
  /** Move the blob off-centre, in fractions of the blob area's width / height. */
  offsetX?: number;
  offsetY?: number;
  /**
   * Element whose box sets the blob's centre and size (it must share the canvas's positioned
   * parent). The canvas still fills the whole parent, so the glow is never cut off at the area's
   * edges. Default: the whole canvas.
   */
  areaRef?: RefObject<HTMLElement | null>;
}

/* ========================================================================== */
/* Defaults ("eclipse")                                                       */
/* ========================================================================== */

export const BLOB_DEFAULTS: BlobParams = {
  speed: 0.2,
  layers: 12,
  stagger: 0.9,
  radius: 3.1,
  density: 1.2,
  softness: 0.126,
  warp: 0.4,
  warpScale: 2.4,
  filaments: 0.4,
  backlight: 0.61,
  gain: 1.3,
  exposure: 130,
  contrast: 0.65,
  cameraDistance: 11.8,
  focal: 1,
  hueDrift: 3.8,
  pulse: 0,
  pulseRate: 1.1,
  grain: 0.05,
  grainSize: 1,
  grainRate: 6,
};

const DEFAULT_COLOURS = { color: "#de402e", midColor: "#8a4766", deepColor: "#4a52a3" };
const PARAM_KEYS = Object.keys(BLOB_DEFAULTS) as (keyof BlobParams)[];

/* ========================================================================== */
/* Shaders                                                                    */
/* ========================================================================== */

const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  uCenter;   // blob area centre, device px (GL coords, y up)
uniform float uScale;    // blob area's shorter side, device px
uniform vec2  uOffset;
uniform float uPx;
uniform float uTime;
uniform float uHue;
uniform float uPulse;
uniform float uGrainSeed;

uniform vec3  uColA;
uniform vec3  uColB;
uniform vec3  uColC;
uniform vec3  uStrength;
uniform float uLight;
uniform float uOpacity;

uniform float uLayers;
uniform float uStagger;
uniform float uRadius;
uniform float uDensity;
uniform float uSoftness;
uniform float uWarp;
uniform float uWarpScale;
uniform float uFilaments;
uniform float uBacklight;
uniform float uGain;
uniform float uExposure;
uniform float uContrast;
uniform float uCamDist;
uniform float uFocal;
uniform float uGrain;
uniform float uGrainSize;

uniform vec2  uMouse;
uniform float uMouseAmt;
uniform float uTilt;
uniform float uGlow;

#define MAX_LAYERS 32

// 3D simplex noise — Ashima Arts / Stefan Gustavson (MIT licence)
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x  = x_ * ns.x + ns.yyyy;
  vec4 y  = y_ * ns.x + ns.yyyy;
  vec4 h  = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Colour field: colA → colB → colC along t. Each colour is weighted by its strength before
// blending, so a colour at strength 0 disappears everywhere, also where it would blend into its
// neighbours (at strength 1 this is the plain palette):
//   paletteW(t)   = colours weighted by strength, blended  → emission colour
//   strengthAt(t) = the weights alone, blended the same way → emission amount
vec3 paletteW(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c = mix(uColA * uStrength.x, uColB * uStrength.y, smoothstep(0.0, 0.5, t));
  return mix(c, uColC * uStrength.z, smoothstep(0.5, 1.0, t));
}
float strengthAt(float t) {
  t = clamp(t, 0.0, 1.0);
  float s = mix(uStrength.x, uStrength.y, smoothstep(0.0, 0.5, t));
  return mix(s, uStrength.z, smoothstep(0.5, 1.0, t));
}

// Noise on one shell. Returns a 0..~1.6 emission weight.
float shellField(vec3 n, vec3 offs, vec3 warpV) {
  vec3 q = n * uWarpScale + warpV * (uWarp * 1.6) + offs;
  float a = snoise(q);
  float b = snoise(q * 1.93 + vec3(4.1, -2.7, 1.3));
  float v = 0.8 * a + 0.2 * b;                         // ~[-1, 1]
  float base = clamp(0.5 + 0.5 * v * (1.0 + uContrast * 2.2), 0.0, 1.0);
  float ridge = 1.0 - abs(a + 0.12 * b);               // smooth curling strands
  ridge = ridge * ridge * ridge * ridge * ridge;
  return mix(base, base * 0.45 + ridge * 1.4, uFilaments);
}

// One-octave version for the dim far side of inner shells.
float shellFieldLite(vec3 n, vec3 offs, vec3 warpV) {
  vec3 q = n * uWarpScale + warpV * (uWarp * 1.6) + offs;
  float a = snoise(q);
  float base = clamp(0.5 + 0.5 * a * (1.0 + uContrast * 2.2), 0.0, 1.0);
  float ridge = 1.0 - abs(a);
  ridge = ridge * ridge * ridge * ridge * ridge;
  return mix(base, base * 0.45 + ridge * 1.4, uFilaments);
}

void main() {
  // same scale on both axes, so the blob is always round whatever the area's shape
  vec2 p  = (gl_FragCoord.xy - uCenter) / uScale - uOffset;
  vec2 mp = uMouse - uOffset;

  // ---- cursor drift: the blob moves away from the pointer, by uTilt × the pointer's distance
  //      from the blob centre (p and mp become relative to the moved blob) -------------------
  vec2 drift = mp * uTilt * uMouseAmt;
  p  += drift;
  mp += drift;

  // ---- camera ------------------------------------------------------------
  vec2 pv = p * 0.95;                                  // view-space (slight zoom)
  vec3 ro = vec3(0.0, 0.0, uCamDist);
  vec3 rd = normalize(vec3(pv, -uFocal));

  float R0 = uRadius * (1.0 + 0.07 * uPulse);
  float b  = dot(ro, rd);
  float D2 = max(dot(ro, ro) - b * b, 0.0);            // squared miss distance
  float D  = sqrt(D2);
  float q  = D / R0;                                   // 0 centre .. 1 silhouette

  float hOut = R0 * R0 - D2;
  vec3 pc = ro - rd * b;
  vec3 nFront = hOut > 0.0
    ? (ro + rd * (-b - sqrt(hOut))) / R0
    : pc / max(D, 1e-4);

  // ---- colour field (one per pixel) ----------------------------------------
  float ang  = atan(p.y, p.x);
  float hueN = snoise(nFront * 1.15 + vec3(0.0, uHue * 0.21, uHue * 0.33));
  float hueT = 0.5 + 0.42 * clamp(0.75 * hueN + 0.45 * sin(ang + uHue * 0.6), -1.0, 1.0);
  vec3  baseCol = paletteW(hueT);   // strength-weighted colour
  float baseW   = strengthAt(hueT); // its weight

  // ---- cursor glow ---------------------------------------------------------
  float glow = 0.0;
  if (uGlow > 0.0 && uMouseAmt > 0.001) {
    float facing = max(dot(normalize(p + 1e-5), normalize(mp + 1e-5)), 0.0);
    float near   = exp(-length(p - mp) * 4.5);
    float reach  = exp(-max(length(mp) - 0.3, 0.0) * 2.2);
    glow = uGlow * uMouseAmt * (near + 0.55 * pow(facing, 5.0) * reach);
  }

  vec3  E = vec3(0.0);   // coloured emission
  float I = 0.0;         // scalar emission (light theme coverage)

  // ---- shells --------------------------------------------------------------
  float soft  = max(uSoftness, 0.015);
  float nL    = clamp(uLayers, 1.0, float(MAX_LAYERS));
  float backW = 0.22 + 0.4 * uBacklight;               // light seen through the back
  float innerScale = 10.0 / max(nL - 1.0, 1.0);        // keep interior stable vs layer count

  // dark core: the sphere's interior swallows most of the light
  float coreT = smoothstep(0.0, 1.0, q);
  float core  = mix(0.26, 1.0, coreT * coreT);

  if (q * q < (1.0 + 3.5 * soft) * 1.08) {
    vec3 wq = nFront * uWarpScale * 0.85;
    vec3 warpV = vec3(
      snoise(wq + vec3(0.0, 0.0, uTime)),
      snoise(wq + vec3(31.4, 7.1, -uTime)),
      snoise(wq + vec3(-11.3, 19.7, uTime * 0.7))
    );

    for (int i = 0; i < MAX_LAYERS; i++) {
      float fi = float(i);
      if (fi >= nL) break;
      float t  = nL > 1.0 ? fi / (nL - 1.0) : 0.0;
      // organic wobble of each shell's silhouette
      vec3 lv  = normalize(vec3(sin(fi * 2.4 + 0.5), cos(fi * 1.7), sin(fi * 0.9 + 2.0)));
      float r  = R0 * (1.0 - 0.44 * t) * (1.0 + uWarp * 0.035 * dot(warpV, lv));
      float r2 = r * r;
      float x  = (r2 - D2) / r2;                       // >0 inside this shell's disc
      if (x < -3.0 * soft) continue;

      // limb brightening: path length through a thin shell
      float sl = i == 0 ? soft * 1.15 : soft * (1.6 + 1.6 * t);
      float path = inversesqrt(abs(x) + sl * sl);
      if (x < 0.0) path *= exp(x / sl * 2.2);

      float sq = sqrt(max(r2 - D2, 0.0));
      vec3 nf = (ro + rd * (-b - sq)) / r;
      vec3 nb = (ro + rd * (-b + sq)) / r;
      float lt = uTime * (1.0 + 0.15 * t) + fi * uStagger;
      vec3 offs = vec3(fi * 1.73, -fi * 2.31, lt);

      float ff = shellField(nf, offs, warpV);
      float fb = ff;
      if (x > 0.0) {
        fb = i == 0
          ? shellField(nb, offs + vec3(13.1, 5.7, 0.0), warpV)
          : shellFieldLite(nb, offs + vec3(13.1, 5.7, 0.0), warpV);
      }

      float e;
      if (i == 0) {
        // outer shell: the continuous, softly modulated rim
        e = path * (0.5 * (0.35 + 0.65 * ff) + 0.5 * backW * (0.35 + 0.65 * fb) * 2.0) * 0.5;
      } else {
        // inner shells: wisps, fading toward the core
        float w = exp(-2.2 * t) * 0.42 * innerScale;
        e = path * w * (ff * ff + backW * fb * fb) * 0.5;
      }
      e *= uDensity * 0.11 * core;

      // colour and its weight are blended the same way (identical to the plain palette at strength 1)
      float tc = hueT + 0.18 * t + 0.1 * (ff - 0.5);
      vec3 col = mix(baseCol, paletteW(tc), 0.65);
      col = mix(col, uColC * uStrength.z, 0.3 * t);
      float sw = mix(baseW, strengthAt(tc), 0.65);
      sw = mix(sw, uStrength.z, 0.3 * t);
      E += col * e;
      I += sw * e;
    }
  }

  // ---- corona / backlight --------------------------------------------------
  float outside = max(q - 1.0, 0.0);
  float halo = uBacklight * (
      0.55 * exp(-outside * 9.0) * smoothstep(0.82, 1.0, q)
    + 0.10 * exp(-outside * 1.6) * smoothstep(0.4, 1.0, q) * mix(1.0, 0.45, uLight)
  );
  E += baseCol * halo * 0.9;
  I += baseW * halo * 0.9;

  float boost = (1.0 + 0.25 * uPulse) * (1.0 + glow * mix(1.8, 0.7, uLight));
  E *= boost;
  I *= boost;

  float expo = uGain * uExposure * 0.01;

  // dark theme: additive, highlights bloom toward white
  vec3  dk  = 1.0 - exp(-E * expo * 1.45);
  float dkA = max(max(dk.r, dk.g), dk.b);

  // light theme: pigment over paper (steeper curve keeps the paper clean)
  float il  = I * expo * 1.15;
  float la  = (1.0 - exp(-pow(il, 1.3))) * 0.9;
  vec3  lcol = E / max(I, 1e-4);
  float lum = dot(lcol, vec3(0.299, 0.587, 0.114));
  lcol = clamp(mix(vec3(lum), lcol, 1.2), 0.0, 1.0);
  vec3  lc  = lcol * la;

  vec3  rgb = mix(dk, lc, uLight) * uOpacity;
  float a   = mix(dkA, la, uLight) * uOpacity;

  // ---- grain (only where the blob is, so the page stays clean) ---------------
  vec2  gcell = floor(gl_FragCoord.xy / max(uPx * uGrainSize, 0.5));
  float gn    = hash12(gcell + uGrainSeed * 17.31) - 0.5;
  rgb += gn * uGrain * mix(1.0, 0.7, uLight) * a;
  gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), clamp(a, 0.0, 1.0));
}
`;

const UNIFORMS = [
  "uCenter", "uScale", "uOffset", "uPx", "uTime", "uHue", "uPulse", "uGrainSeed",
  "uColA", "uColB", "uColC", "uStrength", "uLight", "uOpacity",
  "uLayers", "uStagger", "uRadius", "uDensity", "uSoftness", "uWarp", "uWarpScale",
  "uFilaments", "uBacklight", "uGain", "uExposure", "uContrast", "uCamDist", "uFocal",
  "uGrain", "uGrainSize", "uMouse", "uMouseAmt", "uTilt", "uGlow",
] as const;

type UniformName = (typeof UNIFORMS)[number];
type Uniforms = Record<UniformName, WebGLUniformLocation | null>;

/* ========================================================================== */
/* Helpers                                                                    */
/* ========================================================================== */

const colorCache = new Map<string, RGB>();
let colorCtx: CanvasRenderingContext2D | null = null;

/** Any CSS colour or var(--token) → [r, g, b] in 0..1 (hex fast path, canvas fallback). */
function parseColor(input: string): RGB {
  const token = /^var\(\s*(--[\w-]+)/.exec(input.trim());
  if (token) {
    // design token: read its current value (not cached, so theme-dependent tokens stay right)
    const value = getComputedStyle(document.documentElement).getPropertyValue(token[1]).trim();
    return value ? parseColor(value) : [0, 0, 0];
  }
  const cached = colorCache.get(input);
  if (cached) return cached;
  let out: RGB = [0, 0, 0];
  const hex = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(hex) || /^[0-9a-f]{6}$/i.test(hex)) {
    const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
    const n = parseInt(full, 16);
    out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  } else {
    colorCtx ??= document.createElement("canvas").getContext("2d");
    if (colorCtx) {
      colorCtx.fillStyle = "#000";
      colorCtx.fillStyle = input;
      const v = colorCtx.fillStyle;
      if (v.startsWith("#")) return parseColor(v);
      const m = v.match(/[\d.]+/g);
      if (m && m.length >= 3) out = [+m[0] / 255, +m[1] / 255, +m[2] / 255];
    }
  }
  colorCache.set(input, out);
  return out;
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    console.warn("[BlobBackground] shader error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

interface GLResources {
  program: WebGLProgram;
  buffer: WebGLBuffer;
  u: Uniforms;
}

function createResources(gl: WebGLRenderingContext): GLResources | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    console.warn("[BlobBackground] link error:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const buffer = gl.createBuffer();
  if (!buffer) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // one oversized triangle covers the viewport
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const loc = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {} as Uniforms;
  for (const name of UNIFORMS) u[name] = gl.getUniformLocation(program, name);
  return { program, buffer, u };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/* ========================================================================== */
/* Component                                                                  */
/* ========================================================================== */

interface LiveConfig extends BlobParams {
  colA: RGB;
  colB: RGB;
  colC: RGB;
  strength: RGB;
  light: number;
  opacity: number;
  cursorInteraction: boolean;
  cursorTilt: number;
  cursorGlow: number;
  paused: boolean;
  adaptiveQuality: boolean;
  targetFps: number;
  maxFps: number;
  dpr: number;
  offsetX: number;
  offsetY: number;
  area: HTMLElement | null;
}

export default function BlobBackground(props: BlobBackgroundProps) {
  const {
    theme,
    color = DEFAULT_COLOURS.color,
    midColor = DEFAULT_COLOURS.midColor,
    deepColor = DEFAULT_COLOURS.deepColor,
    strength = [1, 1, 1],
    opacity = 1,
    cursorInteraction = true,
    cursorTilt = 0,
    cursorGlow = 0.72,
    paused = false,
    adaptiveQuality = true,
    targetFps = 60,
    maxFps = 120,
    dpr = 2,
    offsetX = 0,
    offsetY = 0,
    areaRef,
  } = props;

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ---- defaults → props ------------------------------------------------------
  const params = { ...BLOB_DEFAULTS };
  for (const key of PARAM_KEYS) {
    const v = props[key];
    if (typeof v === "number" && Number.isFinite(v)) params[key] = v;
  }

  // Live config read by the render loop (no re-init on prop changes)
  const liveRef = useRef<LiveConfig | null>(null);
  const dirtyRef = useRef(true);
  useLayoutEffect(() => {
    liveRef.current = {
      ...params,
      colA: parseColor(color),
      colB: parseColor(midColor),
      colC: parseColor(deepColor),
      strength: [Math.max(0, strength[0]), Math.max(0, strength[1]), Math.max(0, strength[2])],
      light: theme === "light" ? 1 : 0,
      opacity: clamp(opacity, 0, 1),
      cursorInteraction,
      cursorTilt,
      cursorGlow,
      paused,
      adaptiveQuality,
      targetFps: Math.max(1, targetFps),
      maxFps: Math.max(1, maxFps),
      dpr: Math.max(0.25, dpr),
      offsetX,
      offsetY,
      area: areaRef?.current ?? null,
    };
    dirtyRef.current = true;
  });

  // ---- WebGL lifecycle -----------------------------------------------------
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    }) as WebGLRenderingContext | null;

    if (!gl) {
      root.dataset.state = "fallback";
      return;
    }

    let res = createResources(gl);
    if (!res) {
      root.dataset.state = "fallback";
      return;
    }

    const s = {
      time: Math.random() * 50,
      hue: Math.random() * 20,
      pulse: 0,
      clock: 0,
      mouse: [0, 0] as [number, number],
      mouseTarget: [0, 0] as [number, number],
      mouseAmt: 0,
      mouseAmtTarget: 0,
      colA: [0, 0, 0] as RGB,
      colB: [0, 0, 0] as RGB,
      colC: [0, 0, 0] as RGB,
      light: 0,
      first: true,
      quality: 1,
      fpsAvg: 60,
      slowFor: 0,
      fastFor: 0,
      cssW: 1,
      cssH: 1,
      areaX: 0,
      areaY: 0,
      areaW: 1,
      areaH: 1,
      px: 1,
      dprUsed: 0,
      needsResize: true,
      visible: true,
      raf: 0,
      last: 0,
    };

    const resize = () => {
      const L = liveRef.current;
      if (!L) return;
      // layout sizes (offset*), so a CSS transform on an ancestor (e.g. a scroll scale) is ignored
      const w = Math.max(1, root.offsetWidth);
      const h = Math.max(1, root.offsetHeight);
      const a = L.area;
      if (a && a.offsetParent === root.offsetParent) {
        s.areaX = a.offsetLeft - root.offsetLeft;
        s.areaY = a.offsetTop - root.offsetTop;
        s.areaW = Math.max(1, a.offsetWidth);
        s.areaH = Math.max(1, a.offsetHeight);
      } else {
        s.areaX = 0;
        s.areaY = 0;
        s.areaW = w;
        s.areaH = h;
      }
      // CSS fallback ring: same centre and size as the WebGL blob
      root.style.setProperty("--blob-cx", `${s.areaX + s.areaW * (0.5 + L.offsetX)}px`);
      root.style.setProperty("--blob-cy", `${s.areaY + s.areaH * (0.5 + L.offsetY)}px`);
      root.style.setProperty("--blob-m", `${Math.min(s.areaW, s.areaH)}px`);
      let pr = Math.min(window.devicePixelRatio || 1, L.dpr) * s.quality;
      const maxSide = 4096;
      if (Math.max(w, h) * pr > maxSide) pr = maxSide / Math.max(w, h);
      const cw = Math.max(1, Math.round(w * pr));
      const ch = Math.max(1, Math.round(h * pr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      s.cssW = w;
      s.cssH = h;
      s.px = cw / w;
      s.dprUsed = L.dpr;
      gl.viewport(0, 0, cw, ch);
      s.needsResize = false;
      dirtyRef.current = true;
    };

    const ro = new ResizeObserver(() => {
      s.needsResize = true;
    });
    ro.observe(root);
    if (liveRef.current?.area) ro.observe(liveRef.current.area);
    const onWinResize = () => {
      s.needsResize = true;
    };
    window.addEventListener("resize", onWinResize);

    // pointer (listens on window so content layered above still drives it)
    const setPointer = (e: PointerEvent) => {
      const L = liveRef.current;
      if (!L?.cursorInteraction) return;
      // pointer relative to the blob area's centre, in units of its shorter side
      const r = canvas.getBoundingClientRect();
      const k = r.width / s.cssW || 1; // ancestor CSS scale
      const m = Math.min(s.areaW, s.areaH) || 1;
      s.mouseTarget[0] = ((e.clientX - r.left) / k - (s.areaX + s.areaW / 2)) / m;
      s.mouseTarget[1] = -((e.clientY - r.top) / k - (s.areaY + s.areaH / 2)) / m;
      s.mouseAmtTarget = 1;
    };
    const clearPointer = (e?: PointerEvent) => {
      if (!e || e.pointerType !== "mouse") s.mouseAmtTarget = 0;
    };
    const onLeave = () => {
      s.mouseAmtTarget = 0;
    };
    window.addEventListener("pointermove", setPointer, { passive: true });
    window.addEventListener("pointerdown", setPointer, { passive: true });
    window.addEventListener("pointerup", clearPointer, { passive: true });
    window.addEventListener("pointercancel", clearPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    const draw = (L: LiveConfig) => {
      if (!res) return;
      const u = res.u;
      const m = Math.min(s.areaW, s.areaH) || 1;
      gl.uniform2f(u.uCenter, (s.areaX + s.areaW / 2) * s.px, (s.cssH - s.areaY - s.areaH / 2) * s.px);
      gl.uniform1f(u.uScale, m * s.px);
      gl.uniform2f(u.uOffset, (L.offsetX * s.areaW) / m, (-L.offsetY * s.areaH) / m);
      gl.uniform1f(u.uPx, s.px);
      gl.uniform1f(u.uTime, s.time);
      gl.uniform1f(u.uHue, s.hue);
      gl.uniform1f(u.uPulse, L.pulse * Math.sin(s.pulse));
      gl.uniform1f(u.uGrainSeed, L.grainRate > 0 ? Math.floor(s.clock * L.grainRate) % 997 : 0);
      gl.uniform3fv(u.uColA, s.colA);
      gl.uniform3fv(u.uColB, s.colB);
      gl.uniform3fv(u.uColC, s.colC);
      gl.uniform3fv(u.uStrength, L.strength);
      gl.uniform1f(u.uLight, s.light);
      gl.uniform1f(u.uOpacity, L.opacity);
      gl.uniform1f(u.uLayers, clamp(Math.round(L.layers), 1, 32));
      gl.uniform1f(u.uStagger, L.stagger);
      gl.uniform1f(u.uRadius, Math.max(0.01, L.radius));
      gl.uniform1f(u.uDensity, Math.max(0, L.density));
      gl.uniform1f(u.uSoftness, Math.max(0.001, L.softness));
      gl.uniform1f(u.uWarp, L.warp);
      gl.uniform1f(u.uWarpScale, L.warpScale);
      gl.uniform1f(u.uFilaments, clamp(L.filaments, 0, 1));
      gl.uniform1f(u.uBacklight, Math.max(0, L.backlight));
      gl.uniform1f(u.uGain, Math.max(0, L.gain));
      gl.uniform1f(u.uExposure, Math.max(0, L.exposure));
      gl.uniform1f(u.uContrast, Math.max(0, L.contrast));
      gl.uniform1f(u.uCamDist, Math.max(L.radius * 1.05, L.cameraDistance));
      gl.uniform1f(u.uFocal, Math.max(0.05, L.focal));
      gl.uniform1f(u.uGrain, Math.max(0, L.grain));
      gl.uniform1f(u.uGrainSize, Math.max(0.25, L.grainSize));
      gl.uniform2f(u.uMouse, s.mouse[0], s.mouse[1]);
      gl.uniform1f(u.uMouseAmt, L.cursorInteraction ? s.mouseAmt : 0);
      gl.uniform1f(u.uTilt, L.cursorTilt);
      gl.uniform1f(u.uGlow, Math.max(0, L.cursorGlow));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const ease = (cur: RGB, target: RGB, k: number) => {
      let moving = false;
      for (let i = 0; i < 3; i++) {
        const d = target[i] - cur[i];
        if (Math.abs(d) > 0.001) {
          cur[i] += d * k;
          moving = true;
        } else cur[i] = target[i];
      }
      return moving;
    };

    const frame = (now: number) => {
      s.raf = requestAnimationFrame(frame);
      const L = liveRef.current;
      if (!L || !res || gl.isContextLost()) return;

      // frame cap
      if (s.last && now - s.last < 1000 / L.maxFps - 1) return;
      const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 1 / 60;
      s.last = now;

      const animate = !L.paused;
      if (animate) {
        s.time = (s.time + dt * L.speed) % 2000;
        s.hue = (s.hue + dt * L.speed * L.hueDrift * 2.5) % 2000;
        s.pulse = (s.pulse + dt * L.pulseRate) % (Math.PI * 2000);
        s.clock += dt;
      }

      // smoothing: pointer, colours, theme
      const kc = s.first ? 1 : 1 - Math.exp(-dt * 5);
      let easing = false;
      easing = ease(s.colA, L.colA, kc) || easing;
      easing = ease(s.colB, L.colB, kc) || easing;
      easing = ease(s.colC, L.colC, kc) || easing;
      const dl = L.light - s.light;
      if (Math.abs(dl) > 0.001) {
        s.light += dl * kc;
        easing = true;
      } else s.light = L.light;

      const km = 1 - Math.exp(-dt * 5);
      const prevAmt = s.mouseAmt;
      s.mouse[0] += (s.mouseTarget[0] - s.mouse[0]) * km;
      s.mouse[1] += (s.mouseTarget[1] - s.mouse[1]) * km;
      s.mouseAmt += (s.mouseAmtTarget - s.mouseAmt) * (1 - Math.exp(-dt * 3));
      const pointerMoving =
        L.cursorInteraction &&
        (Math.abs(s.mouseAmt - prevAmt) > 1e-4 ||
          (s.mouseAmt > 0.01 &&
            Math.hypot(s.mouseTarget[0] - s.mouse[0], s.mouseTarget[1] - s.mouse[1]) > 1e-4));

      if (s.needsResize || s.dprUsed !== L.dpr) resize();
      if (!animate && !dirtyRef.current && !easing && !pointerMoving && !s.first) return;

      // adaptive resolution
      if (animate && L.adaptiveQuality && !s.first) {
        const fps = 1 / Math.max(dt, 1e-3);
        s.fpsAvg += (fps - s.fpsAvg) * 0.08;
        const goal = Math.min(L.targetFps, L.maxFps);
        if (s.fpsAvg < goal * 0.82) {
          s.slowFor += dt;
          s.fastFor = 0;
        } else if (s.fpsAvg > goal * 0.95) {
          s.fastFor += dt;
          s.slowFor = 0;
        } else {
          s.slowFor = 0;
          s.fastFor = 0;
        }
        if (s.slowFor > 0.6 && s.quality > 0.5) {
          s.quality = Math.max(0.5, s.quality * 0.82);
          s.slowFor = 0;
          s.fpsAvg = goal;
          resize();
        } else if (s.fastFor > 3 && s.quality < 1) {
          s.quality = Math.min(1, s.quality * 1.12);
          s.fastFor = 0;
          resize();
        }
      } else if (!L.adaptiveQuality && s.quality !== 1) {
        s.quality = 1;
        resize();
      }

      draw(L);
      dirtyRef.current = false;
      if (s.first) {
        s.first = false;
        root.dataset.state = "ready";
      }
    };

    const start = () => {
      if (s.raf || !s.visible) return;
      s.last = 0;
      s.raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };

    // pause when scrolled out of view
    const io = new IntersectionObserver(
      (entries) => {
        s.visible = entries.some((e) => e.isIntersecting);
        if (s.visible) start();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(root);

    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      res = null;
      root.dataset.state = "fallback";
    };
    const onRestored = () => {
      res = createResources(gl);
      if (!res) return;
      s.first = true;
      s.needsResize = true;
      start();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    start();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", onWinResize);
      window.removeEventListener("pointermove", setPointer);
      window.removeEventListener("pointerdown", setPointer);
      window.removeEventListener("pointerup", clearPointer);
      window.removeEventListener("pointercancel", clearPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (res && !gl.isContextLost()) {
        gl.deleteBuffer(res.buffer);
        gl.deleteProgram(res.program);
      }
      res = null;
      delete root.dataset.state;
    };
  }, []);

  // ---- markup ----------------------------------------------------------------
  // apparent radius (fraction of the shorter side) so the CSS fallback matches
  const camD = Math.max(params.radius * 1.05, params.cameraDistance);
  const apparent =
    (params.focal * params.radius) / Math.sqrt(camD * camD - params.radius * params.radius) / 0.95;

  const cssVars = {
    "--blob-color": color,
    "--blob-mid": midColor,
    "--blob-deep": deepColor,
    "--blob-size": `${(apparent * 2 * 100).toFixed(2)}`,
    // --blob-cx / --blob-cy / --blob-m (area centre and shorter side) are set on resize
  } as CSSProperties;

  return (
    <div ref={rootRef} className="blob-bg" style={cssVars}>
      <div className="blob-bg__fallback" aria-hidden="true" />
      <canvas ref={canvasRef} className="blob-bg__canvas" aria-hidden="true" />
    </div>
  );
}
