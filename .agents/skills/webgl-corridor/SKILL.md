---
name: webgl-corridor
description: Use when building or changing anything Three.js / React Three Fiber on this portfolio: the infinite Work corridor, video textures, the KN splinter logo, device tiers and WebGL performance.
---
# WebGL corridor and 3D rules

Spec: `docs/cinematic/PLAN.md` §3 (Work) and §5. Implementation details and GLSL: `docs/cinematic/RESEARCH.md` §2 and §7.

## Rules
- Lazy-load all 3D with `next/dynamic({ ssr:false })` only when the Work section is within one viewport. Three/R3F must not be in the initial bundle.
- `<Canvas frameloop="demand" dpr={[1, 1.75]} gl={{ antialias:false, powerPreference:'high-performance' }}>`; call `invalidate()` from the GSAP ticker only while scroll/velocity/pointer/tweens are active. Stop entirely when off-screen (IntersectionObserver) or `document.hidden`.
- No lights, no shadows, no post-processing in v1. `MeshBasicMaterial` or small `ShaderMaterial`s. Fog colour == background colour == `--ink`.
- One shared `PlaneGeometry` for frames; pool of 12 recycled planes; texture per project loaded with `useTexture`/`createImageBitmap`, WebP <= 1600px. Precompile with `gl.compileAsync(scene, camera)` behind the loader or on idle.
- Video textures (`oxyn-loop.mp4` etc.): muted, playsinline, loop; play only for frames within 2 slots of the camera, pause otherwise; fall back to poster.
- Device tiers: Tier A (desktop/capable) corridor; Tier B (coarse pointer, `hardwareConcurrency<=4`, `deviceMemory<=4`, or drei `PerformanceMonitor` decline) DOM curved reel; reduced motion -> index list. Tier is decided once and can only step down.
- The pinned section must release scroll at first/last frame. Never trap the page.
- Accessibility: a visually hidden `<ol>` of project links mirrors frames; arrow keys step, Enter opens; focus outline drawn on the DOM label of the active frame.
- Picking: raycast on pointermove throttled to the ticker; cursor label "OPEN".
- Dispose geometries/materials/textures on unmount; handle `webglcontextlost` by falling back to Tier B.

## Budgets
Draw calls < 60 in the corridor, < 100 page-wide. GPU memory for textures < 120MB. 60fps on a mid-range laptop; measure with `r3f-perf` in dev only.
