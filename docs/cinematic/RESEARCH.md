# Cinematic Portfolio Upgrade: Design Research

For: Khubaib Nazeer (CS student moving into UI/UX design roles). Current site: khubaib-nazeer-protfolio.vercel.app (Three.js; preloader, hero "BUILT FROM CURIOSITY", Skills tiles, 9 Projects plus "More on GitHub", Certificates carousel, Contact form, footer).
Compiled 2026-12-01. Every URL below was opened or returned in search results during this research. Where a detail comes only from a write-up and not from the live site, that is marked.

---

## 0. TL;DR: what to build

1. **Spine:** Lenis smooth scroll driven by the GSAP ticker, plus ScrollTrigger and SplitText (GSAP is now 100% free). Use one shared scroll snapshot for DOM and WebGL so they never drift by a frame (the haoqi.design "ScrollBus" approach).
2. **Projects section:** an **infinite corridor**, with the camera dollying down a hallway and project frames hung on alternating walls. Fog fades into a single background colour. Wheel, drag and arrow keys all move you, it snaps to the nearest frame, and a click flies the camera to a project and opens it. DVR Labs' *Project Tunnel* is almost exactly this brief. Also ship a flat "index" mode for mobile, low-end devices and reduced motion, as Jesper Landberg and Virtually Ever After do.
3. **Signature details:** an SVG stroke-draw logo preloader (madebyfede pattern, §7), a fixed progressive blur at the top and bottom viewport edges (stacked `backdrop-filter` layers), split-text and blur-in reveals, magnetic buttons and letters, a custom cursor, light grain, and view-transition or WebGL page transitions.
4. **Contact:** a Resend call inside a Vercel serverless route, with the API key kept server-side. Add honeypot, time-trap and Zod validation, plus Upstash rate limiting. You must verify a domain to deliver to anyone other than yourself.
5. **Hidden admin:** a secret glyph opens `/admin`. It is password-protected with a server-side check, an httpOnly signed cookie and middleware. Content lives in a single JSON in Vercel Blob (private store), or in Upstash Redis.

---

## 1. Reference sites (with techniques worth stealing)

| # | Site | Recognition | Steal this |
|---|---|---|---|
| 1 | **Jesper Landberg**: https://jesperlandberg.com (write-up: https://dokle.design/awards/jesper-landberg-curved-panels-webgl-portfolio) | Awwwards SOTD 29 Sep 2026 (7.73, Dev 8.17) | One Three.js room with **curved panels** of client work over a grid floor, scrolled sideways in an infinite loop. The centre panel faces the camera and the flanking panels turn away, so focus needs no hover state. Clicking opens a **white sheet** over the still-running scene. A separate **"FULL" type-only index** gives fast lookup. Stack: Three.js, GSAP, Nuxt. |
| 2 | **HAOQI.DESIGN**: https://haoqi.design (case study: https://tympanus.net/codrops/2026/08/15/inside-haoqi-design-letting-dom-and-webgl-share-a-retro-futurist-stage/) | Awwwards SOTD and Dev Award Aug 2026, FWA, CSSDA | **ScrollBus:** Lenis with `autoRaf:false`, advanced inside R3F's `addEffect`, so DOM and WebGL read the same scroll value in the same frame. **PointerBus:** one normalized pointer source for every effect. DOM placeholders are mirrored into WebGL through a `uRect` uniform. Hover reveals a second image in a **dot-matrix** pattern. Images enter as a **negative-to-positive** develop. **Velocity curl** uses fast attack and slow release. Instrument-panel corners show a live clock and cursor X/Y. Stack: Next, Lenis, Motion, R3F, drei. |
| 3 | **ITOM (Tomasz Szmajda)**: https://itomdev.com (case study: https://tympanus.net/codrops/2026/06/11/sketching-the-impossible-a-3d-portfolio-built-without-a-single-3d-model, source: https://github.com/ITomPoland/portfolio-itom) | FWA FOTD, GSAP SOTD, Awwwards HM | An **infinite corridor** of chunked 80-unit segments, with only three mounted at once. The camera **auto-glances** toward doors as you pass. Hover runs a **paint-reveal** shader. Shaders are pre-compiled with `gl.compileAsync` during the preloader. Devices are tiered by capability, with drei `PerformanceMonitor`. Hints double as an achievement system. |
| 4 | **Virtually Ever After Studio**: https://virtuallyeverafter.xyz (https://www.awwwards.com/sites/virtually-ever-after-studio) | Awwwards HM Oct 2026 | Work hangs in a wireframe building, one **long hall per category**. Scroll walks the camera, and **wheel momentum cannot skip a room**. Hovering a screen brightens it and types its name. The opening 360° tour doubles as a **performance benchmark**. A flat editorial mode (`?g3q=flat`) carries the same content. |
| 5 | **DVR Labs, Project Tunnel**: https://dvrdesign.com/labs/project-tunnel | Lab demo (code tab) | The closest match to the corridor brief: 12 projects on alternate walls inside hairline ribs and floor lines that fall into fog. Thumbnails come from **one canvas atlas**. Position eases to a goal and **snaps to the nearest frame**. The camera weaves toward the active side and the pointer turns your head slightly. **At either end, scroll is handed back to the page**, so the visitor is never trapped. Idle drift, arrow keys, and click-to-fly are included. |
| 6 | **Bruno Simon**: https://bruno-simon.com (https://rickcreates.com/r/2026-01-21-brunos-portfolio) | FWA of the Year 2025, Awwwards SOTM Jan 2026 | Navigation as a game, driving to 13 areas. Take the lesson on sound and playful discovery, not the scope. |
| 7 | **Glenn Catteeuw** (dev Rogier de Boevé): https://glenncatteeuw.com (https://www.awwwards.com/sites/glenn-catteeuw-portfolio-1) | Awwwards SOTD 1 Jan 2026 | Intro loader, homepage and **case-study transitions**, a "doomscroll" About section, a mini-game and a playful 404. Earlier version: a blend-mode cursor. |
| 8 | **Cathy Dolle**: https://www.cathydolle.com (https://www.awwwards.com/sites/cathy-dolle-portfolio-1) | Awwwards SOTD 27 Feb 2026 | Strict two-colour (#000/#FFF) minimalism. A numbered **list slider** of projects, an "Open Project" transition, a loader and a playground. Stack: GSAP, Three.js, Next. A good model for a designer whose restraint reads as skill. |
| 9 | **Guillaume Colombel, Portfolio 2026**: https://guillaumecolombel.fr (https://www.awwwards.com/sites/g-colombel-portfolio-2026) | Awwwards SOTD and Dev Award 28 Oct 2026 | Volumetric light on typography (re-made on Prompts Factory as "AFTER HOURS — Volumetric light"). |
| 10 | **Dennis Snellenberg**: https://dennissnellenberg.com | 9 Orpetron SOTDs, a classic | The reference for **magnetic buttons**, the rounded "Get in touch" CTA, curved-edge page transitions, a live local-time footer and image-follow project list hover. |
| 11 | **Léo Parpeix 2026** (https://rickcreates.com/r/2026-09-28-leo-parpeix-portfolio) | Awwwards SOTD and Dev, FWA | Built so a visitor knows "what I can do in 10 seconds". The first view is one memorable 3D object, a mascot that stands for his process. |
| 12 | **Lusion v3**: https://lusion.co (https://rickcreates.com/r/2023-10-02-lusion-v3) | Awwwards SOTY 2023 | A long **tunnel flight** section and physics-y hero blocks. The bar for craft. |
| 13 | **Made by Fede**: https://madebyfede.com | Seen in Khubaib's video | SVG line-draw logo loader, a WebGL **lens-warped project reel**, and a 3D tessellated logo in the header. Full teardown in §7. |
| 14 | **Codrops Depth Gallery** (Houmahani Kane): https://tympanus.net/codrops/2026/03/09/building-a-scroll-reactive-3d-gallery-with-three-js-velocity-and-mood-based-backgrounds/, demo https://tympanus.net/Tutorials/DepthGallery/, code https://github.com/houmahani/codrops-depth-gallery/ | Codrops tutorial | Planes stacked in Z. **Each image carries a palette** that the background shader blends between as you travel. Scroll **velocity** becomes a reusable "breath" signal (tilt and scale pulse), and grain is added in the shader. |
| 15 | **Codrops Curve Gallery** (Gaspard Hedde): https://tympanus.net/codrops/2026/07/07/building-a-scroll-driven-3d-gallery-using-a-blender-camera-path-with-three-js-and-gsap, demo https://tympanus.net/Tutorials/CurveGallery/, code https://github.com/gaspoorf/curve-gallery | Codrops tutorial | Draw a camera path in **Blender**, export it to JSON, and rebuild it as a closed `CatmullRomCurve3`. GSAP `Observer` handles input and `quickTo` smooths the camera's `t` along the curve. Planes scale into focus near the camera. |

Galleries for finding more: Awwwards portfolio winners (https://www.awwwards.com/websites/winner_category_portfolio), Godly (https://godly.website/websites/portfolio, now branded "Recent"), Codrops Creative Hub (https://tympanus.net/codrops/hub/), Bencho Finds (https://bencho.dev/finds), and The Prompts Factory (§7).

---

## 2. The infinite corridor / infinite room gallery

### Real examples
- DVR Labs Project Tunnel: https://dvrdesign.com/labs/project-tunnel (closest to the brief)
- ITOM corridor: https://itomdev.com, source https://github.com/ITomPoland/portfolio-itom
- Virtually Ever After halls: https://virtuallyeverafter.xyz/works?force3d
- CodePen "Infinite Gallery Hall" (nassimberrada), plain Three.js with a modular wrap: https://codepen.io/nassimberrada/pen/EayPjpM
- Awwwards element "3D works tunnel": https://www.awwwards.com/inspiration/3d-works-tunnel-hello-world-dsgn
- Polyflow agency corridor (Three, GSAP, Lenis, under 2 MB, 60 fps on a mid-range iPhone): https://www.polyflow.agency/work/polyflow-agency
- A CSS-3D-only version (seven recycled segments, no WebGL), useful for a mobile fallback: https://www.brilliancetech.ai/websites/studio/wireframe-tunnel/live
- Related Codrops builds: 3D Image Tube in R3F (https://tympanus.net/codrops/2026/02/17/reactive-depth-building-a-scroll-driven-3d-image-tube-with-react-three-fiber/), Infinite Canvas (https://tympanus.net/codrops/2026/01/07/infinite-canvas-building-a-seamless-pan-anywhere-image-space), and the classic Infinite Tubes (https://tympanus.net/codrops/tag/infinite/)

### Implementation blueprint (Three.js or R3F)

**Scene**
- `scene.background = scene.fog.color = BG`, a single colour (for example `#0d0d0d` or a warm off-white `#f2f0eb`). Use `THREE.Fog(BG, near≈6, far≈40)` so frames emerge out of the colour. Use no lights: `MeshBasicMaterial` or a custom `ShaderMaterial` is enough. ITOM's biggest performance win was deleting lights and shadows.
- Corridor dressing: hairline "ribs" (`LineSegments` rectangles every N units) and floor lines that fade into fog (DVR style). Real walls are unnecessary.

**Camera path**
- Simplest: a straight dolly on −Z. `camera.position.z = -scrollCurrent * k`. Add a subtle **weave** of x toward the side of the active frame (DVR) and an **auto-glance** with yaw easing toward each frame as it approaches, using a start/peak/end distance and easeOutQuad (ITOM).
- Fancier: a closed `CatmullRomCurve3`, either authored in Blender or procedural. Use `curve.getPointAt(t)` for position and `getTangentAt(t)` for look direction (Codrops Curve Gallery).
- Mouse parallax: `camera.rotation.y = -mouse.x * 0.05` and `rotation.x = mouse.y * 0.05`. On phones, optionally use the gyroscope.

**Input and smoothing**
- Unify wheel, touch and pointer with **GSAP Observer**, or Lenis on a virtual scroll. Keep `target += delta * sensitivity` and lerp `current` toward `target` each frame (0.06 to 0.1), or use `gsap.quickTo`.
- **Snap:** after about 150–200 ms of idle, set `target = round(target / spacing) * spacing`.
- **Don't trap the page:** if the corridor is one section of a scrolling page, release scroll back to the page at the first and last frame (DVR), or pin it with ScrollTrigger (`pin:true, scrub:true, end:"+=N*100%"`) and map progress to camera z.
- Optionally ignore wheel momentum so one flick cannot skip past several projects (Virtually Ever After): clamp |delta| per frame or step one frame per gesture.

**Infinite loop / recycling**
- Use a fixed pool of P panel meshes (say 12–16) with spacing S. Each frame, `z_i = base_i + round((camZ - base_i) / (P*S)) * (P*S)` (the CodePen trick on x), or check "if behind camera by more than S, move forward by P*S". Choose the texture with `projectIndex = mod(slot, projects.length)`.
- For the dressing, use three mounted segments (current, ahead, behind) and swap them as the camera crosses a boundary. Hide anything behind the camera or beyond the fog (ITOM's `SegmentVisibilityWrapper`).
- **Instancing:** with one shared `PlaneGeometry` and one material, use `InstancedMesh` plus a per-instance `aUvRect` attribute that indexes a **texture atlas** (`uv = uvRect.xy + uv * uvRect.zw`). That makes the whole wall one draw call (the haoqi sticker technique). Under about 20 panels, separate meshes sharing one geometry are also fine.
- Alternate sides: `x = (i % 2 ? +1 : -1) * W`, `rotation.y = ±(Math.PI/2 - 0.3)` so frames angle slightly toward the camera.

**Image crop and parallax inside frames (fragment shader)**
```glsl
uniform sampler2D uTex; uniform vec2 uPlane; uniform vec2 uImage; uniform float uParallax; // -1..1 from camera distance
varying vec2 vUv;
vec2 coverUv(vec2 uv, vec2 plane, vec2 img){
  vec2 r = vec2(min((plane.x/plane.y)/(img.x/img.y),1.), min((plane.y/plane.x)/(img.y/img.x),1.));
  return uv * r + (1. - r) * .5; }
void main(){
  vec2 uv = coverUv(vUv, uPlane, uImage);
  uv = (uv - .5) * .85 + .5;            // zoom 15% so there is room to slide
  uv.x += uParallax * .075;             // image slides inside the window as you pass
  gl_FragColor = texture2D(uTex, uv); }
```
`uParallax = clamp((panel.z - camera.z) / range, -1, 1)`. This gives the "cropped image window" look.

**Velocity-based distortion**
- `velocity = lerp(velocity, current - previous, 0.1)`, clamped, with a fast attack and slow release (haoqi uses tau 0.025 / 0.175). Feed `uVelocity` to the vertex shader: `pos.z += sin(uv.x * PI) * uVelocity * amp` bows the plane. Optionally add RGB-shift by sampling r, g and b at `uv ± dir * uVelocity * 0.002`, or a slight scale-down while moving (madebyfede shrinks cards by up to 7% at speed).

**Hover and focus**
- Raycast on pointermove, throttled to rAF. On hover, tween `uHover` 0→1 for a brightness lift, a grayscale-to-colour reveal (ITOM paint reveal), a dot-matrix second image (haoqi), or a small scale, and set `cursor:pointer`. Type the project title into a DOM label positioned from the projected 3D coordinates.
- Focus by keyboard: arrow keys step frames, Enter opens. Keep a visually hidden DOM list of `<a>` links that mirrors the frames, for screen readers and SEO.

**Click-to-open transition**
1. Lock input. GSAP-tween the camera to stand square in front of the frame, so the frame fills about 80% of the viewport.
2. Tween the frame to fill the screen (scale the plane, or animate a `uProgress` that expands the UV crop to full cover).
3. Swap to the DOM project page. Either use a **shared-element view transition**, with `view-transition-name` on the hero image, or cross-fade a DOM `<img>` placed exactly over the plane's screen rect, then route. Reverse on back.
4. Alternatives: a white sheet sliding over the live scene (Jesper), or an ink or pixel dissolve (Virtually Ever After, haoqi dot matrix).

**Preloading and performance**
- Load textures behind the preloader. Use `createImageBitmap` with `imageOrientation:'flipY'` (as madebyfede does), WebP at 1200–1600 px, `gl.compileAsync(scene, camera)` to avoid first-hover stutter, DPR capped at 1.5–2, `antialias:false` combined with an FXAA pass or none, and pause rendering when the tab is hidden or the section is offscreen (IntersectionObserver).
- KTX2 is optional. ITOM found it hurt crisp textures, while the Codrops "More Than a Portfolio" build used it successfully.

**Mobile fallback**
- Detect low-end devices (`hardwareConcurrency <= 4`, `deviceMemory <= 4`, touch with a small screen) and react to drei `PerformanceMonitor` / FPS drops.
- Tier A (capable phones): the same corridor with fewer panels, no post-processing, DPR 1.
- Tier B: a CSS 3D corridor (perspective plus translateZ recycling) or a horizontal snap carousel of real `<img>`s.
- `prefers-reduced-motion` gets a flat index list (Jesper "FULL", Virtually Ever After `?g3q=flat`). Always render real DOM content first. madebyfede renders `<img>` fallbacks and hides them only when WebGL reports ready.

---

## 3. Bencho (bencho.dev) patterns

Bencho is a React library of 191 interactive blocks made by Lorenzo Cabra. It uses React 19, TypeScript, framer-motion and lucide. Free blocks are MIT and come with full source on GitHub (https://github.com/cabralorenzo/bencho, 43 free blocks). "Pro" blocks show their code only with a paid plan. Install: copy the component and CSS, then `npm i framer-motion lucide-react`, then add the design tokens (https://bencho.dev/docs).

| Block | What it does | Licence | Borrow? |
|---|---|---|---|
| **Card stack**: https://bencho.dev/blocks/card-stack | A photo deck that **fans out as the pointer nears**. Hover lifts a card, click flips it to the centre, click away returns it. Props: count 3–6, spread, scatter. | Pro | **Yes, for Certificates.** The certificates carousel becomes a deck that fans on hover and flips a certificate to centre on click. |
| **Card swap**: https://bencho.dev/blocks/card-swap | A 3D stack where pressing or flinging the front card sends it to the back while the rest step forward. `auto` with a 2–8 s interval. | **Free (MIT)** | **Yes, as the mobile Certificates or testimonials fallback.** |
| **Progressive blur**: https://bencho.dev/blocks/progressive-blur | An image hover where a blur rises from the bottom, deeper toward the edge, with the caption inside it. Props: strength 0–100, height 30–100%, corner. | Pro | **Yes, on project cards** in the flat index (caption in a frosted band). For the *viewport-edge* blur, use the CSS stack in §4. |
| **Magnetic letters**: https://bencho.dev/blocks/magnetic-letters | The nearest letters lean in, tilt and darken toward the cursor, then spring back. Pull, reach, tilt. | Pro | **Yes, for the hero "BUILT FROM CURIOSITY"** or the contact headline. Easy to rebuild with SplitText chars and distance-based transforms. |
| **Text blur**: https://bencho.dev/blocks/text-blur | Paragraph reveals out of a soft blur, whole, by line, by word or by letter. | Pro | **Yes, for section intros and About copy.** Rebuild with GSAP SplitText: `from {filter:'blur(12px)', opacity:0, y:10}`, stagger 0.03. |
| Also relevant: Magnetic dots (hero bg), Image accordion (free), Image trail, Code reveal (ASCII hover), Edge light, Tilt card, Ink bloom (WebGL slider), Gravity tags (**skills section**), Falling text (404), Spec inspector (**perfect for a UI/UX designer**: drag a frame to reveal a card's blueprint), Folder (images fan out of a folder), Dot globe | Full list: https://bencho.dev/llms.txt | mixed | Gravity tags for Skills and Spec inspector for a "how I design" moment are the strongest UI/UX signals. |

---

## 4. Design vocabulary glossary

- **Progressive / edge blur (gradient blur):** a blur that gets stronger toward an edge. Build it from 5–8 stacked `backdrop-filter: blur(Npx)` layers, each confined by a `mask-image` gradient band (0.5, 1, 2, 4, 8, 16, 32 px). Fix it to the top and bottom of the viewport with `pointer-events:none`. References: https://kennethnym.com/blog/progressive-blur-in-css, https://detail.design/detail/progressive-blur-edge
- **Smooth scroll (Lenis):** interpolated, inertial page scrolling that keeps native scroll semantics. https://github.com/darkroomengineering/lenis
- **Scroll-triggered animation:** an animation that starts when an element crosses a viewport threshold (ScrollTrigger `start:"top 80%"`).
- **Scrubbing:** animation progress tied directly to scroll position (`scrub:true` or `scrub:1` for lag).
- **Pinning:** holding a section fixed while scroll drives its internal timeline (`pin:true`).
- **Parallax:** layers moving at different speeds to imply depth.
- **Split-text reveal:** text split into lines, words or chars (GSAP SplitText) and animated in with a stagger.
- **Mask reveal:** content sliding up from behind an `overflow:hidden` line wrapper, the classic "lines rise into place".
- **Clip-path transition:** animating `clip-path: inset() / circle() / polygon()` for wipes and iris openings.
- **Magnetic button:** an element that drifts toward the cursor within a radius and springs back (`quickTo` x/y).
- **Custom cursor:** a DOM dot or ring following the pointer with lag that grows or labels on hover ("View", "Drag"). Often uses `mix-blend-mode:difference`.
- **Marquee / ticker:** an endless horizontal text or logo loop, often velocity-reactive.
- **Noise / grain overlay:** a subtle animated film grain (SVG feTurbulence or tiled PNG, ~4–8% opacity) that removes digital flatness.
- **View Transitions API:** a browser-native animated morph between DOM states or pages. Same-document is Baseline (Chrome 111, Safari 18, Firefox 144). Cross-document (`@view-transition{navigation:auto}`) works in Chrome 126+ and Safari 18.2+, with Firefox partial. Next.js supports React `<ViewTransition>`. https://developer.chrome.com/docs/web-platform/view-transitions, https://nextjs.org/docs/app/guides/view-transitions
- **Page transition:** an animated route change (overlay wipe, curtain, shared element, WebGL dissolve).
- **Preloader counter:** a 0→100% count or progress bar during asset load, ending in a reveal.
- **Logo draw / stroke animation:** SVG paths drawn via `stroke-dashoffset` (see §7).
- **Sticky stacking cards:** cards that `position:sticky` on top of each other, scaling or darkening the ones beneath.
- **Horizontal scroll section:** vertical scroll translated into horizontal movement inside a pinned section.
- **WebGL image distortion:** images rendered as shader planes synced to DOM rects, then bent, rippled or RGB-shifted by velocity or hover.
- **Velocity-reactive motion:** using scroll speed (not position) to drive skew, bend, blur or scale.
- **Bento grid:** a modular grid of unequal tiles (good for Skills).
- **Glassmorphism / liquid glass:** a translucent, blurred, refractive surface. "Liquid glass" adds refraction and edge highlights (WebGL or SVG displacement).
- **Kinetic typography:** type that moves, stretches or reacts as a primary visual.
- **Text scramble / decode:** characters cycling through random glyphs before resolving (haoqi `ScrambleLines`).
- **Infinite canvas:** a pannable 2D or 3D space of tiled content without bounds.
- **Lerp / damping / inertia:** easing a value toward a target each frame. This is the root of "buttery" feel.
- **Snap:** settling to the nearest item after the user stops.
- **Hover reveal / image follow:** an image preview that follows the cursor over list items.
- **Shared-element (FLIP) transition:** First, Last, Invert, Play. An element morphs from its old position and size to its new one.
- **Dot-matrix / pixel transition:** a screen divided into cells whose shapes grow to reveal the next state.
- **Easter egg:** a hidden interaction (good for the admin trigger).

---

## 5. Recommended 2026 stack

**Pick: Next.js (App Router) on Vercel + React Three Fiber.** It is the easiest place to host the contact route, admin and middleware together. If the existing Vite code is substantial, Vite plus vanilla Three.js plus a Vercel `api/` folder is also fine.

| Concern | Choice | Notes |
|---|---|---|
| Animation | **GSAP 3.13+ (docs show v3.15)**, ScrollTrigger, SplitText, Observer, Flip | 100% free incl. all former Club plugins, commercial OK (https://gsap.com/blog/3-13). Use `@gsap/react` `useGSAP` for cleanup. |
| Smooth scroll | **Lenis** (`lenis`, `lenis/react`) | `autoRaf:false`; `lenis.on('scroll', ScrollTrigger.update)`; `gsap.ticker.add(t=>lenis.raf(t*1000))`; `gsap.ticker.lagSmoothing(0)` (official README https://github.com/darkroomengineering/lenis). Never run two rAF loops. With R3F, drive `lenis.raf` from `addEffect` (haoqi). |
| 3D | **R3F + drei** (`PerformanceMonitor`, `useTexture`, `View`, `ScrollControls`) or **vanilla Three.js** | R3F fits Next/React. Vanilla is leaner and closer to your current site. OGL is a lightweight alternative for pure image-plane work (Codrops OGL galleries). |
| UI micro-interactions | **Motion** (motion.dev, formerly Framer Motion) | Springs, layout animations, gestures (Bencho blocks use it). |
| Post FX | `postprocessing` / `@react-three/postprocessing` | Keep to one or two passes (noise, vignette, chromatic aberration). Disable on mobile. |
| Camera choreography | Theatre.js (optional) | Only if keyframing complex camera moves visually. Otherwise GSAP timelines are enough. |
| DOM↔WebGL sync | `@14islands/r3f-scroll-rig` (optional) | Tracks DOM elements and renders WebGL over them (https://tympanus.net/codrops/2023/10/10/progressively-enhanced-webgl-lens-refraction). |

**Performance budgets**
- JS under ~250 KB gzipped on the critical path, with Three/R3F lazy-loaded after first paint. Hero textures under 1.5 MB, total initial page weight about 2–3 MB (Polyflow held under 2 MB).
- 60 fps on a mid-range phone. Draw calls under ~100. DPR capped at 1.5 on mobile and 2 on desktop. Pause the render loop offscreen or when the tab is hidden.
- Lighthouse targets: **Performance ≥ 90 desktop / ≥ 75 mobile, Accessibility ≥ 95, Best Practices 100, SEO 100**. LCP under 2.5 s (keep a real DOM hero heading and image as the LCP, not the canvas), CLS under 0.05, INP under 200 ms.
- The preloader must not hold back LCP for long. Cap it at about 2–2.5 s and hard-timeout it, as madebyfede does at 6 s.

**`prefers-reduced-motion`**
- Use `gsap.matchMedia()` to register motion only under `(prefers-reduced-motion: no-preference)`. Disable Lenis smoothing and skip the preloader. Replace the corridor with the index list. Cancel running animations if the setting changes mid-session (madebyfede listens for `change`).

**Mobile strategy**
- Lenis touch smoothing off (native touch). Use the flat or CSS fallback tier (§2). Turn magnetic and cursor effects into tap states. Respect `100svh`. Test on a real low-end Android.

---

## 6. Contact form (Resend on Vercel) and hidden admin

### Contact route (Next.js `app/api/contact/route.ts`)
```ts
import { Resend } from 'resend'; import { z } from 'zod';
import { Ratelimit } from '@upstash/ratelimit'; import { Redis } from '@upstash/redis';
const resend = new Resend(process.env.RESEND_API_KEY);            // server only, never NEXT_PUBLIC_
const rl = new Ratelimit({ redis: Redis.fromEnv(), limiter: Ratelimit.slidingWindow(3, '10 m'), prefix: 'rl:contact' }); // module scope
const Body = z.object({ name: z.string().min(1).max(100), email: z.string().email().max(200),
  message: z.string().min(10).max(5000), company: z.string().max(0).optional(), t: z.number() }); // company = honeypot
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'anon';
  if (!(await rl.limit(ip)).success) return Response.json({ error: 'Too many requests' }, { status: 429 });
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return Response.json({ error: 'Invalid' }, { status: 400 });
  const { name, email, message, company, t } = parsed.data;
  if (company || Date.now() - t < 3000) return Response.json({ ok: true }); // silently drop bots
  const { error } = await resend.emails.send({
    from: 'Portfolio <hello@mail.yourdomain.com>',   // verified subdomain
    to: [process.env.CONTACT_TO!], replyTo: email,
    subject: `Portfolio message from ${name}`, text: message,
  }, { idempotencyKey: crypto.randomUUID() });
  if (error) return Response.json({ error: 'Send failed' }, { status: 502 });
  return Response.json({ ok: true });
}
```
- **Env vars** (Vercel → Settings → Environment Variables): `RESEND_API_KEY`, `CONTACT_TO`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. The Resend and Upstash marketplace integrations can inject them automatically (https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel).
- **`onboarding@resend.dev` vs a verified domain:** the test sender delivers **only to your own Resend account email**. Any other recipient returns a 403 `validation_error` (https://resend.com/docs/knowledge-base/403-error-resend-dev-domain). Because the form only emails you, the test sender technically works, but **verify a domain** (Resend recommends a subdomain such as `mail.yourdomain.com`, via SPF/DKIM DNS records, https://resend.com/docs/add-a-domain) for deliverability and if you ever send an auto-reply. A `*.vercel.app` domain cannot be verified, so buy a cheap domain.
- Put the visitor's address in **`replyTo`**, never in `from`. Resend's API limit is 10 req/s per team. Use idempotency keys for retries (https://resend.com/docs/send-with-nextjs).
- **Rate limiting:** `@upstash/ratelimit` sliding window, limiter created at module scope (https://upstash.com/docs/redis/sdks/ratelimit-ts/gettingstarted).
- **Spam layers:** a hidden honeypot field (off-screen, `tabindex=-1`, `autocomplete=off`), a time-trap (form render timestamp), Zod length limits, and optionally Cloudflare Turnstile.
- **UX:** inline validation, a disabled-while-sending button that morphs into success (cf. Bencho "Pay button"), and real error messages. Note that Server Actions are public endpoints too, so validate inside them as well.

### Hidden admin panel pattern
- **Trigger (obscurity only, never security):** a tiny glyph in the footer (for example a "·" after ©), a long-press on the logo, the Konami code, or typing "admin". Any of them just `router.push('/admin')`.
- **Real security, all server-side:**
  1. `/admin/login` posts the password to a route handler. Compare it against `ADMIN_PASSWORD_HASH` (bcrypt or argon2) with a constant-time check. Rate-limit by IP (e.g. 5 per 15 min) with the same Upstash limiter.
  2. On success, set an **httpOnly, Secure, SameSite=Strict** cookie holding a signed JWT (`jose`, secret `ADMIN_SESSION_SECRET`, expiry ~8 h).
  3. **`middleware.ts`** protects `/admin/:path*` and `/api/admin/:path*` by verifying the JWT and redirecting to login if it is invalid. Each admin API route re-verifies too (defence in depth).
  4. Add `noindex` to admin pages and keep `/admin` out of the sitemap.
  5. Never use a client-only check (a password in JS or localStorage). Anything shipped to the browser is public.
- **Where editable content lives (projects, certificates, skills, hero copy):**
  - **Vercel Blob, recommended for simplicity:** one `content.json` (plus uploaded images) in a **private** store. Admin writes go through your authenticated route with `put(..., { allowOverwrite: true })`. Public pages read through a server function, then cache or ISR it. Note: overwrites can take up to ~60 s to show through the CDN, and `get(..., { useCache:false })` reads fresh for private blobs (https://vercel.com/docs/vercel-blob).
  - **Upstash Redis:** store the content JSON under one key. It updates instantly and is already in the stack for rate limiting. Images would still go to Blob.
  - **Global Config (formerly Edge Config):** ~1 ms reads, but writes are limited (Hobby 250/month; store 1 MB) and the changelog calls it runtime config, not a CMS (https://vercel.com/changelog/edge-config-is-now-global-config, https://vercel.com/docs/global-config/migration-guide). Not recommended for content.
  - **Supabase (Postgres + Storage + Auth):** best if you want real auth, multiple tables or history, but it is overkill for one admin.
  - **GitHub-commit CMS** (for example Keystatic GitHub mode, TinaCMS, Decap): edits become commits that trigger redeploys. You get versioned, free content with zero runtime storage, but a deploy wait per edit.
  - **Recommendation:** Blob (private) for `content.json` and images, Upstash for rate limits, password plus JWT cookie plus middleware. Keep a "Download JSON backup" button in the admin.

---

## 7. madebyfede.com teardown and The Prompts Factory (added from Khubaib's video)

Source inspected 2026-12-01 by fetching https://madebyfede.com and its scripts: `/brand/intro.js`, `/brand/home.js`, `/brand/liquid-carousel.js`, `/brand/liquid-renderer.js`, `/brand/splinter/index.html` and `core.js`. The site is plain HTML with vanilla JS and Three.js (no framework), Quicksand font, background `#121212` (light theme `#ececec`). Fede (Federico Poi, https://github.com/federicopoi) also lists **The Prompts Factory as his own project** in his reel, so its "Factory" effects are the same ones on his site.

### 7.1 Loader: the logo draws itself in strokes, then fills
How it is actually built (verified in source):
- `index.html` includes an inline `<div id="brand-intro">` fixed fullscreen overlay containing one `<svg viewBox="0 0 3200 1200">` with:
  - `<g id="intro-lines" fill="none" stroke-width="6" stroke-linecap/linejoin="round">` holding ~26 outline `<path>`s of the "made by fede" lettering, each with **`pathLength="1"` and `stroke-dasharray:1; stroke-dashoffset:1`**. Normalising the length to 1 means no `getTotalLength()` calls are needed.
  - `<path id="intro-solid">`, the filled logo at `opacity:0`.
- An inline head script adds `html.brand-starting` before paint, which hides every other body child (`visibility:hidden`) and shows the overlay. It sets a **6 s safety timeout** that removes the class anyway, and it is skipped entirely under `prefers-reduced-motion`.
- `intro.js` uses the **Web Animations API** (no GSAP):
  1. Every path animates `strokeDashoffset 1 → 0` over **1600 ms**, staggered `delay = i/paths.length * 120 ms`, easing `cubic-bezier(.45,0,.55,1)`.
  2. Then a cross-fade of 350 ms: solid fill `opacity 0→1` while the line group goes `1→0`. This is the "draws, then fills" moment.
  3. `html.brand-revealing` is added and the overlay fades out over 250 ms (70 ms delay). The overlay is removed from the DOM and all animations are cancelled.
- To rebuild it for Khubaib's logo or name: convert the type to outlines in Figma, export the SVG, and give each subpath `pathLength="1"`. Use the same 3-step timeline in GSAP (`gsap.fromTo(paths,{strokeDashoffset:1},{strokeDashoffset:0,duration:1.6,stagger:{amount:.12},ease:"power2.inOut"})`, then fill, then reveal). DrawSVGPlugin (now free) is an alternative. Keep total time ≤ 2.3 s.

### 7.2 Project showcase: a curved, lens-bent ribbon carousel
**Correction to the brief:** this is *not* a vertex-bending cylinder shader. In the source, the cards are **flat planes** rendered into an offscreen render target, and a **fullscreen post-process fragment shader** warps that whole image. That is why the cards look bent around a lens or cylinder.
- **Loading:** `home.js` reads an inline `<script id="project-catalog" type="application/json">` (name, category, description, image URLs). It dynamic-imports `liquid-carousel.js`, which runs the renderer in a **Web Worker on an OffscreenCanvas** (`transferControlToOffscreen`) when supported, falling back to the main thread. Real `<img>` covers in `.liquid-fallback` are shown first and hidden only once WebGL posts `ready`. On `webglcontextlost` or any error it disposes and stays on the image strip.
- **Scene:** an `OrthographicCamera`. Each cover is a `PlaneGeometry` with a tiny ShaderMaterial that letterboxes the texture to a 1.509:1 card. Three copies of the project list (~33 meshes) are positioned with a modular wrap `x = ((i*step - current + total/2) mod total) - total/2` for an **infinite loop**. Card width is `min(26vw, 580px)` (74vw on mobile) with a 14 px gap (10 px on mobile). Textures load via `fetch → createImageBitmap({imageOrientation:'flipY'})`.
- **Lens pass:** the strip renders into a `WebGLRenderTarget` padded 44% on each side, then a fullscreen quad samples it with:
  - the UV rotated **65°** and divided by an **ellipse** (`vec2(.565,1)`, scaled for wide screens) to get `distance`;
  - `influence = 1 - smoothstep(.93,1,distance)` and `rim = smoothstep(.578,1,distance)`;
  - a **tangential offset** `tangent * (.55*sin(2θ) + .25*sin θ) * rim * .6 * min(|p|,.7825) * influence * entrance`, a swirl that bends cards more as they near the rim;
  - **chromatic dispersion** from 12 taps along the offset with Gaussian RGB weights (σ .38 around 0/.5/1), so the edges get a soft prism fringe.
  - `entrance` ramps 0→1 over ~0.9 s after load, so the curve "bends in". The cards also rise from below with an ease-out cubic and stagger by distance from centre.
- **Motion model** (class in the renderer): drag sets `target += dx` with release velocity, and velocity decays by `0.865^frames`. Wheel uses deltaX or deltaY. Movement **snaps** to the nearest card after 120 ms idle once velocity is under 0.3. **Autoplay drifts** at 0.48 px/frame after 1.8 s idle unless the carousel is hovered or focused. `current` lerps to `target` at 0.09. Cards **shrink up to 7% with speed**. Arrow keys step, Home resets, Enter opens the centred card. Reduced motion turns off inertia and autoplay.
- **Labels:** DOM `<article>`s (category, title, description) are positioned every frame from worker-posted layout data, centred above each card (`translate(-50%,-100%)`, 28 px above). They stay crisp, selectable and accessible.
- **Picking:** the click and hover hit-test **re-applies the same lens maths on the CPU** to map the pointer back to undistorted coordinates, then finds the card index. A click opens a lazy-loaded project viewer (`/project/<slug>`).
- **For Khubaib:** this is a strong, cheaper alternative or companion to the corridor. Use it for the Projects or Certificates row, and keep the corridor as the hero experience, or the other way round. The same structure (DOM labels, image fallback, worker canvas) is a model of progressive enhancement worth copying.

### 7.3 Logo hover: a 3D fractured logo
- The header logo is an `<iframe src="/brand/splinter/index.html">` (210×88 px) with a transparent background, kept in sync with the theme and "active" state through `postMessage` (`logo-splinter.js`). The iframe isolates its own Three.js loop and failure handling.
- `core.js` adapts the official three.js **`TessellateModifier`** example ("modifier_tessellation"):
  - Logo geometry is loaded from `logo-mesh.json` (positions and normals, an extruded version of the vector logo), then `TessellateModifier(8, 6).modify(geometry)` splits it into many small triangles.
  - Each face gets a random `displacement` (`10*(0.5-rand)`, the same for all three of its vertices) and a grey `customColor`.
  - Vertex shader: `newPosition = position + normal * amplitude * displacement`. Fragment: simple directional plus ambient lighting.
  - `amplitude = logoIntact ? 0 : 1 + sin(time*0.5)`. **`pointerenter` sets `logoIntact=false`**, so on hover the logo bursts into floating facets that breathe in and out. `pointerleave` re-assembles it.
  - `OrbitControls` (no zoom or pan, damping .14, azimuth ±0.42, polar ±0.24) let you **drag to rotate** it. Arrow keys orbit, and a static `logo.svg` is the fallback.
- On The Prompts Factory this effect is catalogued as **"SPLINTER — Fractured type"** (3D, Interactive, Typography).

### 7.4 The Prompts Factory (https://thepromptsfactory.com)
- A library of **137** animation and transition effects (counted from the site's catalog bundle on 2026-12-01). Each has a looping video preview, an interactive demo and a long copy-paste prompt for Codex or Claude Code. Some are "Free" and some "Pro". **Copying prompts needs sign-in** (Google via Supabase), and the plan sets a copy allowance, so the prompt text itself was not readable without an account.
- **There are no per-effect URLs.** The gallery is a single-page app with hash sections, **https://thepromptsfactory.com/#animations** and **https://thepromptsfactory.com/#transitions**, where you search by name. Public preview videos exist at `https://thepromptsfactory.com/assets/video-previews/<id>.mp4` (verified 200 for factory-loader, portfolio-coil, jesper-ribbon, pi-loader, pi-universe-loader, room-wheel, lucent-gallery). The `/animations/<id>/index.html` demo paths returned 404 when fetched directly, so they are probably only loaded inside the app.
- Several entries recreate award sites and credit them: "AFTER HOURS" → guillaumecolombel.fr, "STRATA" → extrafazant.nl, "BASQUE" → jjettas.com, "AFTERIMAGE" → vivmgmt.com, "THE OTHER SIDE" → grail-app.com, and "LENS" / "RIBBON" → Jesper Landberg.

**Most relevant entries for Khubaib.** Search these names under #animations or #transitions. The id is the video preview filename.

| Use | Name (exact) | id | Kind / tier | Why |
|---|---|---|---|---|
| **Preloader** | Factory — Logo loader | `factory-loader` | animation · Free · Logo, Loading, SVG | The exact madebyfede stroke-then-fill loader (§7.1). |
| Preloader | PRELUDE — Concentric loading | `pi-loader` | animation | Counter and ring style loader. |
| Preloader | KESTREL — Rising mark | `pi-universe-loader` | animation | Logo mark rising intro. |
| Preloader / logo | IDENT — Identity dissolve | `pi-logo-dissolve` | animation | Logo dissolve for intro or exit. |
| Logo / type | CINDR — Motion wordmark | `cindr-wordmark` | animation · Typography, SVG | Animated wordmark. |
| **Logo hover 3D** | SPLINTER — Fractured type | `splinter` | animation · 3D, Typography | madebyfede's 3D fractured logo (§7.3). |
| **Project gallery** | PORTFOLIO Curved project reel | `portfolio-coil` | animation · Free · Images, Cards, 3D, Scroll | Most likely the madebyfede curved reel (§7.2). |
| Project gallery | RIBBON — Curved portfolio | `jesper-ribbon` | animation · 3D, Scroll | Jesper Landberg-style curved panels. |
| Project gallery | FOLIO 3D project index | `folio-index` | animation · Pro | 3D project index. |
| Project gallery | HINGE Folding project wall | `hinge-wall` | animation · Free | Folding wall of project cards. |
| Project gallery | REFRACT Liquid glass carousel | `refract-carousel` | animation · Free | Refractive glass carousel. |
| Project gallery | ROOM — Curved collection | `room-wheel` | animation | Curved room of items, the nearest to a "room gallery". |
| Project gallery | STRATA — Perspective image stack | `extrafazant-strata` | animation · Free | Perspective depth stack, a corridor-like feel. |
| Project gallery / corridor | ELSEWHERE — Infinite canvas | `pi-universe` | animation | Infinite pan canvas. |
| Project gallery | LUCENT — Focus gallery | `lucent-gallery` | animation | Focus-on-scroll gallery. |
| Project gallery | FRAME — Expanding cinema | `pi-reel-zoom` | animation | Reel that expands to fullscreen. |
| Project gallery | LAGOON — Wave carousel · VISTA — Counterflow · OTHERWHERE — Horizontal story | `lagoon-wave`, `pi-showcase-rows`, `otherwhere-rail` | animation | Horizontal and wave rows. |
| Corridor-like transition | EMBER — Depth dive · DIVE — Mountain fly-through | `ember-dive`, `everswap-dive` | transition | Camera dives forward in depth. |
| **Page transitions** | PASSAGE — Next chapter | `pi-next-project` | transition | "Next project" footer transition. |
| Page transitions | EDITION — Unfolding project | `pi-project-expand` | transition | Card unfolds into a project page. |
| Page transitions | SLEEVE — Card expansion | `two26-sleeve` | transition · 3D | Shared-element card to page. |
| Page transitions | SORA — Image to poster | `sora-shrink` | transition | Image morphs to a page hero. |
| Page transitions | FORMA — Editorial shutter · OFFBEAT — Diagonal panels · ATLAS — Mosaic reveal · STRATA — Organic dissolve · TIDE — Morphing wave · INK — Stroke unwind · CURVE — Stroke takeover | `forma-shutter`, `prism-wipe`, `atlas-mosaic`, `strata-dissolve`, `tide-wave`, `ink-scribble`, `two26-curve` | transition | Overlay wipes and curtains for route changes. |
| Page transitions / menu | NOCTURNE — Expanding menu · FOLIO — Morphing navigation · INDEX — Spring menu | `pi-menu`, `folio-nav`, `two26-index` | transition | Menu open transitions. |
| Contact | HELLO — Turning questions | `pi-contact` | transition | Contact section reveal. |
| **Hover effects** | LENS — Cursor ball card | `jesper-dent` | animation · 3D | Card dents under a cursor ball. |
| Hover | ODD — Kinetic letter hover · ECHO — Character rollover · WEEKENDER — Rolling titles | `two26-odd`, `echo-rollover`, `weekender-hover` | animation | Text and link hover for nav and project titles. |
| Hover | PULL — Magnetic fill · ORBIT — Looping button · VERB — Elastic brand buttons | `two26-pull`, `orbit-button`, `oc-squish-buttons` | animation | Magnetic and elastic CTA buttons. |
| Hover | AUREL — Foil card · PULSE — Cursor energy · Country Dispatch (hover) | `aurel-foil`, `pulse-push`, `country-dispatch` | animation | Card shine, cursor field, image hover list. |
| Text reveals | OPEN FORM — Word entrance · CIPHER — Signal scramble · MUTTER — Letter scramble · MANIFESTO — Line wipe · FOCAL — Selective type focus · DRIFT — Velocity type | `pi-type-reveal`, `cipher-scramble`, `pi-scramble`, `manifesto-wipe`, `focal-type`, `pi-marquee` | animation | Hero and section typography, scramble/decode, velocity marquee. |

**Using prompts responsibly:** treat them as starting specs. Paste one into Claude Code or Codex with the site's constraints (Next.js + R3F, Lenis/GSAP ticker, reduced-motion fallback, DOM fallback content, perf budget). Then review the generated code against §2 and §5. The prompts are licensed content behind sign-in, so do not republish them.

---

## 8. Suggested section-by-section plan (quick map)
- **Intro:** a stroke-draw name or logo (factory-loader pattern) plus a small % counter, ending with a mask-reveal of the hero.
- **Hero "BUILT FROM CURIOSITY":** SplitText mask reveal, magnetic letters on hover, light grain, a cursor-reactive background (magnetic dots, or a subtle WebGL field), and a live local time (Lahore, PKT) in a corner.
- **Skills:** a bento grid, or Gravity-tags-style physics pills. Add a Spec-inspector moment to show design thinking.
- **Projects:** the infinite corridor (desktop) with a curved-reel or index fallback (mobile and reduced motion). Click opens a case study via a shared-element or sheet transition. Each case study shows problem, process, UI and outcome, which is what UI/UX recruiters look for.
- **Certificates:** a card-stack or card-swap deck.
- **Contact:** a large magnetic "Let's talk" CTA, plus a form with honeypot, rate limit and Resend.
- **Global:** Lenis, progressive edge blur at the top and bottom, a custom cursor, view transitions between routes, and a hidden glyph that leads to `/admin`.
