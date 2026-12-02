'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/*
 * Desktop cursor: a tailless, rounded black arrow with a neon outline (the "agent" pointer).
 * It follows the mouse exactly, swells over links and buttons, and shows a small tag beside
 * the tip over elements with data-cursor (e.g. "View", "Drag").
 * Only for fine pointers with motion allowed; the native cursor is hidden only while it runs,
 * and text fields keep their native caret.
 */
const INTERACTIVE = 'a, button, [role="button"], [role="option"], summary, label, select';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable="true"]';

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mq.matches || rm.matches) return;
    const html = document.documentElement;
    const d = dot.current!;
    const r = ring.current!;
    const lab = label.current!;
    html.classList.add('hasCursor');

    const dx = gsap.quickTo(d, 'x', { duration: 0.05, ease: 'power3.out' });
    const dy = gsap.quickTo(d, 'y', { duration: 0.05, ease: 'power3.out' });
    const rx = gsap.quickTo(r, 'x', { duration: 0.18, ease: 'power3.out' });
    const ry = gsap.quickTo(r, 'y', { duration: 0.18, ease: 'power3.out' });

    let shown = false;
    let state = '';
    let text = '';
    const setState = (next: string, nextText = '') => {
      if (next === state && nextText === text) return;
      state = next;
      text = nextText;
      r.dataset.state = next;
      d.dataset.state = next;
      if (nextText) lab.textContent = nextText;
    };

    const resolve = (target: Element | null) => {
      if (!target) return setState('');
      const labelled = target.closest<HTMLElement>('[data-cursor]');
      if (labelled) {
        // The carousel shows "View" while a card is under the pointer, "Drag" elsewhere.
        const t = labelled.dataset.cursorHover && labelled.hasAttribute('data-hover') ? labelled.dataset.cursorHover : labelled.dataset.cursor || '';
        return setState('label', t);
      }
      if (target.closest(TEXT)) return setState('text');
      if (target.closest(INTERACTIVE)) return setState('link');
      setState('');
    };

    let last: Element | null = null;
    let lx = -100;
    let ly = -100;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lx = e.clientX;
      ly = e.clientY;
      if (!shown) {
        shown = true;
        gsap.set([d, r], { x: lx, y: ly });
        html.classList.add('cursorIn');
      }
      dx(lx);
      dy(ly);
      rx(lx);
      ry(ly);
      last = e.target as Element;
      resolve(last);
    };
    // The carousel toggles data-hover without a pointer event; re-check while hovering it.
    const tick = () => {
      if (shown && last && (last as HTMLElement).closest?.('[data-cursor-hover]')) resolve(last);
    };
    gsap.ticker.add(tick);
    const onLeave = () => {
      shown = false;
      html.classList.remove('cursorIn');
    };
    const onDown = () => d.classList.add('down');
    const onUp = () => d.classList.remove('down');

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    const onMq = () => {
      if (!mq.matches || rm.matches) {
        html.classList.remove('hasCursor', 'cursorIn');
      }
    };
    mq.addEventListener('change', onMq);
    rm.addEventListener('change', onMq);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      mq.removeEventListener('change', onMq);
      rm.removeEventListener('change', onMq);
      html.classList.remove('hasCursor', 'cursorIn');
    };
  }, []);

  return (
    <div className="cursor" aria-hidden="true">
      <div className="cRing" ref={ring}>
        <span className="cLabel" ref={label} />
      </div>
      <div className="cDot" ref={dot}>
        <svg className="cArrow" viewBox="0 0 24 24" width="26" height="26">
          <path d="M3.4 2.9 L20.6 9.6 L12.4 12.4 L9.6 20.6 Z" />
        </svg>
      </div>
    </div>
  );
}
