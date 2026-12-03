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
 *
 * Performance: refraction is reserved for fine-pointer screens >= 768px wide (laptops/desktops);
 * phones and tablets get the frosted fallback, because every scrolled frame re-runs the
 * backdrop filter and mid-range phone GPUs cannot keep 60fps with several of them on screen.
 * Maps are computed at mount, PNG-encoded off the main thread (canvas.toBlob -> blob: URL,
 * instead of a synchronous toDataURL) and applied in one batch; later size changes rebuild in idle time.
 * The buttons' fractal-noise texture is rendered once to an image
 * instead of an feTurbulence that would be re-synthesised on every filter run.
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

const toUrl = (c: HTMLCanvasElement) =>
  new Promise<string>((res) => {
    if (c.toBlob) c.toBlob((b) => res(b ? URL.createObjectURL(b) : c.toDataURL('image/png')), 'image/png');
    else res(c.toDataURL('image/png'));
  });

/** run fn when the main thread is idle (each call is its own task, so frames can interleave) */
export const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 1200 });
  else window.setTimeout(fn, 60);
};

/**
 * `kind: 'nav'` is the bar's tuning (unchanged). `kind: 'button'` lenses harder (bigger scale,
 * wider fringe) and draws a brighter rim with a second inner hairline, so small controls read as
 * glass. Both encode the bezel weight in the blue channel of the displacement map (feDisplacementMap
 * only reads R/G), which the button filter uses to light the rim and keep the centre calm.
 */
export async function buildMaps(w: number, h: number, radius: number, kind: 'nav' | 'button' = 'nav', withDisp = true): Promise<Maps> {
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
  let disp = '';
  if (withDisp) {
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
  disp = await toUrl(c1);
  }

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

  return { w: W, h: H, disp, spec: await toUrl(c2), scale: Math.round(bezel * (btn ? 2.3 : 1.6)) };
}

export function supportsSvgBackdrop() {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') return false;
  // phones / tablets / touch-only screens: frosted fallback (see the performance note above)
  if (!window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches) return false;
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
  /** false for glass with an opaque fill (nothing of the backdrop shows): rim only, no filter */
  refract?: boolean;
};

export default function LiquidGlass({ className = '', children, refract: allowRefract = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const rawId = useId();
  const fid = `lg${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [refract, setRefract] = useState(false);
  const [maps, setMaps] = useState<Maps | null>(null);

  useEffect(() => {
    const canRefract = allowRefract && supportsSvgBackdrop();
    setRefract(canRefract);
    const el = ref.current;
    if (!el) return;
    let key = '';
    let timer = 0;
    let alive = true;
    const urls: string[] = [];
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w < 8 || h < 8) return;
      const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2;
      const k = `${w}x${h}x${Math.min(r, h / 2)}`;
      if (k === key) return;
      key = k;
      buildMaps(w, h, r, 'nav', canRefract).then((m) => {
        if (!alive || k !== key) return;
        urls.push(m.disp, m.spec);
        setMaps(m);
      });
    };
    // first build runs at mount (hydration, before the intro's JS-driven motion starts); the PNG
    // encode is async, so the bar picks the maps up a moment later
    measure();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => idle(measure), 120);
    });
    ro.observe(el);
    return () => {
      alive = false;
      ro.disconnect();
      window.clearTimeout(timer);
      urls.forEach((u) => u.startsWith('blob:') && URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
function filterMarkup(id: string, m: Maps, noise: string | null) {
  const pass = (k: number, ch: string, out: string) =>
    `<feDisplacementMap in="src" in2="map" scale="${Math.round(m.scale * k)}" xChannelSelector="R" yChannelSelector="G" result="d${out}"/>` +
    `<feColorMatrix in="d${out}" type="matrix" values="${ch}" result="${out}"/>`;
  const lin = (slope: number, icpt = 0) =>
    `<feFuncR type="linear" slope="${slope}" intercept="${icpt}"/><feFuncG type="linear" slope="${slope}" intercept="${icpt}"/><feFuncB type="linear" slope="${slope}" intercept="${icpt}"/>`;
  return (
    `<filter id="${id}" x="0" y="0" width="${m.w}" height="${m.h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    (noise
      ? `<feImage href="${noise}" x="0" y="0" width="${m.w}" height="${m.h}" preserveAspectRatio="none" result="tx"/>`
      : NOISE_PRIMITIVES) +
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

const NOISE_PRIMITIVES =
  `<feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="2" seed="7" result="tx0"/>` +
  `<feColorMatrix in="tx0" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0 0 0 -0.3" result="tx"/>`;

/** The buttons' faint texture, rendered once to a PNG at the button's size (same primitives). */
function renderNoise(w: number, h: number) {
  return new Promise<string | null>((res) => {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
      `<filter id="n" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${NOISE_PRIMITIVES}</filter>` +
      `<rect width="${w}" height="${h}" filter="url(#n)"/></svg>`;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d')!.drawImage(img, 0, 0);
        toUrl(c).then(res);
      } catch {
        res(null);
      }
    };
    img.onerror = () => res(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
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
    // one entry per button size: its filter (built once) and the elements waiting on it
    type Entry = { id: string; key: string; spec: string; ready: boolean; els: Set<HTMLElement> };
    const cache = new Map<string, Entry>();
    const keys = new WeakMap<Element, string>();
    const seen = new WeakSet<Element>();
    const urls: string[] = [];
    let alive = true;
    let n = 0;
    // Maps are computed per size, but applied all at once: every filter added to the
    // page and every backdrop-filter swap costs a style pass, so batching keeps it to one.
    let pending = 0;
    let markup = '';
    const ready: Entry[] = [];
    const flush = () => {
      if (pending || !alive) return;
      if (markup) defs.insertAdjacentHTML('beforeend', markup);
      markup = '';
      ready.splice(0).forEach((e) => {
        e.ready = true;
        e.els.forEach((x) => keys.get(x) === e.key && paint(x, e));
      });
    };

    const paint = (el: HTMLElement, entry: Entry) => {
      el.style.setProperty('--lg-spec', `url(${entry.spec})`);
      if (refract) {
        const bf = `url(#${entry.id})`;
        el.style.backdropFilter = bf;
        el.style.setProperty('-webkit-backdrop-filter', bf);
        el.dataset.lg = 'refract';
      } else el.dataset.lg = 'fallback';
    };

    const apply = (el: HTMLElement) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w < 8 || h < 8) return;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2, w / 2, h / 2);
      const k = `${w}x${h}x${Math.round(r)}`;
      if (keys.get(el) === k) return;
      const prev = keys.get(el);
      if (prev) cache.get(prev)?.els.delete(el);
      keys.set(el, k);
      let entry = cache.get(k);
      if (!entry) {
        const e: Entry = { id: `lgb${n++}`, key: k, spec: '', ready: false, els: new Set() };
        entry = e;
        cache.set(k, e);
        pending++;
        // compute now (mount / hydration), encode async, apply in one batch in flush()
        (async () => {
          if (!alive) return;
          const maps = await buildMaps(w, h, r, 'button', refract);
          const noise = refract ? await renderNoise(maps.w, maps.h) : null;
          if (!alive) return;
          urls.push(maps.disp, maps.spec, noise || '');
          if (refract) markup += filterMarkup(e.id, maps, noise);
          e.spec = maps.spec;
          ready.push(e);
          pending--;
          flush();
        })();
      }
      entry.els.add(el);
      if (entry.ready) paint(el, entry);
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
      alive = false;
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener('pointermove', move);
      defs.remove();
      urls.forEach((u) => u.startsWith('blob:') && URL.revokeObjectURL(u));
    };
  }, []);
  return null;
}
