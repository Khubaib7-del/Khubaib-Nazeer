'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getLenis } from '@/lib/scroll';
import { CloseIcon } from './Icons';

/** Stable path: a newer CV replaces this same file. */
export const CV_PATH = '/cv/Khubaib_Nazeer_CV.pdf';
const CV_FILE = 'Khubaib_Nazeer_CV.pdf';
const OPEN_EVENT = 'kn:open-cv';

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

/** One modal for the page: dark glass frame, embedded PDF, Download, Esc / backdrop / button to close. */
export function CvModal() {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [embed, setEmbed] = useState(true);

  useEffect(() => {
    setMounted(true);
    // Phones (and browsers without a built-in PDF viewer) cannot render a PDF in a frame:
    // they get a clear open-in-new-tab / download panel instead of a blank box.
    const nav = navigator as Navigator & { pdfViewerEnabled?: boolean };
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setEmbed(nav.pdfViewerEnabled !== false && !coarse);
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
    d.querySelector<HTMLElement>('.cvClose')?.focus();
  }, [shown]);

  const close = useCallback(() => ref.current?.close(), []);

  // Keep Tab inside the frame (showModal already makes the page inert; this stops focus
  // escaping to the browser chrome from the last control).
  const onKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Tab') return;
    const f = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a[href], button, iframe')).filter((el) => !el.hasAttribute('disabled'));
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
        document.documentElement.classList.remove('cvOpen');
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
          {embed ? (
            <div className="cvDoc">
              <iframe src={`${CV_PATH}#view=FitH&toolbar=0&navpanes=0`} title="Khubaib Nazeer CV (PDF)" />
            </div>
          ) : (
            <div className="cvFallback">
              <DocIcon />
              <p>{CV_FILE}</p>
              <a className="pill lglass" data-glass href={CV_PATH} target="_blank" rel="noopener">
                Open CV <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>
      )}
    </dialog>,
    document.body
  );
}
