'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { LINE_PATHS, LINE_VIEWBOX } from '@/lib/lineArt';
import { LOADER_DONE, getLenis, markIntroDone } from '@/lib/scroll';
import { profile } from '@/lib/content';
import { hideRoll, rollChars } from '@/lib/roll';

const HALVES = ['KHUBAIB', 'NAZEER'];

declare global {
  interface Window {
    __knT?: number;
  }
}

// Intro: the name rises, splits apart, a line portrait draws itself in the gap,
// the photo wipes in and morphs into the hero portrait. Real time (not scroll).
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains('loading')) return;
    if (window.__knT) window.clearTimeout(window.__knT);
    window.scrollTo(0, 0);

    const el = root.current!;
    const loader = el.querySelector('.loader') as HTMLElement;
    const lname = el.querySelector('.lname') as HTMLElement;
    const halves = [...el.querySelectorAll<HTMLElement>('.lhalf')];
    const rule = el.querySelector('.lrule') as HTMLElement;
    const draw = el.querySelector('.ldraw') as SVGSVGElement;
    const paths = [...draw.querySelectorAll<SVGPathElement>('path')];
    const pcard = el.querySelector('.pcard') as HTMLElement;
    const pimg = pcard.querySelector('img') as HTMLImageElement;
    const heroImg = document.querySelector('[data-hero-portrait]') as HTMLElement | null;
    const heroName = document.querySelector('[data-roll]') as HTMLElement | null;
    const heroCtas = document.querySelector('.heroCtas');
    const nav = document.querySelector('.nav');

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const narrow = vw < 760;
    const drawW = narrow ? Math.min(280, vw * 0.66) : Math.min(420, vw * 0.29);
    const drawH = (drawW * 760) / 644;
    draw.style.width = `${drawW}px`;
    draw.style.height = `${drawH}px`;
    const split = narrow ? drawH / 2 + 18 : drawW / 2 + 40;
    const cw = narrow ? Math.min(300, vw * 0.7) : Math.min(400, vw * 0.28);
    const ch = cw * 1.25;
    const start = { left: vw / 2 - cw / 2, top: vh / 2 - ch / 2, width: cw, height: ch };

    // Each stroke is one dash as long as the path plus a longer gap, parked 1px into the gap.
    // (A gap exactly as long as the path left a zero-length dash at the path's end, and its round
    // line cap rendered as a white dot on every undrawn stroke for the whole intro.)
    const lens = paths.map((p) => p.getTotalLength());
    paths.forEach((p, i) => {
      p.style.strokeDasharray = `${lens[i]} ${lens[i] + 8}`;
      p.style.strokeDashoffset = `${lens[i] + 1}`;
    });
    // Hidden from first paint until every stroke is reset, so the finished portrait never flashes.
    draw.classList.add('ready');

    // The rule under the name, the name's blur-out and the loader's fades run as Web Animations on
    // transform / opacity / filter, which Chromium runs on the compositor: started from the timeline,
    // but a busy main thread (hydration, decodes) can no longer make them stick or jump.
    rule.style.width = `${narrow ? Math.min(260, vw * 0.6) : Math.min(560, vw * 0.39)}px`;
    rule.style.transform = 'translateX(-50%) scaleX(0)';
    const anims: Animation[] = [];
    const IN_OUT = 'cubic-bezier(0.45, 0, 0.55, 1)'; // ~ power2.inOut
    const waapi = (target: Element, frames: Keyframe[], ms: number) => () => {
      const a = target.animate(frames, { duration: ms, easing: IN_OUT, fill: 'forwards' });
      a.playbackRate = tl.timeScale();
      anims.push(a);
    };
    gsap.set(pcard, { ...start, opacity: 0, clipPath: 'inset(50% 0% 50% 0% round 24px)', borderRadius: 24 });
    gsap.set(pimg, { scale: 1.12 });
    if (heroName) hideRoll(heroName);
    gsap.set(heroCtas, { opacity: 0, y: 26 });
    gsap.set(nav, { opacity: 0, y: -16 });

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      // the page unlocks here, but the hero name is still rolling in: heavy deferred work (glass
      // maps, the carousel) keeps waiting for INTRO_DONE at the end of the timeline
      html.classList.add('introRolling');
      html.classList.remove('loading');
      if (heroImg) heroImg.style.opacity = '1';
      getLenis()?.start();
      // ScrollEffects builds its triggers on this event and runs the one ScrollTrigger.refresh()
      window.dispatchEvent(new Event(LOADER_DONE));
    };

    // One timeline for the whole intro, including the hero name. It waits for the fonts (preloaded,
    // so normally no wait at all) so the name never re-lays out mid-roll.
    const done = () => {
      html.classList.remove('introRolling');
      markIntroDone();
    };
    const tl = gsap.timeline({ paused: true, onComplete: done });
    // The letters rise with a CSS animation from first paint (no JS wait); see .lc in globals.css.
    tl.add(waapi(rule, [{ transform: 'translateX(-50%) scaleX(0)' }, { transform: 'translateX(-50%) scaleX(1)' }], 1200), 0.4);
    tl.add(waapi(rule, [{ transform: 'translateX(-50%) scaleX(1)', opacity: 1 }, { transform: 'translateX(-50%) scaleX(1)', opacity: 0 }], 600), 1.6);
    tl.to(halves[0], narrow ? { y: -split, duration: 0.9, ease: 'power2.inOut' } : { x: -split, duration: 0.9, ease: 'power2.inOut' }, 1.6);
    tl.to(halves[1], narrow ? { y: split, duration: 0.9, ease: 'power2.inOut' } : { x: split, duration: 0.9, ease: 'power2.inOut' }, 1.6);
    const N = paths.length;
    paths.forEach((p, i) => tl.to(p, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out' }, 2.0 + (i / N) * 1.9));
    tl.add(waapi(draw, [{ opacity: 1 }, { opacity: 0 }], 500), 4.1);
    tl.to(pcard, { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 0.7, ease: 'power2.inOut' }, 4.3);
    tl.add(waapi(lname, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(12px)' }], 700), 4.6);
    tl.add(waapi(loader, [{ opacity: 1 }, { opacity: 0 }], 1000), 4.8);
    // the hero portrait's box, read now (the page is locked at the top, so it cannot move) instead of
    // forcing a layout in the middle of the intro
    const hr = heroImg?.getBoundingClientRect();
    const tgt = hr && hr.width > 0 ? { left: hr.left, top: hr.top, width: hr.width, height: hr.height } : start;
    tl.add(() => {
      // FLIP: park the card on the hero portrait's box, then animate only its transform from the
      // centred start box, so the morph never touches layout.
      const now = start;
      gsap.set(pcard, { ...tgt, clipPath: 'none', borderRadius: 28, transformOrigin: '0 0', x: now.left - tgt.left, y: now.top - tgt.top, scaleX: now.width / tgt.width, scaleY: now.height / tgt.height, force3D: true });
      tl.to(pcard, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 1.4, ease: 'power2.inOut' }, 4.8);
      tl.to(pimg, { scale: 1.06, duration: 1.4, ease: 'power2.inOut' }, 4.8);
    }, 4.8);
    tl.add(() => {
      if (heroImg) heroImg.style.opacity = '1';
    }, 6.2);
    tl.set(pcard, { display: 'none' }, 6.25);
    // the name rolls in only once the portrait has settled
    if (heroName) {
      tl.fromTo(rollChars(heroName), { yPercent: 230 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.045, force3D: true, clearProps: 'transform' }, 6.45);
    }
    // unlock the page (and let ScrollTrigger measure) before the name starts, so no refresh lands mid-roll
    tl.add(finish, 6.26);
    tl.to(nav, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', clearProps: 'opacity,transform' }, 6.5);
    tl.to(heroCtas, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', clearProps: 'opacity,transform' }, 6.7);
    let started = false;
    const start0 = () => {
      if (started) return;
      started = true;
      tl.play();
    };
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(start0);
      window.setTimeout(start0, 1500);
    } else start0();

    // Skip: any key, click or wheel speeds the rest of the intro up.
    const skip = () => {
      tl.timeScale(4);
      anims.forEach((a) => (a.playbackRate = 4));
    };
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('wheel', skip, { once: true, passive: true });
    window.addEventListener('touchmove', skip, { once: true, passive: true });
    const fallback = window.setTimeout(() => {
      tl.progress(1);
      anims.forEach((a) => a.finish());
      finish();
      done();
    }, 12000);

    return () => {
      window.clearTimeout(fallback);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
      tl.kill();
      anims.forEach((a) => a.cancel());
    };
  }, []);

  return (
    <div ref={root} className="loaderRoot" aria-hidden="true">
      <div className="loader">
        <div className="lname">
          {HALVES.map((w, h) => (
            <span className="lhalf" key={w}>
              {[...w].map((c, i) => (
                <span className="lc" key={i}>
                  <span style={{ animationDelay: `${0.25 + (h * 7 + i) * 0.05}s` }}>{c}</span>
                </span>
              ))}
            </span>
          ))}
        </div>
        <div className="lrule" />
        <svg className="ldraw" viewBox={LINE_VIEWBOX} preserveAspectRatio="xMidYMid meet">
          {LINE_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
      </div>
      <div className="pcard">
        <img src={profile.portrait} srcSet="/media/profile/portrait-600.webp 600w, /media/profile/portrait.webp 1000w" sizes="(max-width: 760px) 92vw, 31vw" alt="" width={1000} height={1000} decoding="async" />
      </div>
    </div>
  );
}
