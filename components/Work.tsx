'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import dynamic from 'next/dynamic';
import type { FlexCarouselHandle, HoverRect } from './FlexCarousel';
import { GlobeIcon, GitHubIcon, VideoIcon, CloseIcon } from './Icons';
import { MODAL_EVENT } from './Cv';
import { projects, workNote, type Project } from '@/lib/content';
import { afterIntro, getLenis, onLenis, prefersReducedMotion } from '@/lib/scroll';

type Mode = 'auto' | 'flex' | 'list';

// The WebGL carousel (and ogl) is its own chunk, fetched after first paint instead of with the intro.
const FlexCarousel = dynamic(() => import('./FlexCarousel'), { ssr: false });

const supportsFlex = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // probe only: release the context
    return !!gl;
  } catch {
    return false;
  }
};

const items = projects.map((p) => ({ src: p.poster, srcSmall: p.poster.replace('poster.webp', 'poster-640.webp'), video: p.loop, title: p.name, subtitle: p.oneLiner, alt: `${p.name} preview` }));

function ProjectLinks({ p, onDemo, tabbable = true }: { p: Project; onDemo: (p: Project) => void; tabbable?: boolean }) {
  const t = tabbable ? undefined : -1;
  return (
    <div className="icRow">
      {p.live && (
        <a className="ic lglass" data-glass href={p.live} target="_blank" rel="noopener" aria-label={`${p.name} live site`} title="Live site" tabIndex={t}>
          <GlobeIcon />
        </a>
      )}
      {p.github && (
        <a className="ic lglass" data-glass href={p.github} target="_blank" rel="noopener" aria-label={`${p.name} on GitHub`} title="GitHub" tabIndex={t}>
          <GitHubIcon />
        </a>
      )}
      {p.demo && (
        <button type="button" className="ic lglass" data-glass onClick={() => onDemo(p)} aria-label={`Watch the ${p.name} video demo`} title="Video demo" tabIndex={t}>
          <VideoIcon />
        </button>
      )}
    </div>
  );
}

export default function Work() {
  const [mode, setMode] = useState<Mode>('auto');
  const [active, setActive] = useState(0);
  const [pop, setPop] = useState<{ index: number; from: HoverRect | null; by: 'hover' | 'click' } | null>(null);
  const [demo, setDemo] = useState<Project | null>(null);
  const [mounted, setMounted] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const handle = useRef<FlexCarouselHandle | null>(null);
  const hoverTimer = useRef<number>(0);
  const popOpen = useRef(false);
  const openedAt = useRef(0);
  const keyboardOpen = useRef(false);
  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setMounted(true);
    // The bending WebGL carousel runs everywhere WebGL2 exists (phones included, with touch
    // drag, momentum and tap-to-preview); the flat snap row is only the no-WebGL fallback.
    setNarrow(window.matchMedia('(max-width: 760px)').matches);
    // The WebGL probe, the carousel chunk and its shader / render-target setup wait until the intro
    // has finished (and the main thread is idle), so none of it can make the intro hitch. The section
    // keeps the carousel's layout ('auto' reserves the same space) so ScrollTrigger's measurements hold.
    return afterIntro(() => setMode(supportsFlex() ? 'flex' : 'list'), 800);
  }, []);

  // The CV modal covers the page: the carousel stops drifting, drawing and playing its videos.
  useEffect(() => {
    const onModal = (e: Event) => {
      const open = !!(e as CustomEvent<{ open: boolean }>).detail?.open;
      if (!popOpen.current) handle.current?.setPaused(open);
    };
    window.addEventListener(MODAL_EVENT, onModal);
    return () => window.removeEventListener(MODAL_EVENT, onModal);
  }, []);

  // Scroll drives the carousel a little: page velocity nudges the drift while the section is on screen.
  useEffect(() => {
    if (mode !== 'flex') return;
    let inView = false;
    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting));
    if (sectionRef.current) io.observe(sectionRef.current);
    let unsub: (() => void) | null = null;
    const off = onLenis((l) => {
      unsub?.();
      unsub = l.on('scroll', (ev: { velocity: number }) => {
        if (inView && !popOpen.current) handle.current?.nudge(ev.velocity * 1.4);
      });
    });
    return () => {
      io.disconnect();
      off();
      unsub?.();
    };
  }, [mode]);

  const openPop = useCallback((index: number, from: HoverRect | null, by: 'hover' | 'click' = 'click') => {
    window.clearTimeout(hoverTimer.current);
    if (popOpen.current) return;
    popOpen.current = true;
    const ae = document.activeElement as HTMLElement | null;
    keyboardOpen.current = !!ae && ae.matches(':focus-visible');
    handle.current?.setPaused(true);
    getLenis()?.stop();
    document.documentElement.classList.add('popOpen');
    openedAt.current = performance.now();
    setPop({ index, from, by });
  }, []);

  const closePop = useCallback(() => {
    if (!popOpen.current) return;
    const root = document.querySelector('.pop') as HTMLElement | null;
    document.documentElement.classList.remove('popOpen');
    const done = () => {
      popOpen.current = false;
      setPop(null);
      handle.current?.setPaused(false);
      getLenis()?.start();
    };
    if (!root || prefersReducedMotion()) return done();
    gsap.to(root.querySelectorAll('.popCard, .popBar'), { opacity: 0, y: 14, scale: 0.97, duration: 0.28, ease: 'power2.in' });
    gsap.to(root.querySelector('.popBackdrop'), { opacity: 0, duration: 0.32, ease: 'power2.in', onComplete: done });
  }, []);

  const onHover = useCallback(
    (index: number, rect: HoverRect | null) => {
      window.clearTimeout(hoverTimer.current);
      if (index < 0 || popOpen.current) return;
      hoverTimer.current = window.setTimeout(() => openPop(index, rect, 'hover'), 320);
    },
    [openPop]
  );

  const openDemo = useCallback((p: Project) => {
    setDemo(p);
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (demo) {
      if (!d.open) d.showModal();
      getLenis()?.stop();
    }
  }, [demo]);

  // Pop animation (FLIP from the hovered card's rect to the centred preview).
  useEffect(() => {
    if (!pop) return;
    const root = document.querySelector('.pop') as HTMLElement | null;
    if (!root) return;
    const card = root.querySelector('.popCard') as HTMLElement;
    const bar = root.querySelector('.popBar') as HTMLElement;
    const backdrop = root.querySelector('.popBackdrop') as HTMLElement;
    const video = card.querySelector('video');
    video?.play().catch(() => {});
    const reduce = prefersReducedMotion();
    const end = card.getBoundingClientRect();
    const tl = gsap.timeline();
    tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: reduce ? 0 : 0.45, ease: 'power2.out' }, 0);
    if (pop.from && !reduce) {
      const f = pop.from;
      tl.fromTo(
        card,
        { x: f.left + f.width / 2 - (end.left + end.width / 2), y: f.top + f.height / 2 - (end.top + end.height / 2), scaleX: f.width / end.width, scaleY: f.height / end.height, borderRadius: 16 },
        { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 22, duration: 0.75, ease: 'expo.out' },
        0
      );
    } else {
      tl.fromTo(card, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: reduce ? 0 : 0.5, ease: 'power3.out' }, 0);
    }
    tl.fromTo(bar, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: reduce ? 0 : 0.6, ease: 'expo.out' }, reduce ? 0 : 0.2);
    tl.fromTo(bar.querySelectorAll('.ic'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: reduce ? 0 : 0.5, stagger: 0.08, ease: 'back.out(1.8)' }, reduce ? 0 : 0.3);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePop();
    };
    window.addEventListener('keydown', onKey);
    if (keyboardOpen.current) (bar.querySelector('.ic') as HTMLElement | null)?.focus({ preventScroll: true });
    return () => {
      tl.kill();
      window.removeEventListener('keydown', onKey);
    };
  }, [pop, closePop]);

  const entered = useRef(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    entered.current = false;
    origin.current = null;
  }, [pop]);

  // Hover-opened previews close when the pointer leaves them; click-opened ones stay until dismissed.
  const onBackdropMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || pop?.by !== 'hover') return;
    if (!origin.current) {
      origin.current = { x: e.clientX, y: e.clientY };
      return;
    }
    if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) < 40) return;
    const wrap = document.querySelector('.popWrap') as HTMLElement | null;
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
    const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    if (entered.current || Math.hypot(dx, dy) > 140) closePop();
  };

  const p = pop ? projects[pop.index] : null;
  const cur = projects[active];

  return (
    <section id="projects" className="section work" ref={sectionRef} data-mode={mode} aria-labelledby="work-title">
      <div className="secHead">
        <h2 className="h2" id="work-title" data-reveal>
          <span className="wm"><span className="w">Projects</span></span>
        </h2>
        <p className="note" data-fade>
          {workNote}
        </p>
      </div>

      <div className="workStage" data-grow>
        {mode === 'flex' && (
          <FlexCarousel
            items={items}
            preset="liquid"
            cardHeight={narrow ? 0.54 : 0.46}
            {...(narrow ? { lensWidth: 0.88 } : {})}
            gap={narrow ? 10 : 14}
            radius={16}
            fit="wide"
            drift={narrow ? 26 : 36}
            onChange={(i) => setActive(i)}
            onHover={onHover}
            onSelect={(i, _it, rect) => openPop(i, rect)}
            onReady={(h) => (handle.current = h)}
            label="Selected work carousel. Use arrow keys to move and Enter to preview a project."
            className="flexHost"
            cursorLabel="Drag"
            cursorHoverLabel="View"
          />
        )}
        <ol className="workList" aria-label="Projects">
          {projects.map((proj, i) => (
            <li key={proj.slug} className="workItem">
              <article className="workCard" aria-labelledby={`p-${proj.slug}`}>
                <button
                  type="button"
                  className="workThumb"
                  data-cursor="View"
                  onClick={(e) => {
                    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    openPop(i, { left: r.left, top: r.top, width: r.width, height: r.height });
                  }}
                  aria-label={`Preview ${proj.name}`}
                  tabIndex={mode === 'flex' ? -1 : undefined}
                >
                  <img src={proj.poster} srcSet={`${proj.poster.replace('poster.webp', 'poster-640.webp')} 640w, ${proj.poster} 1280w`} sizes="(max-width: 760px) 82vw, 420px" alt={`${proj.name} screenshot`} loading="lazy" decoding="async" width={640} height={400} />
                </button>
                <div className="workText">
                  <h3 id={`p-${proj.slug}`}>{proj.name}</h3>
                  <p className="workOne">{proj.oneLiner}</p>
                  <p className="workDesc">{proj.description}</p>
                  <p className="workTech">{proj.tech.join(' · ')}</p>
                  <ProjectLinks p={proj} onDemo={openDemo} tabbable={mode !== 'flex'} />
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>

      {mode !== 'list' && (
        <div className="workMeta" aria-hidden="true" data-fade>
          <div className="workMetaTitle" key={cur.slug}>
            {cur.name}
          </div>
          <div className="workMetaSub">
            {cur.oneLiner} · {cur.tech.slice(0, 3).join(' · ')}
          </div>
        </div>
      )}

      {mounted &&
        p &&
        createPortal(
          <div className="pop" role="dialog" aria-modal="true" aria-label={`${p.name} preview`} data-by={pop?.by}>
            <div className="popBackdrop" onClick={closePop} onPointerMove={onBackdropMove} onWheel={closePop} />
            <div className="popWrap" onPointerEnter={() => (entered.current = true)} onPointerLeave={(e) => e.pointerType === 'mouse' && pop?.by === 'hover' && closePop()}>
              <div
                className="popCard"
                data-cursor={p.demo ? 'Play' : undefined}
                onClick={(e) => {
                  // not for the close button, and not the click from the same tap that opened the preview
                  if ((e.target as Element).closest('button, a')) return;
                  if (p.demo && popOpen.current && performance.now() - openedAt.current > 450) openDemo(p);
                }}
              >
                {p.loop ? (
                  <>
                    <video key={p.slug} src={p.loop} poster={p.poster} muted loop playsInline autoPlay preload="auto" aria-label={`${p.name} demo loop`} />
                    <span className="playing">
                      <i />
                      Playing demo
                    </span>
                  </>
                ) : (
                  <img key={p.slug} src={p.poster} alt={`${p.name} screenshot`} decoding="async" />
                )}
                <button type="button" className="popClose ic lglass" data-glass onClick={closePop} aria-label="Close preview">
                  <CloseIcon />
                </button>
              </div>
              <div className="popBar">
                <div className="popText">
                  <h3>{p.name}</h3>
                  <p>{p.oneLiner}</p>
                  <p className="popTech">{p.tech.join(' · ')}</p>
                </div>
                <ProjectLinks p={p} onDemo={openDemo} />
              </div>
            </div>
          </div>,
          document.body
        )}

      {mounted &&
        createPortal(
      <dialog
        ref={dialogRef}
        className="demoDialog"
        aria-label={demo ? `${demo.name} video demo` : 'Video demo'}
        onClose={() => {
          setDemo(null);
          if (!popOpen.current) getLenis()?.start();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
      >
        {demo && demo.demo && (
          <div className="demoInner">
            <div className="demoHead">
              <span>{demo.name} — video demo</span>
              <button type="button" className="ic lglass" data-glass onClick={() => dialogRef.current?.close()} aria-label="Close video">
                <CloseIcon />
              </button>
            </div>
            <video src={demo.demo} poster={demo.poster} controls autoPlay playsInline preload="metadata" />
          </div>
        )}
      </dialog>,
          document.body
        )}
    </section>
  );
}
