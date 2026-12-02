'use client';

import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis, prefersReducedMotion } from '@/lib/scroll';
import ContactForm from './ContactForm';

/**
 * The enquiry form stays folded away until it is asked for. "Book a call" expands it
 * (grid-rows 0fr → 1fr plus opacity, CSS only, so reduced motion simply snaps), moves focus to
 * the first field and turns into the collapse control. While folded the form is inert, so it is
 * out of the tab order and hidden from assistive tech.
 */
export default function BookCall({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const panel = panelRef.current;
    if (!panel) return;
    const reduce = prefersReducedMotion();
    const settle = () => {
      ScrollTrigger.refresh();
      getLenis()?.resize();
    };
    if (open) {
      const field = panel.querySelector<HTMLElement>('input:not([type="hidden"]):not([tabindex="-1"]), textarea, button');
      field?.focus({ preventScroll: true });
      const t = window.setTimeout(
        () => {
          // once expanded, let the category dropdown overflow the panel
          panel.classList.add('isSettled');
          settle();
          const r = panel.getBoundingClientRect();
          if (r.bottom > window.innerHeight) {
            const lenis = getLenis();
            const target = Math.max(0, r.top + window.scrollY - 110);
            if (lenis) lenis.scrollTo(target, { duration: 1.1 });
            else window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
          }
        },
        reduce ? 0 : 560
      );
      return () => window.clearTimeout(t);
    }
    panel.classList.remove('isSettled');
    const t = window.setTimeout(settle, reduce ? 0 : 560);
    return () => window.clearTimeout(t);
  }, [open]);

  return (
    <>
      <div className="ctaRow">
        <button
          ref={btnRef}
          type="button"
          className={`pill frost bookCall${open ? ' isOpen' : ''}`}
          aria-expanded={open}
          aria-controls="book-call-panel"
          onClick={() => setOpen((o) => !o)}
        >
          Book a call
          <span className="bcIc lglass" data-glass aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 6v12M6 12h12" />
            </svg>
          </span>
        </button>
        {children}
      </div>
      <div
        id="book-call-panel"
        ref={panelRef}
        className={`bcPanel${open ? ' isOpen' : ''}`}
        inert={!open}
      >
        <div className="bcInner">
          <ContactForm />
        </div>
      </div>
    </>
  );
}
