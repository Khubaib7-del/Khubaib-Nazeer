'use client';

import { useEffect, useRef } from 'react';

/*
 * Desktop cursor: a tailless arrow with rounded corners, dark fill and a soft neutral outline.
 *
 * Latency: the arrow is positioned straight from the pointer events (translate3d on its own
 * compositor layer, written in the event handler, no easing, no tween, no per-frame loop), so it
 * moves in the same frame as the pointer. Hover and press only toggle a data attribute; the
 * arrow's scale is a 140ms transform transition on an inner element. No filters are animated and
 * nothing reads layout. The tag over data-cursor elements ("View", "Drag") rides with the arrow.
 *
 * Only for fine pointers with motion allowed. The native cursor is hidden only while the custom one
 * shows (html.cursorIn); it comes back over text fields, inside modal dialogs (top layer), when the
 * pointer leaves the window and for touch / pen input.
 */
const INTERACTIVE = 'a, button, [role="button"], [role="option"], summary, label, select';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable="true"]';
const ARROW = 'M5.45 3.70 L18.74 8.87 Q20.60 9.60 18.71 10.25 L13.91 11.88 Q12.40 12.40 11.88 13.91 L10.25 18.71 Q9.60 20.60 8.94 18.71 L4.13 4.98 Q3.40 2.90 5.45 3.70 Z';

export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mq.matches || rm.matches) return;
    const html = document.documentElement;
    const el = root.current!;
    const lab = label.current!;
    html.classList.add('hasCursor');

    let shown = false;
    let state = '';
    let text = '';
    let last: Element | null = null;
    const setState = (next: string, nextText = '') => {
      if (next === state && nextText === text) return;
      state = next;
      text = nextText;
      el.dataset.state = next;
      if (nextText) lab.textContent = nextText;
    };
    const resolve = (target: Element | null) => {
      if (!target) return setState('');
      const labelled = target.closest<HTMLElement>('[data-cursor]');
      if (labelled) {
        // the project carousel shows "View" while a card is under the pointer, "Drag" elsewhere
        const t = labelled.dataset.cursorHover && labelled.hasAttribute('data-hover') ? labelled.dataset.cursorHover : labelled.dataset.cursor || '';
        return setState('label', t);
      }
      if (target.closest(TEXT)) return setState('text');
      if (target.closest(INTERACTIVE)) return setState('link');
      setState('');
    };

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      html.classList.toggle('cursorIn', on);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        show(false);
        return;
      }
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      show(true);
      // only re-check the hover state when the element under the pointer changes
      if (e.target !== last) {
        last = e.target as Element;
        resolve(last);
      }
    };
    // the carousel toggles data-hover without a pointer event crossing an element boundary
    const mo = new MutationObserver(() => last && resolve(last));
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-hover'] });
    const onLeave = () => show(false);
    const onDown = (e: PointerEvent) => e.pointerType === 'mouse' && (el.dataset.down = '');
    const onUp = () => delete el.dataset.down;

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    const onMq = () => {
      if (!mq.matches || rm.matches) html.classList.remove('hasCursor', 'cursorIn');
    };
    mq.addEventListener('change', onMq);
    rm.addEventListener('change', onMq);

    return () => {
      mo.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      mq.removeEventListener('change', onMq);
      rm.removeEventListener('change', onMq);
      html.classList.remove('hasCursor', 'cursorIn');
    };
  }, []);

  return (
    <div className="cursor" ref={root} aria-hidden="true">
      <div className="cScale">
        <svg className="cArrow" viewBox="0 0 24 24" width="26" height="26">
          <path d={ARROW} />
        </svg>
      </div>
      <span className="cLabel" ref={label} />
    </div>
  );
}
