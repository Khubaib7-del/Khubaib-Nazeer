'use client';

/*
 * Certificate depth carousel. Interaction model (gsap tweened position, drag with velocity,
 * keyboard, autoplay that pauses on hover/focus) adapted from React Bits Depth Carousel
 * (https://reactbits.dev/components/depth-carousel, MIT + Commons Clause), laid out as a
 * symmetric depth rail to match the approved design.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { certificates } from '@/lib/content';
import { prefersReducedMotion } from '@/lib/scroll';

const n = certificates.length;

export default function Certificates() {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pos = useRef(0);
  const tween = useRef<gsap.core.Tween | null>(null);
  const drag = useRef<{ x: number; start: number; moved: boolean; v: number; lx: number; lt: number; id: number } | null>(null);
  const hovered = useRef(false);
  const spread = useRef(300);

  const layout = useCallback((p: number) => {
    const sp = spread.current;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      let d = i - p;
      d = ((d % n) + n) % n;
      if (d > n / 2) d -= n;
      const ad = Math.abs(d);
      el.style.transform = `translate(-50%, -50%) translate3d(${d * sp}px, 0, ${-ad * 260}px) rotateY(${-d * 22}deg)`;
      el.style.opacity = String(Math.max(0, Math.min(1, 1.9 - ad * 0.55)));
      el.style.filter = `blur(${(ad * 3).toFixed(2)}px) brightness(${(1 - ad * 0.3).toFixed(3)})`;
      el.style.zIndex = String(50 - Math.round(ad * 10));
      el.style.pointerEvents = ad < 1.6 ? 'auto' : 'none';
    });
  }, []);

  const go = useCallback(
    (target: number, animate = true) => {
      tween.current?.kill();
      let delta = target - pos.current;
      delta = ((delta % n) + n) % n;
      if (delta > n / 2) delta -= n;
      const proxy = { p: pos.current };
      tween.current = gsap.to(proxy, {
        p: pos.current + delta,
        duration: animate && !prefersReducedMotion() ? 0.8 : 0,
        ease: 'power3.out',
        onUpdate: () => {
          pos.current = proxy.p;
          layout(proxy.p);
        }
      });
      setActive((((Math.round(target) % n) + n) % n));
    },
    [layout]
  );

  useEffect(() => {
    const root = rootRef.current!;
    const fit = () => {
      // Card size follows the viewport (width and height) and the stage is always exactly
      // as tall as the card plus room for its shadow, so the title below can never be covered.
      const w = root.clientWidth;
      const vh = window.innerHeight;
      const byHeight = Math.max(200, (vh - 380) * (900 / 695));
      const cw = Math.round(w < 700 ? Math.min(300, w * 0.74, byHeight) : Math.min(500, w * 0.4, byHeight));
      spread.current = w < 700 ? Math.min(150, w * 0.32) : Math.min(300, cw * 0.6);
      root.style.setProperty('--cw', `${cw}px`);
      root.style.height = `${Math.round((cw * 695) / 900) + 56}px`;
      layout(pos.current);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    window.addEventListener('resize', fit);
    layout(0);
    let timer = 0;
    let inView = false;
    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting));
    io.observe(root);
    if (!prefersReducedMotion()) {
      timer = window.setInterval(() => {
        if (inView && !hovered.current && !drag.current && document.visibilityState === 'visible') go(Math.round(pos.current) + 1);
      }, 3400);
    }
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
      io.disconnect();
      window.clearInterval(timer);
      tween.current?.kill();
    };
  }, [layout, go]);

  const onDown = (e: React.PointerEvent) => {
    tween.current?.kill();
    drag.current = { x: e.clientX, start: pos.current, moved: false, v: 0, lx: e.clientX, lt: performance.now(), id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      rootRef.current?.setPointerCapture(d.id);
    }
    if (!d.moved) return;
    const now = performance.now();
    d.v = (e.clientX - d.lx) / Math.max(1, now - d.lt);
    d.lx = e.clientX;
    d.lt = now;
    pos.current = d.start - dx / (spread.current * 1.1);
    layout(pos.current);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      if (Math.abs(pos.current - Math.round(pos.current)) > 0.01) go(Math.round(pos.current));
      return;
    }
    go(Math.round(pos.current - (d.v * 160) / spread.current));
  };

  const c = certificates[active];

  return (
    <section id="certificates" className="section certs" aria-labelledby="certs-title">
      <div className="secHead">
        <h2 className="h2" id="certs-title" data-reveal>
          <span className="wm"><span className="w">Certificates</span></span>
        </h2>
      </div>
      <div
        className="depth"
        ref={rootRef}
        data-grow
        data-cursor="Drag"
        role="group"
        aria-roledescription="carousel"
        aria-label="Certificates. Use the arrow keys to browse."
        tabIndex={0}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onMouseEnter={() => (hovered.current = true)}
        onMouseLeave={() => (hovered.current = false)}
        onFocus={() => (hovered.current = true)}
        onBlur={() => (hovered.current = false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            go(Math.round(pos.current) + 1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            go(Math.round(pos.current) - 1);
          }
        }}
      >
        <div className="depthStage">
          {certificates.map((cert, i) => (
            <div
              key={cert.title}
              className="cc"
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              onClick={() => !drag.current?.moved && go(i)}
              aria-hidden={i !== active}
            >
              <img src={cert.image} srcSet={`${cert.image.replace('.webp', '-600.webp')} 600w, ${cert.image} 900w`} sizes="(max-width: 700px) 300px, 500px" alt={cert.alt} loading="lazy" decoding="async" width={900} height={695} draggable={false} />
            </div>
          ))}
        </div>
      </div>
      <div className="cmeta" aria-live="polite">
        <h3>{c.title}</h3>
        <p>
          {c.issuer}
          {c.date ? ` · ${c.date}` : ''}
        </p>
        {c.verifyUrl && (
          <a className="pill small" href={c.verifyUrl} target="_blank" rel="noopener">
            Verify <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
      <ul className="sr-only" aria-label="All certificates">
        {certificates.map((cert) => (
          <li key={cert.title}>
            {cert.title}, {cert.issuer}
            {cert.date ? `, ${cert.date}` : ''}
            {cert.verifyUrl ? (
              <>
                {' '}
                <a href={cert.verifyUrl} tabIndex={-1}>
                  verify {cert.title}
                </a>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
