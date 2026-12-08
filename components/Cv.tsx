'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getLenis } from '@/lib/scroll';
import { CloseIcon } from './Icons';

/** Stable path: a newer CV replaces this same file. */
export const CV_PATH = '/cv/Khubaib_Nazeer_CV.pdf';
const CV_FILE = 'Khubaib_Nazeer_CV.pdf';
const OPEN_EVENT = 'kn:open-cv';
/** Pages of the CV pre-rendered to images (perf/tools/cvpages.sh), shown in a natively scrolling
 * panel: the browser's PDF plugin in a frame scrolled with lag inside the modal and showed nothing on
 * phones. The PDF itself stays one tap away (Open PDF / Download). */
const CV_PAGES = 1;
const CV_PAGE_W = 1920;
const CV_PAGE_H = 2716;
/** fired with { open } when a modal opens / closes: the page pauses its own motion underneath */
export const MODAL_EVENT = 'kn:modal';

export const DocIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="icStroke">
    <path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
);

const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="icStroke">
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  </svg>
);

/** Opens the CV preview. `icon` renders the round nav-style icon button. */
export function CvButton({ variant = 'pill' }: { variant?: 'pill' | 'icon' }) {
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // modifier clicks keep the plain link behaviour (open the PDF in a new tab)
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: e.currentTarget }));
  };
  return variant === 'icon' ? (
    <a className="socialIc cvIc" href={CV_PATH} target="_blank" rel="noopener" aria-haspopup="dialog" aria-label="View CV" title="CV" onClick={open}>
      <DocIcon />
    </a>
  ) : (
    <a className="pill cvPill lglass" data-glass href={CV_PATH} target="_blank" rel="noopener" aria-haspopup="dialog" onClick={open}>
      <DocIcon />
      View CV
    </a>
  );
}

/** One modal for the page: dark frame, the CV pages as images in a natively scrolling panel, Open PDF / Download, Esc / backdrop / button to close. */
export function CvModal() {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onOpen = (e: Event) => {
      opener.current = ((e as CustomEvent).detail as HTMLElement) || (document.activeElement as HTMLElement);
      setShown(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d || !shown) return;
    if (!d.open) d.showModal();
    getLenis()?.stop();
    document.documentElement.classList.add('cvOpen');
    window.dispatchEvent(new CustomEvent(MODAL_EVENT, { detail: { open: true } }));
    const t = window.setTimeout(() => document.documentElement.classList.add('cvSettled'), 460);
    d.querySelector<HTMLElement>('.cvClose')?.focus();
    return () => window.clearTimeout(t);
  }, [shown]);

  const close = useCallback(() => ref.current?.close(), []);

  // Keep Tab inside the frame (showModal already makes the page inert; this stops focus
  // escaping to the browser chrome from the last control).
  const onKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Tab') return;
    const f = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a[href], button, .cvDoc')).filter((el) => !el.hasAttribute('disabled'));
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!mounted) return null;
  return createPortal(
    <dialog
      ref={ref}
      className="cvDialog"
      aria-labelledby="cv-title"
      data-lenis-prevent
      onKeyDown={onKeyDown}
      onClose={() => {
        setShown(false);
        document.documentElement.classList.remove('cvOpen', 'cvSettled');
        window.dispatchEvent(new CustomEvent(MODAL_EVENT, { detail: { open: false } }));
        if (!document.documentElement.classList.contains('popOpen')) getLenis()?.start();
        opener.current?.focus({ preventScroll: true });
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {shown && (
        <div className="cvFrame">
          <div className="cvHead">
            <h2 id="cv-title">CV</h2>
            <div className="cvActions">
              <a className="pill small solid lglass" data-glass href={CV_PATH} download={CV_FILE}>
                <DownloadIcon />
                Download
              </a>
              <button type="button" className="ic cvClose lglass" data-glass onClick={close} aria-label="Close CV">
                <CloseIcon />
              </button>
            </div>
          </div>
          <div className="cvDoc" tabIndex={0} aria-label="CV preview, scrollable">
            {Array.from({ length: CV_PAGES }, (_, i) => (
              <img
                key={i}
                className="cvPage"
                src={`/cv/cv-page-${i + 1}-1000.webp`}
                srcSet={`/cv/cv-page-${i + 1}-1000.webp 1000w, /cv/cv-page-${i + 1}-${CV_PAGE_W}.webp ${CV_PAGE_W}w`}
                sizes="(max-width: 1040px) 92vw, 960px"
                width={CV_PAGE_W}
                height={CV_PAGE_H}
                alt={CV_PAGES > 1 ? `CV of Khubaib Nazeer, page ${i + 1} of ${CV_PAGES}` : 'CV of Khubaib Nazeer'}
                decoding="async"
                draggable={false}
              />
            ))}
            <p className="cvDocFoot">
              <a className="pill small lglass" data-glass href={CV_PATH} target="_blank" rel="noopener">
                Open PDF <span aria-hidden="true">↗</span>
              </a>
            </p>
          </div>
        </div>
      )}
    </dialog>,
    document.body
  );
}
