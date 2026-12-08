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

/*
 * INTRO_DONE fires once the whole intro (loader + hero name roll) has finished. Heavy one-off work
 * (glass maps, the noise texture, the WebGL carousel, poster decodes) waits for it and then for idle
 * time, so nothing on the main thread can make the intro hitch.
 */
export const INTRO_DONE = 'kn:intro-done';

declare global {
  interface Window {
    __knIntroDone?: boolean;
  }
}

export const markIntroDone = () => {
  if (typeof window === 'undefined' || window.__knIntroDone) return;
  window.__knIntroDone = true;
  window.dispatchEvent(new Event(INTRO_DONE));
};

// 'loading' while the loader runs, then 'introRolling' while the hero name rolls in
const introRunning = () => {
  if (typeof window === 'undefined' || window.__knIntroDone) return false;
  const c = document.documentElement.classList;
  return c.contains('loading') || c.contains('introRolling');
};

/** fn once the intro is over (immediately when there is none), then in idle time */
export const afterIntro = (fn: () => void, idleTimeout = 1500) => {
  if (typeof window === 'undefined') return () => {};
  let cancelled = false;
  let idleId = 0;
  let t = 0;
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  const run = () => {
    if (cancelled) return;
    if (w.requestIdleCallback) idleId = w.requestIdleCallback(() => !cancelled && fn(), { timeout: idleTimeout });
    else t = window.setTimeout(() => !cancelled && fn(), 60);
  };
  const h = () => run();
  if (introRunning()) window.addEventListener(INTRO_DONE, h, { once: true });
  else run();
  return () => {
    cancelled = true;
    window.removeEventListener(INTRO_DONE, h);
    if (idleId && w.cancelIdleCallback) w.cancelIdleCallback(idleId);
    window.clearTimeout(t);
  };
};
