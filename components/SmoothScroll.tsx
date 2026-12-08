'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setLenis, prefersReducedMotion } from '@/lib/scroll';

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll() {
  useEffect(() => {
    let lenis: Lenis | null = null;
    // html.isScrolling while the page moves (cleared 160ms after the last scrolled frame): the
    // refracting glass swaps its SVG lens for a plain blur and the WebGL carousel draws at 30fps,
    // because both re-run on every scrolled frame (see globals.css and FlexCarousel)
    const html = document.documentElement;
    let still = 0;
    const onScrolled = () => {
      if (!still) html.classList.add('isScrolling');
      window.clearTimeout(still);
      still = window.setTimeout(() => {
        still = 0;
        html.classList.remove('isScrolling');
      }, 160);
    };
    window.addEventListener('scroll', onScrolled, { passive: true });
    let tick: ((time: number) => void) | null = null;
    if (!prefersReducedMotion()) {
      // lerp 0.1: smooth but responsive; touch keeps native scrolling (syncTouch off)
      lenis = new Lenis({ autoRaf: false, lerp: 0.1, smoothWheel: true, syncTouch: false });
      tick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      lenis.on('scroll', ScrollTrigger.update);
      if (document.documentElement.classList.contains('loading')) lenis.stop();
      setLenis(lenis);
    }

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const id = a.getAttribute('href') || '';
      const el = id === '#' || id === '#top' ? document.body : document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el as HTMLElement, { offset: 0, duration: 1.4 });
      else (el as HTMLElement).scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      if (id.length > 1 && id !== '#top') history.replaceState(null, '', id);
    };
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScrolled);
      window.clearTimeout(still);
      html.classList.remove('isScrolling');
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);
  return null;
}
