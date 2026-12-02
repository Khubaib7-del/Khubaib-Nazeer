'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/*
 * Liquid Glass (after Apple's iOS 26 material).
 *
 * Chromium: the backdrop is refracted through an SVG filter. A displacement map is
 * computed for the element's real size and corner radius from a convex squircle-like
 * bezel (Snell's law, n = 1.5), split into R/G/B passes at slightly different
 * strengths for a touch of chromatic dispersion, then layered under a specular rim
 * lit from the top-left. Maps are rebuilt only when the element's size changes.
 *
 * Safari / Firefox / iOS browsers (no SVG backdrop-filter): a light blur glass with
 * the same generated rim, so the bar never renders broken or bare.
 */

const IOR = 1.5;
const SAMPLES = 128;

// convex superellipse height profile, x: 0 at the outer edge -> 1 where the flat top starts.
// p = 4 is the pure squircle (very thin optical edge); p = 2.4 keeps the smooth flat->curve
// hand-off but spreads the lensing across the bezel, closer to the iOS dock.
const P = 2.4;
const profile = (x: number) => Math.pow(1 - Math.pow(1 - x, P), 1 / P);

/** displacement magnitude across the bezel, normalised to 0..1 */
function bezelLut(thickness: number) {
  const out = new Float32Array(SAMPLES);
  const d = 0.001;
  let max = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const x = Math.min(Math.max(i / (SAMPLES - 1), d), 1 - d);
    const slope = ((profile(x + d) - profile(x - d)) / (2 * d)) * thickness;
    const t1 = Math.atan(slope);
    const t2 = Math.asin(Math.sin(t1) / IOR);
    const h = profile(x) * thickness + 0.25;
    const v = Math.tan(t1 - t2) * h;
    out[i] = v;
    if (v > max) max = v;
  }
  for (let i = 0; i < SAMPLES; i++) out[i] /= max || 1;
  return out;
}

const LUT = typeof window === 'undefined' ? null : bezelLut(0.9);

type Maps = { w: number; h: number; disp: string; spec: string; scale: number };

function buildMaps(w: number, h: number, radius: number): Maps {
  const r = Math.min(radius, w / 2, h / 2);
  const bezel = Math.max(6, Math.min(r, h * 0.44));
  const lut = LUT ?? bezelLut(0.9);
  const cx = w / 2;
  const cy = h / 2;
  const hx = w / 2 - r;
  const hy = h / 2 - r;

  // shared geometry: signed distance inward from the border and the outward normal
  const geo = (px: number, py: number) => {
    const ax = px - cx;
    const ay = py - cy;
    const qx = Math.abs(ax) - hx;
    const qy = Math.abs(ay) - hy;
    let nx: number;
    let ny: number;
    let dist: number;
    if (qx > 0 && qy > 0) {
      const l = Math.hypot(qx, qy) || 1;
      nx = qx / l;
      ny = qy / l;
      dist = r - l;
    } else if (qx > qy) {
      nx = 1;
      ny = 0;
      dist = r - qx;
    } else {
      nx = 0;
      ny = 1;
      dist = r - qy;
    }
    return { nx: nx * Math.sign(ax || 1), ny: ny * Math.sign(ay || 1), dist };
  };

  // displacement map at 1 css px per texel (what feDisplacementMap samples in user space)
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  const c1 = document.createElement('canvas');
  c1.width = W;
  c1.height = H;
  const x1 = c1.getContext('2d')!;
  const img = x1.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const g = geo(x + 0.5, y + 0.5);
      let vx = 0;
      let vy = 0;
      if (g.dist >= 0 && g.dist < bezel) {
        const m = lut[Math.min(SAMPLES - 1, Math.round((g.dist / bezel) * (SAMPLES - 1)))];
        // convex glass bends rays inward: sample the backdrop from further inside
        vx = -g.nx * m;
        vy = -g.ny * m;
      }
      d[i] = 128 + vx * 127;
      d[i + 1] = 128 + vy * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  x1.putImageData(img, 0, 0);

  // specular rim, at device resolution so the hairline stays crisp
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const SW = Math.round(w * dpr);
  const SH = Math.round(h * dpr);
  const c2 = document.createElement('canvas');
  c2.width = SW;
  c2.height = SH;
  const x2 = c2.getContext('2d')!;
  const simg = x2.createImageData(SW, SH);
  const s = simg.data;
  // light from the top-left
  const lx = -0.62;
  const ly = -0.78;
  for (let y = 0; y < SH; y++) {
    for (let x = 0; x < SW; x++) {
      const g = geo((x + 0.5) / dpr, (y + 0.5) / dpr);
      if (g.dist < 0) continue;
      const dot = g.nx * lx + g.ny * ly;
      const facing = dot > 0 ? dot : -dot * 0.5; // opposite rim catches a weaker bounce
      // thin bright hairline on the very edge
      const rim = Math.max(0, 1 - g.dist / 1.6);
      // soft glow riding the inside of the bezel where the curvature is steep
      const t = g.dist / bezel;
      const glow = t < 1 ? Math.pow(1 - t, 3) * 0.32 : 0;
      const a = Math.min(1, (rim * (0.28 + 0.72 * facing * facing) + glow * facing) * 1.0);
      const i = (y * SW + x) * 4;
      s[i] = 255;
      s[i + 1] = 255;
      s[i + 2] = 255;
      s[i + 3] = Math.round(a * 255);
    }
  }
  x2.putImageData(simg, 0, 0);

  return { w: W, h: H, disp: c1.toDataURL('image/png'), spec: c2.toDataURL('image/png'), scale: Math.round(bezel * 1.6) };
}

function supportsSvgBackdrop() {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') return false;
  if (!CSS.supports('backdrop-filter', 'url(#a)')) return false;
  const nav = navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } };
  const brands = nav.userAgentData?.brands;
  if (brands && brands.some((b) => /Chromium/.test(b.brand))) return true;
  const ua = navigator.userAgent;
  // Chrome on iOS (CriOS) etc. is WebKit underneath, so it gets the fallback
  return /Chrom(e|ium)\//.test(ua) && !/(CriOS|FxiOS|EdgiOS|Firefox)/.test(ua);
}

type Props = {
  className?: string;
  children: ReactNode;
};

export default function LiquidGlass({ className = '', children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const rawId = useId();
  const fid = `lg${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [refract, setRefract] = useState(false);
  const [maps, setMaps] = useState<Maps | null>(null);

  useEffect(() => {
    setRefract(supportsSvgBackdrop());
    const el = ref.current;
    if (!el) return;
    let key = '';
    let timer = 0;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w < 8 || h < 8) return;
      const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2;
      const k = `${w}x${h}x${Math.min(r, h / 2)}`;
      if (k === key) return;
      key = k;
      setMaps(buildMaps(w, h, r));
    };
    measure();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 120);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  // specular glare follows the pointer while it is over the glass (no work otherwise)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover)').matches) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--lg-gx', `${px}px`);
      el.style.setProperty('--lg-gy', `${py}px`);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      el.dataset.lgHover = '1';
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const leave = () => {
      delete el.dataset.lgHover;
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const live = refract && maps;
  const style: React.CSSProperties & Record<string, string> = {};
  if (maps) style['--lg-spec'] = `url(${maps.spec})`;
  if (live) {
    style.backdropFilter = `url(#${fid}) saturate(1.5) brightness(0.64)`;
    style.WebkitBackdropFilter = style.backdropFilter;
  }

  return (
    <div ref={ref} className={`lglass ${className}`} data-lg={live ? 'refract' : 'fallback'} style={style}>
      {live && maps ? (
        <svg className="lglassDefs" aria-hidden="true" focusable="false" width="0" height="0">
          <filter id={fid} x="0" y="0" width={maps.w} height={maps.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.1" result="src" />
            <feImage href={maps.disp} x="0" y="0" width={maps.w} height={maps.h} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="src" in2="map" scale={maps.scale} xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feDisplacementMap in="src" in2="map" scale={maps.scale * 0.93} xChannelSelector="R" yChannelSelector="G" result="dg" />
            <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feDisplacementMap in="src" in2="map" scale={maps.scale * 0.86} xChannelSelector="R" yChannelSelector="G" result="db" />
            <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      ) : null}
      {children}
    </div>
  );
}
