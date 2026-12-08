'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion, whenLoaderDone } from '@/lib/scroll';

gsap.registerPlugin(ScrollTrigger);

// Scroll-scrubbed motion: heading reveals, media that grows as its section arrives
// (Mistral-style), hero parallax on the way out, and the active nav link.
export default function ScrollEffects() {
  useEffect(() => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.navLinks a')];
    const navTriggers = links.map((a) => {
      const id = a.getAttribute('href') || '';
      const sec = document.querySelector(id);
      return ScrollTrigger.create({
        trigger: sec,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          a.classList.toggle('on', self.isActive);
          if (self.isActive) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        }
      });
    });

    if (prefersReducedMotion()) return () => navTriggers.forEach((t) => t.kill());

    let ctx: gsap.Context | null = null;
    const off = whenLoaderDone(() => {
      ctx = gsap.context(() => {
        // Headings: each word rises out of its mask with a slight tilt that settles, staggered.
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
          gsap.fromTo(
            el.querySelectorAll('.wm > .w'),
            { yPercent: 118, rotate: 4, transformOrigin: '0% 100%' },
            {
              yPercent: 0,
              rotate: 0,
              duration: 1.25,
              stagger: 0.09,
              ease: 'expo.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: el, start: 'top 88%', once: true }
            }
          );
        });
        gsap.utils.toArray<HTMLElement>('[data-fade]').forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 26,
            duration: 1,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true }
          });
        });
        gsap.utils.toArray<HTMLElement>('[data-grow]').forEach((el) => {
          gsap.fromTo(
            el,
            { scale: 0.86, y: 40 },
            { scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 30%', scrub: 0.5 } }
          );
        });
        const hero = document.querySelector('.hero');
        if (hero) {
          const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.4 } });
          // transform only: a scrubbed border-radius re-rasterised the portrait on every scrolled frame
          tl.to('.heroPortraitInner', { scale: 0.82, yPercent: -8, ease: 'none' }, 0);
          tl.to('.heroPortraitInner img', { scale: 1.16, ease: 'none' }, 0);
          tl.to('.heroText', { y: -90, opacity: 0.15, ease: 'none' }, 0); // no scrubbed blur: it re-rasterised the hero text every scrolled frame
        }
      });
      ScrollTrigger.refresh();
    });

    return () => {
      off();
      ctx?.revert();
      navTriggers.forEach((t) => t.kill());
    };
  }, []);
  return null;
}
