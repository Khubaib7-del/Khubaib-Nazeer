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

/**
 * `kind: 'nav'` is the bar's tuning (unchanged). `kind: 'button'` lenses harder (bigger scale,
 * wider fringe) and draws a brighter rim with a second inner hairline, so small controls read as
 * glass. Both encode the bezel weight in the blue channel of the displacement map (feDisplacementMap
 * only reads R/G), which the button filter uses to light the rim and keep the centre calm.
 */
export function buildMaps(w: number, h: number, radius: number, kind: 'nav' | 'button' = 'nav'): Maps {
  const btn = kind === 'button';
  const r = Math.min(radius, w / 2, h / 2);
  const bezel = Math.max(6, Math.min(r, h * (btn ? 0.38 : 0.44)));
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
      let rimW = 0;
      if (g.dist >= 0 && g.dist < bezel) {
        rimW = Math.pow(1 - g.dist / bezel, 1.6);
        const m = lut[Math.min(SAMPLES - 1, Math.round((g.dist / bezel) * (SAMPLES - 1)))];
        // convex glass bends rays inward: sample the backdrop from further inside
        vx = -g.nx * m;
        vy = -g.ny * m;
      }
      d[i] = 128 + vx * 127;
      d[i + 1] = 128 + vy * 127;
      d[i + 2] = Math.round(rimW * 255);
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
      const facing = dot > 0 ? dot : -dot * (btn ? 0.62 : 0.5); // opposite rim catches a weaker bounce
      const t = g.dist / bezel;
      let a: number;
      if (btn) {
        // bright outer hairline, a fainter inner stroke just inside it, and a glow down the bezel
        const rim = Math.max(0, 1 - g.dist / 1.3);
        const inner = Math.max(0, 1 - Math.abs(g.dist - 2.6) / 0.9);
        const glow = t < 1 ? Math.pow(1 - t, 2.2) * 0.42 : 0;
        a = Math.min(1, rim * (0.42 + 0.58 * facing * facing) + inner * 0.34 * facing + glow * facing);
      } else {
        // thin bright hairline on the very edge
        const rim = Math.max(0, 1 - g.dist / 1.6);
        // soft glow riding the inside of the bezel where the curvature is steep
        const glow = t < 1 ? Math.pow(1 - t, 3) * 0.32 : 0;
        a = Math.min(1, (rim * (0.28 + 0.72 * facing * facing) + glow * facing) * 1.0);
      }
      const i = (y * SW + x) * 4;
      s[i] = 255;
      s[i + 1] = 255;
      s[i + 2] = 255;
      s[i + 3] = Math.round(a * 255);
    }
  }
  x2.putImageData(simg, 0, 0);

  return { w: W, h: H, disp: c1.toDataURL('image/png'), spec: c2.toDataURL('image/png'), scale: Math.round(bezel * (btn ? 2.3 : 1.6)) };
}

export function supportsSvgBackdrop() {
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

/**
 * The refraction filter for a glass button (Chromium). Per pass:
 *  1. a faint, low-frequency texture is mixed into the backdrop, so the lens has something to bend
 *     even over the flat page colour (the material reads as glass instead of a dark hole),
 *  2. R/G/B are displaced at 1 / 0.9 / 0.8 of the scale for a visible chromatic fringe at the edge,
 *  3. the result is saturated, then lit along the bezel (weight from the map's blue channel) and
 *     dimmed in the flat centre, so the rim glows while text in the middle stays legible even over
 *     white certificates.
 */
function filterMarkup(id: string, m: Maps) {
  const pass = (k: number, ch: string, out: string) =>
    `<feDisplacementMap in="src" in2="map" scale="${Math.round(m.scale * k)}" xChannelSelector="R" yChannelSelector="G" result="d${out}"/>` +
    `<feColorMatrix in="d${out}" type="matrix" values="${ch}" result="${out}"/>`;
  const lin = (slope: number, icpt = 0) =>
    `<feFuncR type="linear" slope="${slope}" intercept="${icpt}"/><feFuncG type="linear" slope="${slope}" intercept="${icpt}"/><feFuncB type="linear" slope="${slope}" intercept="${icpt}"/>`;
  return (
    `<filter id="${id}" x="0" y="0" width="${m.w}" height="${m.h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="2" seed="7" result="tx0"/>` +
    `<feColorMatrix in="tx0" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0 0 0 -0.3" result="tx"/>` +
    `<feComposite in="tx" in2="SourceGraphic" operator="arithmetic" k1="0" k2="0.14" k3="1" k4="0" result="tex"/>` +
    `<feGaussianBlur in="tex" stdDeviation="0.5" result="src"/>` +
    `<feImage href="${m.disp}" x="0" y="0" width="${m.w}" height="${m.h}" preserveAspectRatio="none" result="map"/>` +
    pass(1, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 'r') +
    pass(0.9, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 'g') +
    pass(0.8, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 'b') +
    `<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="refr"/>` +
    `<feColorMatrix in="refr" type="saturate" values="1.8" result="sat"/>` +
    `<feComponentTransfer in="sat" result="lit">${lin(1.55, 0.05)}</feComponentTransfer>` +
    `<feComponentTransfer in="sat" result="calm">${lin(0.42)}</feComponentTransfer>` +
    `<feColorMatrix in="map" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 0" result="rim"/>` +
    `<feComposite in="lit" in2="rim" operator="in" result="edge"/>` +
    `<feComposite in="edge" in2="calm" operator="over"/></filter>`
  );
}

/**
 * Liquid Glass for every button on the page. Any element marked `data-glass` (and given the
 * `lglass` material class) gets the same refraction as the nav bar: maps are built for its real
 * size and corner radius, shared between buttons of the same size, and rebuilt only when a
 * size changes. Buttons that mount later (modals, previews, the enquiry form) are picked up by
 * a MutationObserver. Safari / Firefox keep the light blur glass from the `lglass` class.
 */
export function GlassButtons() {
  useEffect(() => {
    const refract = supportsSvgBackdrop();
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('class', 'lglassDefs');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    document.body.appendChild(defs);
    const cache = new Map<string, { id: string; spec: string }>();
    const keys = new WeakMap<Element, string>();
    const seen = new WeakSet<Element>();

    const apply = (el: HTMLElement) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w < 8 || h < 8) return;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2, w / 2, h / 2);
      const k = `${w}x${h}x${Math.round(r)}`;
      if (keys.get(el) === k) return;
      keys.set(el, k);
      let entry = cache.get(k);
      if (!entry) {
        const maps = buildMaps(w, h, r, 'button');
        const id = `lgb${cache.size}`;
        if (refract) defs.insertAdjacentHTML('beforeend', filterMarkup(id, maps));
        entry = { id, spec: maps.spec };
        cache.set(k, entry);
      }
      el.style.setProperty('--lg-spec', `url(${entry.spec})`);
      if (refract) {
        const bf = `url(#${entry.id})`;
        el.style.backdropFilter = bf;
        el.style.setProperty('-webkit-backdrop-filter', bf);
        el.dataset.lg = 'refract';
      } else el.dataset.lg = 'fallback';
    };

    const ro = new ResizeObserver((entries) => entries.forEach((e) => apply(e.target as HTMLElement)));
    const scan = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>('[data-glass]').forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        ro.observe(el);
        apply(el);
      });
    };
    scan(document);
    const mo = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => n instanceof Element && (n.matches('[data-glass]') ? scan(n.parentElement || document) : scan(n)));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // pointer glare, same as the nav bar
    const hoverOk = window.matchMedia('(hover: hover)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-glass]') as HTMLElement | null;
      if (last && last !== el) delete last.dataset.lgHover;
      last = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lg-gx', `${e.clientX - r.left}px`);
      el.style.setProperty('--lg-gy', `${e.clientY - r.top}px`);
      el.dataset.lgHover = '1';
    };
    if (hoverOk) document.addEventListener('pointermove', move, { passive: true });

    return () => {
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener('pointermove', move);
      defs.remove();
    };
  }, []);
  return null;
}
