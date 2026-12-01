'use client';

import { gsap } from 'gsap';

/*
 * Rolling text: every letter sits in its own mask with a copy stacked above it (CSS ::before).
 * The letter column starts below the mask and rolls up through the copy into place, letter by
 * letter. On hover the letters roll once more. Pseudo-element copies keep the h1 text clean.
 */
const START = 230; // yPercent: below the mask, past the stacked copy
const COPY = 115; // yPercent offset of the copy (matches .rcIn::before top: -115%)

export const rollChars = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('.rcIn')];

export function hideRoll(root: ParentNode) {
  gsap.set(rollChars(root), { yPercent: START });
}

export function rollIn(root: ParentNode, delay = 0) {
  const chars = rollChars(root);
  return gsap.fromTo(
    chars,
    { yPercent: START },
    { yPercent: 0, duration: 1.35, ease: 'expo.out', stagger: { each: 0.045 }, delay, clearProps: 'transform' }
  );
}

export function rollAgain(root: ParentNode) {
  const chars = rollChars(root);
  if (gsap.isTweening(chars)) return;
  gsap.fromTo(chars, { yPercent: COPY }, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.025, clearProps: 'transform' });
}
