---
name: cinematic-motion
description: Use for any animation, scroll, cursor, reveal, transition or micro-interaction work on this portfolio. Defines the single motion system (Lenis + GSAP ticker), motion tokens, reduced-motion rules and the reusable hooks every section must compose.
---
# Cinematic motion system

Read `docs/cinematic/PLAN.md` §1 and §4 first. RESEARCH.md §4 is the glossary.

## Non-negotiables
1. **One loop.** Lenis runs with `autoRaf:false`; `gsap.ticker.add(t => lenis.raf(t*1000))`; `gsap.ticker.lagSmoothing(0)`; `lenis.on('scroll', ScrollTrigger.update)`. R3F uses `frameloop="demand"` and is invalidated from the same ticker. Never add another `requestAnimationFrame` loop; subscribe to the ticker.
2. **Tokens only.** Easing, durations and staggers come from `src/lib/motion.ts`. No magic numbers in components.
3. **Reduced motion.** Register motion inside `gsap.matchMedia()` under `(prefers-reduced-motion: no-preference)`. Reduced: Lenis disabled (native scroll), loader skipped, corridor -> index list, no magnetic/parallax/velocity, reveals become 0.2s opacity fades. Listen for changes mid-session.
4. **Cleanup.** Use `useGSAP` with scope; kill ScrollTriggers and SplitText instances on unmount and on route change (call `ScrollTrigger.refresh()` after route transitions and after fonts load).
5. **Transform/opacity/filter/clip-path only.** Never animate layout properties. `will-change` only during the animation.
6. **Touch.** Magnetic, cursor, hover-only effects are disabled when `(pointer: coarse)`; give tap equivalents.
7. **Content first.** Everything renders as real, readable HTML before JS. Animations enhance; they never hide content permanently (initial hidden states are set by JS, not CSS, or guarded by a `.js-motion` class with a timeout fallback).

## Hooks/components to build once and reuse
- `MotionProvider` (Lenis + GSAP registration + matchMedia), `useLenis()`
- `useSplitReveal(ref, {by:'chars'|'words'|'lines', mask:true})`
- `useBlurIn(ref)` (blur 12px -> 0, y 12 -> 0, opacity)
- `useScramble(ref)` (decode text on enter/hover)
- `useMagnetic(ref, {strength, radius})` via `gsap.quickTo`
- `MagneticLetters` (per-char distance-based lean)
- `Cursor` (dot + ring + `data-cursor` labels, blend difference)
- `EdgeBlur` (fixed top/bottom progressive blur, 6 masked backdrop-filter layers)
- `Grain` (stepped 8fps noise overlay)
- `PageTransition` (View Transitions API with a GSAP fallback)

## Verify every motion change
- Run Playwright at 1440x900 and 390x844, plus a run with `reducedMotion: 'reduce'`. Capture screenshots mid-animation and at rest; check nothing is invisible at rest.
- Chrome performance trace on scroll through the whole page: no long tasks > 50ms caused by animation, steady 60fps on desktop.
