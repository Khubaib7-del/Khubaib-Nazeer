# Cinematic Portfolio Upgrade: Master Plan

Owner: Khubaib Nazeer · Repo: Khubaib7-del/Khubaib-Nazeer · Live: khubaibnazeer.vercel.app
Written 2026-12-01. Companion files: `RESEARCH.md` (references, techniques, code snippets), `AUDIT.md` (what the current repo does and where it breaks).

---

## 1. North star

A portfolio a UI/UX hiring lead remembers after ten seconds: **calm, dark, precise, and alive**. Every motion has a reason, nothing jitters, and the craft shows in the details (easing, spacing, type, focus states), not in noise.

Positioning line (editable in admin): **"Designer who builds. Interfaces with intent, from first sketch to shipped code."** Role chip: "UI/UX Designer & Frontend Developer".

Design rules:
- **One background colour** across the whole site: ink `#0B0B0C`. Text `#EDEBE6` (warm off-white). One accent: signal `#C8FF4D` (used sparingly: cursor dot, active states, the vault glyph on hover). Muted text `#8A8780`. Hairlines `rgba(237,235,230,.10)`.
- Type: **Display** = "Neue Montreal"-like grotesk. Use free `Geist` (display, tight tracking -0.04em, 600) + `Geist Mono` (labels, uppercase, 11–12px, tracking +0.08em). Self-host via `next/font`, no render-blocking Google CSS.
- Grid: 12 columns, 24px gutters desktop, 16px mobile. Generous whitespace. Section labels in mono: `(01) WORK`, `(02) CAPABILITIES`...
- Motion tokens (single source, `lib/motion.ts`):
  - `ease.out = cubic-bezier(.22,1,.36,1)`, `ease.inOut = cubic-bezier(.65,0,.35,1)`, `ease.expo = "expo.out"`.
  - Durations: micro 0.18s, small 0.35s, medium 0.6s, large 0.9s, cinematic 1.4s.
  - Stagger: chars 0.018s, words 0.04s, lines 0.08s.
- Grain overlay 5% opacity, animated at 8fps (stepped), pointer-events none.
- **Progressive edge blur** fixed at top (96px) and bottom (120px) of the viewport: 6 stacked `backdrop-filter` layers (1, 2, 4, 8, 16, 32px), each limited by a `mask-image` linear-gradient band, plus a 0→60% ink gradient. Content dissolves into the edges as it scrolls. Disabled under reduced transparency, lighter on mobile (3 layers).
- Custom cursor (desktop, fine pointer only): 8px signal dot + 36px ring with lerp 0.15; ring grows and shows a mono label ("VIEW", "DRAG", "OPEN", "PLAY") from `data-cursor` attributes. `mix-blend-mode: difference` on the ring. Hidden on touch.
- Every interactive element has a visible `:focus-visible` ring (2px signal, 3px offset).

## 2. Stack decision

**Migrate to Next.js (App Router, TypeScript) on Vercel.** Reasons: the contact API route, the admin vault, middleware auth, image optimisation and per-project case-study pages all need a server and routing; the current static site has none.

| Concern | Choice |
|---|---|
| Framework | Next.js latest stable, App Router, TypeScript strict, `src/` dir |
| Styling | CSS Modules + global tokens in `styles/tokens.css` (CSS variables). No Tailwind needed; fine if Codex prefers it, but keep tokens as CSS vars |
| Animation | GSAP (free incl. ScrollTrigger, SplitText, Observer, Flip, DrawSVG) via `@gsap/react` `useGSAP` |
| Smooth scroll | `lenis` with `autoRaf:false`, driven by `gsap.ticker`; `lagSmoothing(0)`; `lenis.on('scroll', ScrollTrigger.update)`. One rAF loop for the whole site |
| UI springs | `motion` (motion.dev) for small component springs (cursor label, menu, toasts, admin) |
| 3D | `three` + `@react-three/fiber` + `@react-three/drei` (PerformanceMonitor, useTexture). Lazy-loaded with `next/dynamic({ssr:false})` after first paint |
| Email | `resend` + `zod`; optional `@upstash/ratelimit` + `@upstash/redis` |
| Content store | `@vercel/blob` (one private `content.json` + uploads). Fallback: bundled `content/default-content.json` in the repo |
| Admin auth | `jose` (JWT in httpOnly cookie), `bcryptjs` for the password hash, `middleware.ts` |
| Testing | Playwright (screenshots desktop 1440×900 + mobile 390×844, reduced-motion run), `@axe-core/playwright`, Lighthouse CI |

## 3. Information architecture

```
/                     single cinematic page
  0 Preloader         stroke-drawn KN monogram → fill → reveal
  1 Hero              name, role, positioning line, status chip, live Lahore time
  2 About / Portrait  photo with a depth reveal + 3 short truths
  3 Work              infinite corridor (desktop) / curved reel (mobile)
  4 Capabilities      skills as a designed bento + physics tags
  5 Certificates      card deck that fans out
  6 Contact           big magnetic CTA + Resend form (+ optional booking link)
  7 Footer            socials, local time, the "vault" glyph is NOT here (it's in the hero)
/work/[slug]          case study page per project (shared-element transition in)
/vault                hidden admin (auth-gated, noindex)
/vault/login
/api/contact          POST, Resend
/api/vault/*          admin CRUD, auth required
```

## 4. Section-by-section behaviour

### 0. Preloader (≤ 2.3s, hard timeout 4s)
- Overlay ink background. A **KN monogram** (or "khubaib" wordmark) as outline SVG paths with `pathLength="1"`, `stroke-dasharray:1; stroke-dashoffset:1`.
- Timeline: paths draw 1→0 over 1.4s with stagger amount 0.12s, `power2.inOut` → solid fill fades in 0.35s while outlines fade out → a mono counter `000 → 100` in the bottom-left tracks real asset loading (fonts + hero image + first 3 project textures) → overlay **clip-path wipes up** (`inset(0 0 100% 0)`), 0.8s expo.out, and the hero headline lines rise from masks underneath in the same beat.
- Skip: visible "Skip ↘" mono button bottom-right after 600ms + Escape. Session flag: show the full loader once per session, a 0.6s short version afterwards.
- Reduced motion: no loader, instant content.
- Monogram source: Codex creates `public/brand/kn-outline.svg` (outlined geometric K+N built from straight strokes so it draws nicely). Khubaib may replace it later.

### 1. Hero
- Layout: full viewport (`100svh`). Top-left nav wordmark, top-right menu. Massive headline, two lines: **"DESIGNED WITH / CURIOSITY*"** (keep his "curiosity" DNA; the asterisk is the vault trigger, see §6). Under it, the positioning line and a status chip: `● Open to UI/UX roles` (pulsing signal dot; text and visibility from admin `profile.status`).
- Headline reveal: SplitText by chars inside line masks, y 110% → 0, stagger 0.018, expo.out 1.1s.
- **Magnetic letters**: on desktop, the nearest letters of the headline lean toward the cursor (distance-based x/y up to 10px, rotate up to 4°, `quickTo` spring) and settle back.
- Background: subtle **magnetic dot field** on a 2D canvas (not WebGL): 24px grid of 1px dots, dots within 140px of the cursor push away and brighten. Paused when the hero is off-screen. Static on mobile.
- Corner instruments (mono, 11px): top-left `LAHORE, PK  —  18:45:12 PKT` live clock; bottom-left `(SCROLL)` with a 1px line that draws downward on loop; bottom-right `©2026`.
- On scroll out: headline scales to 0.92 and blurs to 6px with scrub, the edge blur takes over.

### 2. About + portrait
- Two columns. Left: portrait (his photo, retouched, see §9) in a tall 4:5 frame. Reveal: clip-path from `inset(100% 0 0 0)` to 0 with the image inside scaling 1.25 → 1 (scrub). On hover: a **dot-matrix duotone** version fades in through a circle following the cursor (CSS mask with radial-gradient at cursor position).
- Right: three short statements that blur-in line by line as they enter (`filter: blur(12px)→0, opacity 0→1, y 12→0`, stagger 0.08). Copy editable in admin (`about.lines[]`). Under them: university line `BS Computer Science · FAST NUCES Lahore` and current focus.

### 3. Work: the Infinite Corridor (the signature piece)
**Desktop / capable GPU (Tier A):**
- Section pins for `N_projects × 100vh` with ScrollTrigger; scroll progress maps to camera Z. At the first and last frame the pin releases so the page is never trapped.
- R3F scene, background = fog = ink `#0B0B0C`, `THREE.Fog(near 6, far 38)`. No lights, `MeshBasicMaterial`/custom shader only.
- Corridor dressing: hairline rectangular **ribs** every 6 units and two floor lines (`LineSegments`, colour `#EDEBE6` at 8% opacity) that disappear into fog.
- Frames: alternating left/right walls, each a plane 3.2 × 2.0 units, rotated `±(π/2 − 0.35)` to angle toward the camera, x = ±2.6. Pool of 12 planes recycled for infinity (`z_i` wrap trick, RESEARCH §2). Project order loops; the "real" first/last are where the pin releases.
- Inside each frame: **cover-crop shader with parallax** (RESEARCH §2 GLSL): image zoomed 15% and slides horizontally as you pass it. Each frame has a 1px hairline border and, under it in world space, a DOM label (projected coords): mono index `01 / 10`, title, role tags.
- Camera: dolly on −Z; subtle weave of x toward the active frame's side (±0.35), auto-glance yaw toward the nearest frame (max 9°), mouse parallax ±0.05 rad.
- **Velocity:** scroll velocity (fast attack, slow release) bows planes (`pos.z += sin(uv.x*π) * v * 0.25`) and adds a tiny RGB split (max 0.0025 uv). Frames scale down up to 5% at speed.
- Snap: after 180ms idle, ease to the nearest frame (0.9s expo.out). Arrow keys step, Enter opens.
- Hover a frame: brightness 0.82 → 1, grayscale 0.35 → 0, cursor label "OPEN", the frame's DOM title types in (scramble decode 0.4s).
- **Click → case study**: lock input, camera tweens square to the frame (0.9s), the plane expands to fill the viewport (`uProgress` expands crop to full cover), then the DOM hero image of `/work/[slug]` is placed at the exact same rect and the route changes with a **View Transition** (`view-transition-name: project-hero`). Back reverses it.
- An accessible, visually hidden `<ol>` of project links mirrors the frames (SEO + screen readers). A mono toggle top-right of the section: `CORRIDOR / INDEX` switches to the index list view.

**Tier B (mobile, low-end, `PerformanceMonitor` drops):** a **curved lens reel** inspired by madebyfede: DOM cards in a horizontal snap strip with CSS perspective (cards rotateY by distance from centre, scale 0.9 → 1 at centre) and momentum from native scroll-snap. Labels above cards. No WebGL.

**Reduced motion / Index mode:** a large typographic list (title, year, role, tags in mono). Hovering a row shows the project poster following the cursor (image-follow), clipped with a progressive blur band at its bottom.

**Project order (content.json, editable):**
1. **Oxyn UI** (NEW, featured). Co-founder with Ismail Qureshi (exact role: TODO(khubaib)). Rust UI components for AI agents (Dioxus web, GPUI desktop), 338 components, 96 screens, 20 blocks, CLI + MCP server. Live: https://oxynui.com · GitHub: https://github.com/ismailqureshi72/Oxyn. Media: `/media/projects/oxyn-ui/oxyn-demo.mp4`, `oxyn-loop.mp4` (hover/frame loop), `oxyn-poster.webp`.
2. GitAtlas, 3. Thruline, 4. CogniVision, 5. Echo Drift, 6. Bite Balance, 7. AlgoViz, 8. OS Scheduler Visualizer, 9. POP Rush, 10. Goblin Grit (all data in AUDIT.md §9).
- Plus a **hidden draft slot** (`status: "draft"`) for the half-finished project; drafts never render publicly until published in the vault.
- For Oxyn and any project with a `loop` video, the frame texture is a `VideoTexture` that plays only while the frame is within 2 frames of the camera (otherwise the poster texture).

**Case study page `/work/[slug]`:**
- Hero image/video (shared element), title with char reveal, meta row (Role · Year · Team · Stack · Links).
- Sections from content: `Problem`, `Approach`, `Interface` (image/video gallery with sticky stacking cards), `Outcome`, `What I'd do next`. UI/UX recruiters read process, so every project gets at least Problem / Approach / Outcome (Codex drafts honest short copy from the existing descriptions; mark anything invented as `TODO(khubaib)` instead of fabricating metrics).
- Demo video in a custom player (play/pause magnetic button, scrub bar, captions slot).
- Footer: **"Next project"** full-width panel; scrolling past it pulls the next project's image up and transitions (PASSAGE pattern).

### 4. Capabilities (skills)
- Replace the auto-swapping tiles (a11y problem: elements move while tabbing).
- Bento grid of 4 tiles: **Design** (UI/UX, interaction, motion, prototyping; tools from content), **Frontend** (HTML, CSS, JavaScript, Tailwind, Bootstrap, React-family when he adds it), **Backend & Data** (Node.js, Express, PostgreSQL, MongoDB/Mongoose/Atlas, SQL), **Systems & Languages** (C, C++, Python, Assembly, Git, GitHub, VS Code, PyCharm, Postman).
- Inside the Design tile: a **spec inspector** moment: a mini UI card; dragging a frame handle across it reveals its blueprint layer (spacing redlines, type sizes, colour tokens). Shows UI/UX thinking in one gesture.
- Inside one tile: **gravity tags**: skill pills that fall in with simple physics when the tile enters view (lightweight custom verlet or `matter-js` lazy-loaded), pushed by the cursor. Static wrapped pills under reduced motion.
- Every pill is a real `<button>`; selecting one fills an `aria-live` detail line ("How I use it").
- Skills and categories come from content.json (admin-editable).

### 5. Certificates
- Desktop: a **card deck** (5 certificates). At rest: stacked with slight rotation offsets. As the pointer approaches, cards **fan out** in an arc. Hover lifts a card (y −12, shadow). Click flips it to centre at scale 1.35 with a backdrop (real `<dialog>`, focus-trapped), showing title, issuer, date and "Verify ↗" when `verifyUrl` exists.
- Mobile: card-swap stack (fling the front card to the back), plus prev/next buttons.
- Data from content.json (no more image probing). Images pre-converted to WebP 1400px + 480px thumbs; the 4800px PNG is downscaled.

### 6. Contact
- Giant headline "Let's build something *precise*." with words rising on scroll.
- A large round **magnetic CTA** "Write to me" (follows cursor within 120px, label inside moves 1.4× for depth). Clicking scrolls to/focuses the form.
- Form: Name, Email, What are you hiring/building? (segmented pills: UI/UX role · Freelance project · Collaboration · Other), Message, optional budget/timeline. Hidden honeypot `company`, time-trap `t`. Inline validation, button morphs: idle → sending (thinking dots) → sent (check draws) → error (shake + message).
- POST `/api/contact` → Resend email to Khubaib with `replyTo` = visitor. Store each submission in Blob (`submissions/<iso>.json`) so it shows in the vault inbox even if email fails.
- Optional **booking**: if `contact.bookingUrl` is set in the vault (e.g. a Cal.com link), show a secondary "Book a 20-min call" button that opens it in a modal/iframe. Hidden when empty.
- Secondary links row: Email (mailto fallback), GitHub, LinkedIn, X.

### 7. Footer
- Huge outlined wordmark "KHUBAIB NAZEER" that fills on scroll (text-stroke → fill, scrub). Live local time, back-to-top magnetic arrow, socials, ©.

### Global micro-interactions checklist
- Nav: hides on scroll down, returns on scroll up with a blur background; links have character-roll hover (ECHO rollover pattern); active section indicator slides between links (Flip).
- Menu (mobile + "Menu" button desktop): full-screen overlay with clip-path circle reveal from the button, links stagger in, Escape closes, focus trapped.
- Buttons: magnetic + fill sweep on hover.
- Links in body copy: underline draws from left on hover, retracts to right on leave.
- Images: fade from blur placeholder (`next/image` blurDataURL).
- Section labels: text scramble decode on enter.
- Toasts (admin + form) with Motion springs.
- Sound: none by default.

## 5. Three.js / WebGL decisions

| Component | Decision | Why |
|---|---|---|
| `js/workspace-scene.js` (isometric dev room, full-page fixed canvas) | **Remove** | 150–200 meshes ×2 shadow pass, renders every frame forever, competes with the corridor. The corridor becomes the single 3D centrepiece |
| `js/room-scene.js`, `js/metallic-hero.js` | **Delete** | Dead code |
| `js/cinematic-intro.js`, `pixel-art.js`, `course-ring.js`, unused CSS (education, metal passes) | **Delete** | Dead code |
| New: `WorkCorridor` (R3F) | **Build** | Signature project gallery, lazy-loaded when Work is within 1 viewport |
| New: `KNSplinter` 3D monogram | **Build (small)** | Nav logo on hover bursts into facets (three `TessellateModifier`, RESEARCH §7.3). Own tiny canvas, renders only while hovered or animating. Static SVG fallback |
| Hero dot field | **2D canvas, not WebGL** | Cheap, crisp |
| Post-processing | **None** in v1 | Budget goes to the corridor |
| Render policy | `frameloop="demand"` + `invalidate()` on input/velocity; pause when section off-screen or tab hidden; DPR max 1.75 desktop | Fixes the audit's biggest issue |

## 6. The Vault (hidden admin)

**Trigger (obscurity, not security):** the **asterisk in the hero headline "CURIOSITY*"**. It looks like a typographic flourish. **Triple-click** it (desktop) or **long-press 1.2s** (touch) → the asterisk rotates 360° and briefly glows signal, then routes to `/vault`. Secondary: typing `vault` anywhere on the page (no input focused). Nothing in nav, footer or sitemap points to it. `/vault*` sends `X-Robots-Tag: noindex` and is excluded from the sitemap.

**Security (all server-side):**
- `/vault/login`: single password field. Server compares with `ADMIN_PASSWORD_HASH` (bcrypt) in constant time; rate-limit 5 tries / 15 min per IP (Upstash if configured, otherwise in-memory best effort).
- On success: httpOnly, Secure, SameSite=Strict cookie with a JWT signed by `ADMIN_SESSION_SECRET` (jose, 8h expiry).
- `middleware.ts` guards `/vault/:path*` (except login) and `/api/vault/:path*`; each API route re-verifies.
- Never ship the password or any check to the client.

**What the vault edits (one `content.json` schema, validated with zod on save):**
- **Profile:** name, role title ("at what position I am"), positioning line, status chip text + on/off ("Open to UI/UX roles", "Currently at …"), location, availability, about lines, portrait upload, social links, resume PDF upload.
- **Projects:** create / edit / delete / drag-to-reorder / publish-draft toggle / featured toggle. Fields: slug, title, year, role, team, tags, short description, case-study sections (markdown), poster upload, loop video upload, demo video upload, live URL, repo URL, accent colour.
- **Certificates:** add / edit / reorder / delete with image upload, issuer, date, verify URL.
- **Skills:** categories and pills, with "how I use it" lines.
- **Contact:** recipient email, booking URL, form categories.
- **Inbox:** list of form submissions from Blob, mark read, delete.
- **Backup:** download/restore `content.json`.
- UI of the vault itself: same design system, compact, a left rail, cards, inline editing, autosave indicator, toasts. It should feel like a premium product dashboard (it's also a portfolio piece).

**Data flow:** public pages read content through `getContent()` (server): Blob `content.json` if `BLOB_READ_WRITE_TOKEN` is set, otherwise `content/default-content.json`. Revalidate with `revalidateTag('content')` after every vault save so changes appear within seconds. Uploads go to Blob (`media/…`). Seed: first vault load with empty Blob copies the default JSON.

## 7. Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | What | Where Khubaib gets it |
|---|---|---|
| `RESEND_API_KEY` | Resend API key (server only) | resend.com → API Keys → Create (Sending access) |
| `CONTACT_TO` | `khubaibnazeer8@gmail.com` | — |
| `CONTACT_FROM` | `Portfolio <onboarding@resend.dev>` until a domain is verified | Resend test sender only delivers to the Resend account's own email, so sign up to Resend **with khubaibnazeer8@gmail.com**. Later: buy a domain, verify `mail.<domain>`, switch to `hello@mail.<domain>` |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store | Vercel → Storage → Create Blob store (private) → connect to project (auto-injects) |
| `ADMIN_PASSWORD_HASH` | bcrypt hash of the vault password | Codex adds `npm run vault:hash` script that prompts for a password and prints the hash |
| `ADMIN_SESSION_SECRET` | 32+ random bytes | `npm run vault:secret` prints one |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | optional rate limiting | Vercel → Marketplace → Upstash Redis (free) |
| `NEXT_PUBLIC_SITE_URL` | `https://khubaibnazeer.vercel.app` | — |

Codex must write `docs/cinematic/SETUP.md` with click-by-click steps for each, and `.env.example`.

## 8. Performance, accessibility, SEO gates

- Lighthouse (mobile): Performance ≥ 80, Accessibility ≥ 95, Best Practices 100, SEO 100. Desktop Performance ≥ 90.
- LCP element is the DOM hero headline (not a canvas); LCP < 2.5s, CLS < 0.05, INP < 200ms.
- Initial JS < 250KB gzip; three/R3F only loads when Work is near.
- All images through `next/image` with width/height, AVIF/WebP. Posters ≤ 1600px, certs ≤ 1400px. Videos H.264 faststart, `preload="none"`, poster set.
- `vercel.json`/`next.config` headers: `/_next/static/*` and `/media/*` immutable 1 year.
- `prefers-reduced-motion`: Lenis off, loader off, corridor → index, no magnetic/parallax, reveals become simple fades. Handled through `gsap.matchMedia()` and a `useReducedMotion` hook.
- Keyboard: every feature reachable; skip-to-content link; dialogs use `<dialog>` with focus trap; no `div role=button`.
- Metadata: canonical + OG for `khubaibnazeer.vercel.app`; generated OG image (`app/opengraph-image.tsx`) with name + role; sitemap and robots generated by Next; JSON-LD `Person`.
- Remove stale README/AGENTS content; new AGENTS.md describes the new architecture.

## 9. Assets Khubaib provides

- **Portrait:** he sends his photo to Hark; Hark returns a cleaned version (light retouch only: background cleanup, even lighting, colour grade, tidy flyaway hair; facial features untouched). File goes to `public/media/profile/portrait.webp` (and the vault can replace it).
- **Oxyn UI demo** (done, included in this kit): `public/media/projects/oxyn-ui/oxyn-demo.mp4` (43s, 1440×900), `oxyn-loop.mp4` (6.5s seamless loop), `oxyn-poster.webp`.
- **Second new project video:** later, through the vault upload (draft until published).
- Optional: his own monogram SVG if he has one; otherwise Codex's KN outline.

## 10. Delivery phases (one PR each, Codex keeps moving PR by PR)

| PR | Scope | Done when |
|---|---|---|
| 1 Foundation | Next.js + TS scaffold on a new branch `cinematic`; move assets to `public/`; `content/default-content.json` with all current content + Oxyn; tokens, fonts, layout shell; delete dead code; image conversion script; headers; metadata; new AGENTS.md | Builds on Vercel preview, all content renders in plain semantic HTML with zero animation |
| 2 Motion system | Lenis+GSAP ticker provider, reduced-motion matchMedia, edge blur, grain, cursor, magnetic hook, SplitText reveal hook, scramble hook, nav + menu | Every later section composes these primitives; no second rAF loop |
| 3 Preloader + Hero + About | Stroke monogram loader, hero headline + magnetic letters + dot field + instruments, about with portrait reveal | Lighthouse LCP is the headline |
| 4 Work corridor | R3F corridor (Tier A), reel (Tier B), index mode, hidden link list, hover/snap/velocity, video textures | 60fps on desktop, page never trapped, keyboard works |
| 5 Case studies + transitions | `/work/[slug]`, shared-element view transition, next-project transition, video player | Back/forward work, transition reverses |
| 6 Capabilities + Certificates | Bento, spec inspector, gravity tags, cert deck + dialog, mobile swap | axe passes |
| 7 Contact + Footer | Resend route, honeypot, rate limit, submission storage, button states, booking link, footer wordmark | Test email arrives; spam field drops silently |
| 8 Vault | Trigger, login, middleware, content CRUD, uploads, reorder, inbox, backup, revalidation, setup scripts | Edit in vault → live site updates without deploy |
| 9 QA | Playwright screenshots (desktop/mobile/reduced-motion), axe, Lighthouse CI report in `docs/cinematic/QA.md`, fix list | All gates in §8 met or documented |
