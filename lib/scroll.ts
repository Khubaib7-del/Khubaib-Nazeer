'use client';

import type Lenis from 'lenis';

// One Lenis instance for the page, shared by components without prop drilling.
let instance: Lenis | null = null;
const listeners = new Set<(l: Lenis) => void>();

export const setLenis = (l: Lenis | null) => {
  instance = l;
  if (l) listeners.forEach((fn) => fn(l));
};

export const getLenis = () => instance;

export const onLenis = (fn: (l: Lenis) => void) => {
  if (instance) fn(instance);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const LOADER_DONE = 'kn:loader-done';

export const whenLoaderDone = (fn: () => void) => {
  if (typeof document === 'undefined') return () => {};
  if (!document.documentElement.classList.contains('loading')) {
    fn();
    return () => {};
  }
  const h = () => fn();
  window.addEventListener(LOADER_DONE, h, { once: true });
  return () => window.removeEventListener(LOADER_DONE, h);
};
