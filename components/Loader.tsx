'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LINE_PATHS, LINE_VIEWBOX } from '@/lib/lineArt';
import { LOADER_DONE, getLenis } from '@/lib/scroll';
import { profile } from '@/lib/content';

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
    const heroLines = [...document.querySelectorAll<HTMLElement>('.heroLn > span')];
    const heroSub = document.querySelector('.heroSub');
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

    const lens = paths.map((p) => p.getTotalLength());
    paths.forEach((p, i) => {
      p.style.strokeDasharray = `${lens[i]}`;
      p.style.strokeDashoffset = `${lens[i]}`;
    });

    gsap.set(rule, { width: 0, xPercent: -50 });
    gsap.set(pcard, { ...start, opacity: 0, clipPath: 'inset(50% 0% 50% 0% round 24px)', borderRadius: 24 });
    gsap.set(pimg, { scale: 1.12 });
    gsap.set(heroLines, { yPercent: 110 });
    gsap.set([heroSub, heroCtas], { opacity: 0, y: 26, filter: 'blur(6px)' });
    gsap.set(nav, { opacity: 0, y: -16, filter: 'blur(6px)' });

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      html.classList.remove('loading');
      gsap.set([...heroLines, heroSub, heroCtas, nav], { clearProps: 'all' });
      if (heroImg) heroImg.style.opacity = '1';
      getLenis()?.start();
      window.dispatchEvent(new Event(LOADER_DONE));
      ScrollTrigger.refresh();
    };

    const tl = gsap.timeline({ onComplete: finish });
    // The letters rise with a CSS animation from first paint (no JS wait); see .lc in globals.css.
    tl.to(rule, { width: narrow ? Math.min(260, vw * 0.6) : Math.min(560, vw * 0.39), duration: 1.2, ease: 'power2.inOut' }, 0.4);
    tl.to(rule, { opacity: 0, duration: 0.6, ease: 'power2.inOut' }, 1.6);
    tl.to(halves[0], narrow ? { y: -split, duration: 0.9, ease: 'power2.inOut' } : { x: -split, duration: 0.9, ease: 'power2.inOut' }, 1.6);
    tl.to(halves[1], narrow ? { y: split, duration: 0.9, ease: 'power2.inOut' } : { x: split, duration: 0.9, ease: 'power2.inOut' }, 1.6);
    const N = paths.length;
    paths.forEach((p, i) => tl.to(p, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out' }, 2.0 + (i / N) * 1.9));
    tl.to(draw, { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, 4.1);
    tl.to(pcard, { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 0.7, ease: 'power2.inOut' }, 4.3);
    tl.to(lname, { opacity: 0, filter: 'blur(12px)', duration: 0.7, ease: 'power2.inOut' }, 4.6);
    tl.to(loader, { opacity: 0, duration: 1.0, ease: 'power2.inOut' }, 4.8);
    tl.add(() => {
      const r = heroImg?.getBoundingClientRect();
      const tgt = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : start;
      tl.to(pcard, { ...tgt, borderRadius: 28, duration: 1.4, ease: 'power2.inOut' }, 4.8);
      tl.to(pimg, { scale: 1.06, duration: 1.4, ease: 'power2.inOut' }, 4.8);
    }, 4.8);
    tl.to(heroLines[0] ?? {}, { yPercent: 0, duration: 1.1, ease: 'expo.out' }, 5.5);
    tl.to(heroLines[1] ?? {}, { yPercent: 0, duration: 1.1, ease: 'expo.out' }, 5.62);
    tl.to(nav, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out' }, 5.8);
    tl.to(heroSub, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out' }, 5.9);
    tl.to(heroCtas, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out' }, 6.1);
    tl.add(() => {
      if (heroImg) heroImg.style.opacity = '1';
    }, 6.2);
    tl.set(pcard, { display: 'none' }, 6.25);

    // Skip: any key, click or wheel speeds the rest of the intro up.
    const skip = () => tl.timeScale(4);
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('wheel', skip, { once: true, passive: true });
    window.addEventListener('touchmove', skip, { once: true, passive: true });
    const fallback = window.setTimeout(() => {
      tl.progress(1);
      finish();
    }, 12000);

    return () => {
      window.clearTimeout(fallback);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
      tl.kill();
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
