'use client';

/*
 * Certifications: a stacked coverflow.
 *
 * The active certificate sits large in the centre and in front; its two neighbours are smaller and
 * tucked behind it on either side, the outer two smaller still at the edges. Depth comes from
 * scale, z-order and offset only (a flat coverflow, after Swiper's EffectCoverflow "stretch / scale /
 * depth" and EffectCards' per-slide offset, without the rotation), with dimming and, on desktop, a
 * light blur that grows away from the centre. Under the stack: the active certificate's title,
 * issuer, date and a short summary of the course (from its official course page), then a row of
 * five thumbnails (after Swiper's Thumbs module) flanked by prev / next buttons.
 *
 * Motion: one GSAP tween drives a single float position; every card's transform / opacity / filter
 * is derived from its distance to that position (no layout animation). The rail loops.
 *
 * Inputs and the "moves two certificates" bug. Each input now moves exactly one card:
 *  - buttons / arrow keys step from the integer card the rail is heading to (`target`), never from
 *    Math.round() of the in-flight tween position (a press past the halfway point of a running
 *    animation used to skip a card); held keys ignore auto-repeat;
 *  - the old autoplay could fire right behind a press (the arrows sat outside its hover-pause area),
 *    which read as a double move; there is no autoplay now;
 *  - a drag snaps to the nearest card (a short quick flick moves one), and the click that ends a
 *    drag is swallowed so it cannot also select the card under the pointer (Swiper's preventClicks);
 *  - a horizontal trackpad gesture moves at most one card and its inertia tail is ignored until the
 *    wheel has been quiet for 260ms (a pause inside the inertia used to start a second move).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { certificates } from '@/lib/content';
import { prefersReducedMotion } from '@/lib/scroll';

const n = certificates.length;

// slot values at distance 0, 1, 2 from the centre (interpolated in between); 2.5 is the hidden wrap seam
const SCALE = [1, 0.8, 0.64];
const DIM = [0, 0.32, 0.55];
const BLUR = [0, 2.5, 5];

const lerpAt = (arr: number[], ad: number) => {
  const i = Math.min(Math.floor(ad), arr.length - 1);
  if (i >= arr.length - 1) return arr[arr.length - 1];
  const f = ad - i;
  return arr[i] + (arr[i + 1] - arr[i]) * f;
};

const shortWrap = (d: number) => {
  let x = ((d % n) + n) % n;
  if (x > n / 2) x -= n;
  return x;
};

export default function Certificates() {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pos = useRef(0);
  const target = useRef(0);
  const tween = useRef<gsap.core.Tween | null>(null);
  const drag = useRef<{ x: number; start: number; moved: boolean; t0: number; id: number } | null>(null);
  const suppressClick = useRef(false);
  const geo = useRef({ cw: 600, x1: 200, x2: 360 });
  // fine pointer: blurred sides; touch screens: dim only (a live blur on large layers is costly there)
  const softBlur = useRef(true);

  const layout = useCallback((p: number) => {
    const { x1, x2 } = geo.current;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const d = shortWrap(i - p);
      const ad = Math.abs(d);
      const x = Math.sign(d) * (ad <= 1 ? ad * x1 : x1 + (Math.min(ad, 2.5) - 1) * (x2 - x1));
      const s = lerpAt(SCALE, ad);
      el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, 0) scale(${s.toFixed(4)})`;
      el.style.opacity = String(ad <= 2 ? 1 : Math.max(0, 1 - (ad - 2) * 2));
      el.style.setProperty('--dim', lerpAt(DIM, ad).toFixed(3));
      el.style.filter = softBlur.current && ad > 0.02 ? `blur(${lerpAt(BLUR, ad).toFixed(2)}px)` : '';
      el.style.zIndex = String(50 - Math.round(ad * 10));
      el.style.pointerEvents = ad < 2.2 ? 'auto' : 'none';
    });
  }, []);

  const go = useCallback(
    (to: number, animate = true) => {
      tween.current?.kill();
      target.current = to;
      const proxy = { p: pos.current };
      tween.current = gsap.to(proxy, {
        p: to,
        duration: animate && !prefersReducedMotion() ? 0.75 : 0,
        ease: 'power3.out',
        onUpdate: () => {
          pos.current = proxy.p;
          layout(proxy.p);
        }
      });
      const idx = ((Math.round(to) % n) + n) % n;
      if (rootRef.current) rootRef.current.dataset.index = String(idx);
      setActive(idx);
    },
    [layout]
  );

  /** one card left (-1) or right (+1) from where the rail is heading */
  const step = useCallback((dir: 1 | -1) => go(target.current + dir), [go]);
  /** bring certificate i to the centre by the shorter way round */
  const select = useCallback((i: number) => {
    const d = shortWrap(i - target.current);
    if (Math.abs(d) > 0.01) go(target.current + d);
  }, [go]);

  useEffect(() => {
    const root = rootRef.current!;
    root.dataset.index = '0';
    softBlur.current = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const fit = () => {
      // HARD RULE: the centre certificate keeps the round-2 size: ~60vw on desktop (capped at 860px),
      // ~88vw on phones, never taller than ~78% of the viewport.
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const byHeight = Math.max(220, vh * 0.78 * (900 / 695));
      const cw = Math.round(vw < 700 ? Math.min(vw * 0.88, byHeight) : Math.min(860, vw * 0.6, byHeight));
      // what each side card shows past the one in front of it
      const side = Math.max(0, (vw - cw) / 2 - (vw < 700 ? 4 : 28));
      const p1 = Math.max(vw < 700 ? 16 : 40, side * 0.54);
      const p2 = Math.max(vw < 700 ? 10 : 28, side * 0.46);
      const x1 = cw / 2 + p1 - (SCALE[1] * cw) / 2;
      const x2 = cw / 2 + p1 + p2 - (SCALE[2] * cw) / 2;
      geo.current = { cw, x1, x2 };
      root.style.setProperty('--cw', `${cw}px`);
      root.style.height = `${Math.round((cw * 695) / 900) + (vw < 700 ? 28 : 56)}px`;
      layout(pos.current);
    };
    cardRefs.current.forEach((el) => {
      const im = el?.querySelector('img');
      if (el && im?.complete && im.naturalWidth) el.style.aspectRatio = `${im.naturalWidth} / ${im.naturalHeight}`;
    });
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    window.addEventListener('resize', fit);
    fit();

    // Trackpad two-finger swipes (and shift + wheel). Only mostly-horizontal gestures are taken, so
    // vertical page scrolling over the stack is never hijacked. One gesture = at most one card.
    let wt = 0;
    let wStart = 0;
    let wheeling = false;
    let quietUntil = 0;
    const onWheel = (e: WheelEvent) => {
      const dx = e.deltaX;
      if (Math.abs(dx) <= Math.abs(e.deltaY) || Math.abs(dx) < 1.5 || e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation(); // keep the smooth-scroll layer out of horizontal gestures
      const now = performance.now();
      if (!wheeling && now < quietUntil) {
        quietUntil = now + 260; // still the inertia tail of the last gesture
        return;
      }
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? root.clientWidth : 1;
      if (!wheeling) {
        tween.current?.kill();
        wheeling = true;
        wStart = target.current;
        pos.current = target.current;
      }
      pos.current = Math.max(wStart - 1, Math.min(wStart + 1, pos.current + (dx * unit) / (geo.current.x1 * 1.6)));
      layout(pos.current);
      window.clearTimeout(wt);
      wt = window.setTimeout(() => {
        wheeling = false;
        quietUntil = performance.now() + 260;
        const moved = pos.current - wStart;
        go(moved > 0.12 ? wStart + 1 : moved < -0.12 ? wStart - 1 : wStart);
      }, 140);
    };
    root.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      root.removeEventListener('wheel', onWheel);
      window.clearTimeout(wt);
      ro.disconnect();
      window.removeEventListener('resize', fit);
      tween.current?.kill();
    };
  }, [layout, go]);

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, start: target.current, moved: false, t0: performance.now(), id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      tween.current?.kill();
      rootRef.current?.setPointerCapture(d.id);
    }
    if (!d.moved) return;
    pos.current = d.start - dx / (geo.current.x1 * 1.15);
    layout(pos.current);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moved) return; // a tap: the card's own click handles it
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
    // snap to the nearest card; a short swipe (under 250ms and 30px) that did not reach halfway still
    // moves one card, the way Swiper's shortSwipes do
    let to = Math.round(pos.current);
    const moved = pos.current - d.start;
    if (to === d.start && performance.now() - d.t0 < 250 && Math.abs(moved) * geo.current.x1 * 1.15 > 30) to = d.start + (moved > 0 ? 1 : -1);
    go(to);
  };

  const c = certificates[active];

  return (
    <section id="certifications" className="section certs" aria-labelledby="certs-title">
      <div className="secHead">
        <h2 className="h2" id="certs-title" data-reveal>
          <span className="wm"><span className="w">Certifications</span></span>
        </h2>
      </div>
      <div
        className="depth"
        ref={rootRef}
        data-grow
        data-cursor="Drag"
        role="group"
        aria-roledescription="carousel"
        aria-label="Certifications. Use the arrow keys to browse."
        tabIndex={0}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          e.preventDefault();
          if (e.repeat) return; // holding the key moves one card, not one per auto-repeat
          step(e.key === 'ArrowRight' ? 1 : -1);
        }}
      >
        {certificates.map((cert, i) => (
          <div
            key={cert.title}
            className="cc"
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            onClick={() => {
              if (suppressClick.current) return;
              select(i);
            }}
            aria-hidden={i !== active}
          >
            <img src={cert.image} srcSet={`${cert.image.replace('.webp', '-600.webp')} 600w, ${cert.image} 900w`} sizes="(max-width: 700px) 88vw, 860px" alt={cert.alt} loading="lazy" decoding="async" width={900} height={695} draggable={false} onLoad={(e) => {
                // keep each certificate's own proportions instead of cropping
                const im = e.currentTarget;
                if (im.naturalWidth && im.naturalHeight) im.parentElement!.style.aspectRatio = `${im.naturalWidth} / ${im.naturalHeight}`;
              }} />
          </div>
        ))}
      </div>

      {/* the presented certificate, explained */}
      <div className="cmeta" aria-live="polite">
        <div className="cmetaIn" key={active}>
          <h3>{c.title}</h3>
          <p className="cmetaBy">
            {c.issuer}
            {c.date ? <> · <time dateTime={c.isoDate}>{c.date}</time></> : null}
          </p>
          <p className="cmetaSum">{c.summary}</p>
          {c.verifyUrl ? (
            <a className="cmetaLink" href={c.verifyUrl} target="_blank" rel="noopener" aria-label={`Verify ${c.title}`}>
              Verify <span aria-hidden="true">↗</span>
            </a>
          ) : (
            <a className="cmetaLink" href={c.image} target="_blank" rel="noopener" aria-label={`View the ${c.title} certificate`}>
              View certificate <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>

      <div className="cthumbs">
        <button type="button" className="ic lglass certArrow" data-glass aria-label="Previous certificate" onClick={() => step(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="icStroke">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <ul className="cthumbRow" aria-label="All certifications">
          {certificates.map((cert, i) => (
            <li key={cert.title}>
              <button type="button" className="cthumb" aria-current={i === active ? 'true' : undefined} aria-label={`Show ${cert.title}`} onClick={() => select(i)}>
                <img src={cert.image.replace('.webp', '-600.webp')} alt="" width={120} height={84} loading="lazy" decoding="async" draggable={false} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="ic lglass certArrow" data-glass aria-label="Next certificate" onClick={() => step(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="icStroke">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  );
}
