# Portfolio source audit — Khubaib7-del/Khubaib-Nazeer

Audited 2026-12-01. Clone: `(sandbox path)` (read-only audit; nothing pushed or changed on GitHub).

## 0. Branch / deployment match

- The repo has **one branch only: `main`** (HEAD `5985ea3`, "Redesign portfolio and add Gmail enquiry flow", 2026-09-11). No other remote branches or tags.
- **`main` is what's live.** The `index.html` served at `https://khubaibnazeer.vercel.app/` is byte-identical to `main`'s `index.html` (checked with `diff`; same `main.js?v=33`, `service-focus.css?v=33`, Goblin Grit, `#contact-gmail`).
- `https://khubaib-nazeer-protfolio.vercel.app/` returns **307 → `https://khubaibnazeer.vercel.app/`**. That's a Vercel project/domain redirect set in the dashboard, not in the repo.
- **Vercel config:** there's **no `vercel.json`, no `package.json`, and no build step.** Vercel serves the repo root as static files with its defaults: `cache-control: public, max-age=0, must-revalidate` on everything (including versioned vendor JS and media), Brotli compression, and HSTS. No custom headers, no long-lived caching for immutable assets, no CSP, and no redirects in code.

## 1. Framework / build tool

- **Plain static HTML/CSS/JS with native ES modules.** There's no framework, bundler, package manager, or TypeScript.
- Vendored libraries are in `js/vendor/` and loaded through `<script>` and `import`:
  - GSAP 3.13.0 + ScrollTrigger 3.13.0 (globals, classic scripts)
  - Lenis 1.3.8 (smooth scroll, global)
  - Three.js r160 `three.module.js`: the **full unminified, un-tree-shaken build** (1.27 MB raw, 256 KB brotli/gzip)
- Fonts: Google Fonts CSS (Space Grotesk 400–700, Inter 400–600), which blocks rendering.
- Cache-busting is done by hand with `?v=30/33/4` query strings.

## 2. File tree summary

```
index.html                 31.7 KB — all markup and content (projects hard-coded here)
AGENTS.md                  guide for AI agents adding skills/projects/certs (partly stale, see §8)
README.md                  says "served via GitHub Pages" (stale — it's Vercel)
robots.txt / sitemap.xml   sitemap points at old domain; robots points at a github.io sitemap (stale)
.gitignore                 excludes raw *.mp4, keeps *-web.mp4; Course_Certificates/, .claude/
css/ (9 files, ~96 KB raw, all linked except education-waves.css)
  style.css 29K · metal-theme 8K · cinematic-intro 2.7K · project-gallery 6.4K · skills-mosaic 7K
  learning-gallery 11K · final-polish 9K · content-pass 9K · service-focus 7K · education-waves 7.6K (UNLINKED)
js/
  main.js 19.6K             orchestrator (module, top-level await)
  workspace-scene.js 16K    Three.js hero room (LIVE)
  intro-sequence.js 3.7K    loader/intro timeline (LIVE)
  project-gallery.js 3.6K   horizontal pinned projects (LIVE)
  certificates.js 4.4K      cert discovery + card DOM (LIVE)
  certificate-gallery.js 4K cert carousel (LIVE)
  skills-puzzle.js 10.8K    skills mosaic (LIVE)
  contact-form.js 2.4K      Gmail draft builder (LIVE)
  text-effects.js 5K, smoke-text.js 2.7K   imported, but most target selectors no longer exist
  room-scene.js 15K         DEAD — old Three.js room, imports three from unpkg CDN
  metallic-hero.js 8.7K     DEAD — old Three.js folded metal band hero
  cinematic-intro.js 3.4K   DEAD — older version of intro-sequence.js
  pixel-art.js 4.3K         DEAD — canvas-2D pixel finale
  course-ring.js 3.6K       DEAD — education course ring (Iconify icons)
  vendor/ gsap, ScrollTrigger, lenis, three r160 (+ licenses)
content/                   draft markdown copy (NOT read at runtime): profile.md, other-repos.md, projects/01..09
assets/
  certificates/ 1.jpg + 1.json, 4 named images + extra.json
  posters/ 18 files (7 unused)
  videos/ 9 × *-web.mp4 (≈22 MB total)
  skills/ 26 devicon SVGs (8 used only by commented-out chips)
  og-image.jpg, cursor-quill(-active).svg, asm-logo.png, mongodb-atlas-logo.png
  fast-nuces-transparent.png (437 KB, UNUSED), org-1698-1673338829.jpeg (124 KB, UNUSED)
```

## 3. Sections — how each works now

Page order: fixed WebGL backdrop → loader → nav → hero → skills → projects → certificates → contact/footer → two modals. HTML comments for Philosophy, Education, Stats, and "Currently exploring" remain, but those sections were removed.

### Preloader / intro (`#loader`, `js/intro-sequence.js`, `css/cinematic-intro.css`)
- A full-screen overlay with veil, aura, and grain layers. The name "KHUBAIB / NAZEER" is split into two masked lines. There's a "Skip intro" button.
- `runCinematicIntro()` makes nav, mobile nav, and main `inert` and adds `html.intro-running`. A GSAP timeline (~2.7 s) then runs three acts:
  1. The name rises in with blur.
  2. The veil and aura fade while `progress` 0→1 drives `scene.setIntroProgress()`, which slides the Three.js camera view offset (desktop: room shifts right; mobile: shifts down).
  3. The name exits upward, the hero lines rise, then the hero copy and nav fade in.
- The Three.js scene loads asynchronously and joins the timeline at whatever progress it has reached, so it never blocks the intro.
- Skip / Escape / reduced-motion → `finish(true)`. There are **two safety timers**: 3.4 s inside the module, plus a 4 s inline `revealWithoutIntro()` in `index.html` that also runs if GSAP fails to load.
- An inline head script forces `scrollRestoration='manual'`, strips the hash, and scrolls to the top on every load. `main.js` repeats this on `pageshow` (bfcache).
- Note: the "Skip intro" button has the `hidden` attribute and nothing ever removes it, so the **skip button is never visible**. Only Escape works.

### Nav (`header#nav`, `main.js`)
- Logo text plus four links (Skills, Projects, Certificates, Contact), a "Get in touch" ghost button, and a burger for `#nav-mobile`.
- Lenis drives scroll state. `.nav-scrolled` is added past 40 px. The nav hides on scroll down (>180 px, after 24 px of travel in one direction) and shows on scroll up.
- Each nav link gets a ScrollTrigger that toggles `.is-active` and `aria-current="location"` when its section crosses 52 % of the viewport.
- Every `a[href^="#"]` is intercepted and sent through `lenis.scrollTo()`, because native hash jumps mismeasure past the pinned gallery.
- The burger toggles `.open` and `aria-expanded`. The mobile menu has no focus management or Escape-to-close.

### Hero (`#hero`)
- Text only: H1 "BUILT FROM / CURIOSITY." with the sub-line "I'm Khubaib Nazeer, a developer building thoughtful websites and software." and two CTAs ("Explore my work" → #collection, "Let's connect" → #contact).
- The visual is the **fixed full-viewport Three.js canvas** `#scene-stage > #terminal-canvas` behind the whole page (see §4), with `#scene-shade`, a veil whose opacity rises to 0.76 as you scroll away from the hero.
- If the Three.js import fails, `.hero--fallback` is added.

### Skills (`#skills`, `js/skills-puzzle.js`, `css/skills-mosaic.css`)
- 21 hard-coded `.skill-chip` divs (icon + label). Eleven more (React, Next.js, TypeScript, Docker, MySQL, Prisma, Fastify, Redis, Drizzle, Neon, Coolify) sit commented out.
- JS gives each chip `role=button`, `tabindex=0`, and an aria-label. `SKILL_INFO` is a hard-coded map of category + one-line copy per skill.
- **Ambient "phase" loop:** every 2.1–3.3 s while the section is in view, a 2×2 cluster scales up and lifts on Z, then two tiles swap grid `order` with a FLIP animation.
- Hover, focus, or click selects a chip and fills the right-hand detail panel (`#skills-flank-right`: index, category, name, copy). On desktop the board tilts in 3D toward the pointer.
- `flankLeft` and `#skill-phase-status` are referenced but don't exist (leftovers; they're handled as null, so no crash).

### Projects (`#collection`, `js/project-gallery.js`, `css/project-gallery.css`)
- 9 hard-coded `<article class="project-card">` plus a 10th "More on GitHub" link card.
- Each card has a poster image, a number ("01 / 09"), a tag line, an H3, and an "Explore" toggle (`aria-expanded`/`aria-controls`) that opens an `inert` details panel. The panel holds the description, Stack/Status meta, "Watch Demo ▶" (`data-src` mp4), and Live/Play/GitHub links.
- **Desktop (≥800 px, motion allowed):** the section is pinned and the track translates horizontally with `scrub`. Progress bar and counter ("01–03 / 10") update as you go, prev/next buttons scroll the page through Lenis, and **off-screen cards are set `inert`**.
- **Mobile or reduced motion:** a native horizontal `overflow` scroller.
- On desktop, details open on mouse hover (`pointerenter`) and close on leave or blur. Escape closes them.

### Certificates (`#certificates`, `js/certificates.js` + `js/certificate-gallery.js`, `css/learning-gallery.css`)
- **Data-driven at runtime.**
  - `buildCertificateCards()` probes `assets/certificates/1.{jpg,jpeg,png,webp}`, `2.*`, and so on (sequentially, stopping at the first gap), fetching an optional same-numbered `.json` for metadata.
  - It then fetches `extra.json` (an array of `{file,title,issuer,date,alt,verifyUrl}`) and probes each file.
  - Each found cert becomes `.cert-card > .cert-card-inner > (.cert-card-glow, .cert-card-frame[role=button] > img + .cert-card-shine + optional "Verify Certificate ↗" overlay link)`.
  - The section is hidden if nothing is found.
- `setupCertificateGallery()` builds a one-at-a-time **carousel**:
  - Only the active card is visible and the others are `inert`/`aria-hidden`.
  - A GSAP slide with rotateY plays on change.
  - An inspector panel shows index, issuer, title, date, and "01 / 05".
  - Prev/next buttons, ←/→ keys on the section, touch swipe (>45 px), and a filmstrip of thumbnail buttons.
- In `main.js`, desktop gets a cursor tilt + shine on `.cert-card-inner`, and a click or Enter/Space on a frame opens the cert lightbox.
- `setupCertStack()` (the earlier pinned "deck" animation, ~90 lines) is still in `main.js` but is **never called**.

### Contact (`footer#contact`, `js/contact-form.js`, `css/content-pass.css`)
- H2 "Let's build." with buttons for Email (Gmail compose URL), GitHub, and LinkedIn.
- The form has Name, Email, Project category (select: Website / Web App / Android App / iOS App / AI / Automation / Other), and Project details (textarea, 3000 max). All are required.
- On every input, `draftUrl()` rebuilds a Gmail compose URL (`mail.google.com/mail/?view=cm&fs=1&to=khubaibnazeer8@gmail.com&su=Project enquiry — {category} — {name}&body=…`) and writes it into the Email button's `href`.
- On submit it validates, normalizes whitespace, sets the href, and programmatically `.click()`s the Email link to open the Gmail tab. A status line asks the visitor to review the draft and press Send.
- No backend and no email service. Visitors without Gmail (or not signed in) land on a Google sign-in page; there's no `mailto:` fallback.

### Footer
- "Khubaib Nazeer — Developer", links (Top, Skills, Projects; no Certificates or Contact), and "© 2026 Khubaib Nazeer.".

### Modals
- **Video lightbox (`#video-modal`):**
  - `role=dialog`, `aria-modal`, toggled with the `.open` class.
  - A click on `.project-watch` builds one fresh `<video controls playsinline preload=metadata>` and autoplays it. There's a dead LinkedIn-iframe branch (`data-embed="linkedin"`) that no card uses.
  - It stops Lenis, sets `body overflow hidden`, and focuses close. Escape, backdrop, and close button all work, and focus returns to the card toggle.
  - **No focus trap.**
- **Certificate lightbox (`#cert-modal`):** the same pattern with a full-size `<img>`. Also no focus trap. The background isn't made `inert` for either modal.

## 4. Three.js / WebGL components

| File | Status | What it renders | Perf cost | Recommendation |
|---|---|---|---|---|
| `js/workspace-scene.js` | **LIVE** (dynamic `import()` from `main.js`) | Fixed full-viewport canvas behind the whole page. An orthographic-camera isometric **diorama of a developer's room**: walls, a window with a dusk-sky ShaderMaterial and skyline, a bookshelf with 20 books and a plant, a timber desk with a canvas wood texture, a monitor whose CanvasTexture terminal types "KHUBAIB NAZEER / > I am a developer…" lines, a keyboard with **48 individual keys**, mouse, mug, articulated lamp with a PointLight, a 5-leg chair, and a primitive figure with typing hands, plus wall art. The camera interpolates through 10 poses as you scroll (`setChapter`) and follows the pointer slightly; the intro shifts the view offset. | **High for what it shows.** ~150–200 separate meshes (no instancing or merging), so ~150–200 draw calls **×2 with the shadow pass**. `PCFSoftShadowMap` 1024² directional shadow, ACES tone mapping, a PMREM env map, MSAA antialias, and DPR up to 1.6. **Renders every GSAP tick (~60 fps) forever**, even when nothing changes and when scrolled deep into the page (the `dirty` flag only gates reduced-motion; on desktop there's no idle skip). Mobile is capped at ~30 fps. Downloads the full 256 KB-compressed three.module.js (1.27 MB parsed). The terminal CanvasTexture re-uploads ~12×/s. The canvas sits under every section, so it adds GPU compositing cost to all the scrolling and pinning. | **Rebuild** if a cinematic 3D hero stays: merge static geometry (BufferGeometryUtils.mergeGeometries / InstancedMesh for keys and books), bake shadows/lighting into textures (or a single GLB with baked lightmap), drop real-time shadows, render on demand only (camera/pointer change), pause when the hero/scene is off-screen or covered by the 0.76 veil, and import only the needed Three modules through a bundler. **Remove** if the redesign doesn't need a persistent background room. |
| `js/room-scene.js` | DEAD (never imported) | An older room scene with a terminal-screen texture ("> whoami …"). It imports Three from `unpkg.com`, a second Three copy if it were ever enabled. | None at runtime (only repo weight and confusion). | **Remove.** |
| `js/metallic-hero.js` | DEAD | An older hero: a procedural folded metallic band (256×16 segments) with a softbox environment. | None at runtime. | **Remove** (or harvest the idea). |
| PixiJS (Echo Drift) | Not in this repo | Echo Drift is a separate project. The portfolio only links to it and shows its video. | — | — |

Other canvas work, not WebGL: `js/pixel-art.js` (Canvas 2D pixel finale, DEAD), and the CanvasTextures inside `workspace-scene.js`.

## 5. Data sources

- **Projects list:** **hard-coded in `index.html`** (9 `<article>` + 1 link card). `content/projects/*.md` are draft notes only and are not read at runtime (several still say "GitHub: TODO" even though the HTML has links). AGENTS.md documents adding cards by hand-editing the HTML.
- **Certificates:** runtime discovery from `assets/certificates/` (numbered files + `N.json`) plus `assets/certificates/extra.json`. Currently **5 certs** (1 numbered + 4 extra).
- **Posters:** `assets/posters/` holds 18 files.
  - **9 used:** `Git Atlas ss.png`, `Thruline logo ss.png`, `bite-balance-clean.webp`, `algo-visualizer-clean.webp`, `Cognivision-ss.png`, `echo-drift-clean.webp`, `pop-rush.jpg`, `os-scheduler-visualizer-clean.webp`, `Goblin Grit-ss (1).png`.
  - **9 unreferenced:** `algo-visualizer.jpg`, `bite-balance.jpg`, `cognivision.jpg`, `echo-drift.jpg`, `gitatlas.jpg`, `goblin-gameplay.jpg`, `goblin-grit.jpg`, `os-scheduler-visualizer.jpg`, `thruline.jpg`.
- **Demo videos:** `assets/videos/*-web.mp4`, self-hosted H.264, no audio track assumed (compressed with `-an`), ≈22 MB total, loaded only when the modal opens:

| Video | Size | Resolution | Length |
|---|---|---|---|
| gitatlas-web.mp4 | 3.5 MB | 1280×598 | 78 s |
| thruline-web.mp4 | 1.9 MB | 1280×720 | 69 s |
| bite-balance-web.mp4 | 5.1 MB | 1280×672 | 166 s |
| algo-visualizer-web.mp4 | 0.9 MB | 1280×672 | 96 s |
| cognivision-web.mp4 | 4.9 MB | 1280×720 | 87 s |
| echo-drift-web.mp4 | 1.1 MB | 1280×672 | 60 s |
| pop-rush-web.mp4 | 2.1 MB | 1280×800 | 77 s |
| os-scheduler-visualizer-web.mp4 | 2.2 MB | 1280×674 | 73 s |
| goblin-grit-web.mp4 | 0.7 MB | 960×440 | 49 s |

- **Skills:** hard-coded chips in `index.html` + `SKILL_INFO` copy in `skills-puzzle.js`. Icons are local SVGs in `assets/skills/`, plus `asm-logo.png` and `mongodb-atlas-logo.png`.
- **Contact:** the recipient `khubaibnazeer8@gmail.com` is hard-coded in `index.html` and `contact-form.js`.

## 6. Dependencies

There's no package manager; everything is vendored or loaded from a CDN.

| Dependency | Version | Size (raw / compressed) | Notes |
|---|---|---|---|
| gsap | 3.13.0 | 72 KB / 28 KB | |
| ScrollTrigger | 3.13.0 | 44 KB / 18 KB | |
| lenis | 1.3.8 | — / 5 KB | |
| three | 0.160.0 | 1.27 MB / 256 KB | full ESM build |
| Google Fonts | — | — | Space Grotesk and Inter, external, render-blocking |

`room-scene.js` (dead) would also pull three from unpkg, and `course-ring.js` (dead) references Iconify icon names. Neither runs.

## 7. Bugs and performance issues

**Performance**
1. **WebGL never idles:** the background room re-renders every frame for the whole visit, with shadows and ~150–200 draw calls ×2. This is the biggest CPU/GPU and battery cost (see §4).
2. **three.module.js full build:** 256 KB compressed and 1.27 MB to parse, for a scene that uses a small subset. It needs tree-shaking through a bundler.
3. **Top-level `await buildCertificateCards()` in `main.js` blocks everything after it:**
   - Lenis smooth scroll, nav hide/show, the burger menu, smooth anchor links, the video modal, magnetic buttons, reveals, and the skills puzzle are all wired only after the cert probing finishes.
   - That probing downloads every certificate image **in full, sequentially**, including a 4800×2960 / 544 KB PNG, plus four 404 probes for `2.*`, and fetches JSON with `cache:'no-store'`.
   - On a slow connection the burger menu and video buttons are dead for seconds.
   - Only the project-gallery pin ordering depends on this.
4. **Oversized images:**

   | Image | Size | Dimensions | Displayed |
   |---|---|---|---|
   | `Khubaib Nazeer - Intro to Programming.png` | 544 KB | 4800×2960 | in a card |
   | `Git Atlas ss.png` | 199 KB | 1918×873 | card poster |
   | `Goblin Grit-ss (1).png` | 231 KB | 1918×825 | card poster |
   | `Cognivision-ss.png` | 181 KB | — | card poster |

   - These posters should be ~1000 px WebP/AVIF at 20–40 KB each.
   - There's no `srcset`/`sizes`, and most posters lack `width`/`height` (CLS).
   - Cert images are 1600 px JPEGs loaded eagerly by the probe.
   - Filenames have spaces and parentheses (`Goblin Grit-ss (1).png`).
5. **No caching strategy:** Vercel serves `max-age=0, must-revalidate` for vendor JS, posters, and mp4s. Immutable versioned assets should get `Cache-Control: public, max-age=31536000, immutable` via `vercel.json` `headers`.
6. **CSS cascade debt:** 9 stylesheets (~96 KB raw) are layered as successive "passes" (style → metal-theme → final-polish → content-pass → service-focus), each overriding the last. There are ~98 `#education` and ~95 `.course-` rules for a section that no longer exists, plus dead `.split-text`, `.custom-cursor`, `.finale`, and story rules. `education-waves.css` is not linked at all.
7. **Dead JS** (shipped in the repo, not loaded):
   - `room-scene.js`, `metallic-hero.js`, `cinematic-intro.js`, `pixel-art.js`, `course-ring.js`.
   - `setupCertStack()` and the LinkedIn-iframe branch in `main.js`.
   - Calls on missing selectors: `applySmokeText('.split-text')`, `applyWordSlideIn('.certificates-head .eyebrow')`, `flankLeft`, `#skill-phase-status`.
   - Unused imports in `main.js`: `applyGradientWipe`, `applyScatterBounce`, `applyStampIn`.
8. **Unused assets:**
   - `fast-nuces-transparent.png` (437 KB), `org-1698-1673338829.jpeg` (124 KB).
   - 9 unreferenced poster JPGs.
   - 8+ skill SVGs used only by commented-out chips.

**Bugs and correctness**
9. **"Skip intro" button is permanently `hidden`.** Nothing removes the attribute.
10. **SEO/meta is stale or wrong:**
    - `<link rel=canonical>`, `og:url`, `og:image`, `twitter:image`, and `sitemap.xml` all point at `khubaib-nazeer-protfolio.vercel.app`, which now 307-redirects. Canonical and OG URLs should be the final domain.
    - `robots.txt` points at `https://khubaib7-del.github.io/Khubaib-Nazeer-Protfolio/sitemap.xml`.
    - OG/Twitter descriptions say "**Six** self-driven projects"; there are 9.
11. **README** says it deploys via GitHub Pages (it's Vercel) and says "Three.js for the hero 3D room scene + Canvas 2D for the pixel-art finale" (the finale is gone).
12. **AGENTS.md is stale:**
    - Its card template doesn't match the current card markup (no poster/toggle/details panel).
    - It references a `#stats` section and an "Eight shipped." heading that no longer exist.
    - It recommends devicon CDN URLs while the site uses local SVGs.
    - It also instructs "push to main".
13. **The "More on GitHub" card copy disagrees with itself:** "20+ public repositories" on the card vs "15 repos" in `content/other-repos.md`.
14. **Cert probing order and gaps:** numbering must be contiguous, and extras are appended after. Cert dates are given as strings; the numbered cert uses "Professional credential" as its "date".
15. **The `<select>` in the contact form** isn't covered by the input/textarea styling or focus rules in `content-pass.css` (it may render with browser-default styling).
16. **Contact:** no `mailto:` fallback for visitors who don't use Gmail. `form.reportValidity()` validates `select` but the custom-validity reset loop skips it (minor).
17. **Duplicate intro safety timers** (3.4 s in `intro-sequence.js`, 4 s inline in `index.html`) overlap. The inline `revealWithoutIntro()` doesn't clear the GSAP inline styles that `finish()` clears, so if it wins the race, hero text could stay hidden. This needs a single owner.

## 8. Accessibility gaps

- **Modals have no focus trap,** and background content isn't `inert` while a modal is open. Tab escapes into the page behind. The video modal uses `aria-hidden` toggling while staying in the DOM; check that it's also `display:none`/`visibility:hidden` when closed.
- **The intro "Skip" control is never shown** (bug #9). Keyboard users can only use Escape, which isn't announced.
- `#loader` has `aria-label` on a generic `div` with no role, so the label is ignored by most assistive tech.
- **Pinned project gallery:**
  - Off-screen cards are `inert`, so Tab can't reach cards 4–9 until the user scrolls. Keyboard users must find the prev/next buttons.
  - Details open on hover. Hover-to-open plus the 2-click "Explore" model hides links (Live/GitHub/Demo) behind a toggle.
  - The project "Watch Demo" buttons in collapsed panels are unreachable until expanded (this is by design, but it's worth noting).
- **Skills chips** are `div role=button` (should be real `<button>`s). Hover changes the detail panel, which isn't announced (no `aria-live` on the detail panel). The ambient tile-swap loop moves focusable elements visually around while a user may be tabbing, and the visual order no longer matches DOM order (WCAG 1.3.2 / 2.4.3 concern).
- **Certificates:**
  - The carousel's section-level ←/→ handler fires even while focus is in other controls inside it.
  - The filmstrip thumbnails have `alt=""` but the button has an aria-label (OK).
  - `.cert-gallery` has `outline:none` with a faint custom `:focus-visible`.
  - Frames are `div role=button` rather than `<button>`.
- **Focus visibility:** form inputs use `outline:none` with a 3 px box-shadow at ~7 % alpha (`#9dd9ef13`), which is effectively invisible. Many `.btn`/nav links rely on default or unknown focus styles; confirm a visible `:focus-visible` everywhere.
- **Reduced motion is partly honored:** the intro is skipped, the WebGL camera is frozen, the gallery is unpinned, and the skill loop is off. But Lenis smooth scrolling still runs (duration 1.15) under reduced motion, and some CSS animations aren't wrapped (`service-focus.css` has no reduced-motion query).
- **Contrast:** much of the small mono/uppercase meta text uses low-alpha greys over a dark, animated WebGL background. Needs a contrast pass (not measured here).
- **No skip-to-content link.** The `<main>` id is `smooth-wrapper`. The footer doubles as the contact section (`footer#contact` containing an H2 and a form).
- The `noscript` message hides the whole experience, even though all content is in static HTML and could render without JS.
- Video demos have no captions or transcripts.

## 9. Content inventory

**Identity:** Khubaib Nazeer — "Developer"; CS undergrad at FAST NUCES Lahore (meta). Hero: "BUILT FROM CURIOSITY." / "I'm Khubaib Nazeer, a developer building thoughtful websites and software." Socials: GitHub `Khubaib7-del`, LinkedIn `khubaib-nazeer-039b47384`, email `khubaibnazeer8@gmail.com`.

**Skills (21 live):** C, C++, Python, JavaScript, SQL, Assembly, HTML5, CSS3, Tailwind, Bootstrap, Node.js, Git, GitHub, VS Code, PyCharm, PostgreSQL, Express.js, MongoDB, Mongoose, MongoDB Atlas, Postman. Commented "to learn": React, Next.js, TypeScript, Docker, MySQL, Prisma, Fastify, Redis, Drizzle, Neon, Coolify.

**Projects (9 + link card):**

| # | Title | Tag line | Stack (meta) | Status | Links | Demo |
|---|---|---|---|---|---|---|
| 01 | GitAtlas | React · Three.js · TypeScript | React, Three.js, TypeScript (md adds Zustand, Tailwind, Vite) | Deployed on Vercel | Live https://git-atlas-nu.vercel.app · GH https://github.com/Khubaib7-del/GitAtlas | gitatlas-web.mp4 |
| 02 | Thruline | Rust · TypeScript · VS Code Extension | Rust, TypeScript, MCP | Docs on Vercel | Live https://thruline-steel.vercel.app · GH https://github.com/Khubaib7-del/thruline | thruline-web.mp4 |
| 03 | Bite Balance | Full-stack · React + Node + PostgreSQL | React, Node, PostgreSQL (md: + Tailwind, Express, JWT) | Source on GitHub | GH https://github.com/Khubaib7-del/Bite-Balance | bite-balance-web.mp4 |
| 04 | AlgoViz | Vanilla HTML · CSS · JS | HTML, CSS, JS | Live on GitHub Pages | Live https://khubaib7-del.github.io/ALGORITHM-VISUALIZER/ · GH https://github.com/Khubaib7-del/ALGORITHM-VISUALIZER | algo-visualizer-web.mp4 |
| 05 | CogniVision | Python · Computer Vision · AI | Python, PyTorch, YOLOv8 (md: EfficientNet-B2, FastAPI; 90.10% val acc, 37.3% mAP@0.5) | Source on GitHub | GH https://github.com/Khubaib7-del/Cognivision | cognivision-web.mp4 |
| 06 | Echo Drift | React · TypeScript · PixiJS (WebGL) | React, TypeScript, PixiJS (md: React 18, PixiJS v8, Vite, Zustand) | Deployed on Vercel | Live https://echo-drift.vercel.app · GH https://github.com/Khubaib7-del/Echo-Drift | echo-drift-web.mp4 |
| 07 | POP Rush | x86 Assembly | x86 Assembly (3 modes: Endless, Survival, Time Attack ×3 levels) | Source on GitHub | GH https://github.com/Khubaib7-del/POP-RUSH | pop-rush-web.mp4 |
| 08 | OS Scheduler Visualizer | Vanilla HTML · CSS · JS | HTML, CSS, JS, SVG (FCFS, SJF, SRTF, RR) | Live on GitHub Pages | Live https://khubaib7-del.github.io/OS-Scheduler-Visualizer/ · GH https://github.com/Khubaib7-del/OS-Scheduler-Visualizer | os-scheduler-visualizer-web.mp4 |
| 09 | Goblin Grit | Game Development · Retro Pixel Platformer | Type: Browser game (stack unconfirmed) | Deployed on Vercel | Play https://goblin-grit.vercel.app · GH https://github.com/Khubaib7-del/Goblin-Grit | goblin-grit-web.mp4 |
| 10 | More on GitHub | "20+ public repositories" | — | — | https://github.com/Khubaib7-del | — |

**Certificates (5, display order):**

| # | Title | Issuer | Date | File | Verify link |
|---|---|---|---|---|---|
| 1 | Foundations of AI Engineering | Packt · Coursera | "Professional credential" (no date) | `1.jpg` + `1.json` | https://coursera.org/verify/UCK2NXR06ZTV |
| 2 | Intro to Programming | Kaggle | August 3, 2026 | `Khubaib Nazeer - Intro to Programming.png` | none |
| 3 | AI Foundations | OpenAI Academy | August 2, 2026 | `Khubaib Nazeer -AI Foundations.jpeg` | https://academy.openai.com/public/certificate/mpfnob41w5 |
| 4 | Supervised Machine Learning (Regression and Classification) | DeepLearning.AI · Stanford · Coursera | July 29, 2026 | `ML-1.jpeg` | none |
| 5 | Google AI Professional Certificate | Google · Coursera | July 15, 2026 | `Khubaib Nazeer - Google AI.jpeg` | https://coursera.org/verify/professional-cert/M6QQFIEAX05Y |

**Other content (`content/`, not shown on the site):** `profile.md` (bio draft), `other-repos.md` (profile README repo, academic CS resource WIP, FicalDemo — links unfilled).

## 10. Quick-win priorities (for the upgrade)

1. Make the WebGL scene render on demand, pause it off-screen, merge or instance its meshes, and drop real-time shadows. Or replace it with a lighter, purpose-built cinematic hero.
2. Move cert discovery off the critical path (no top-level await; use a static manifest JSON instead of probing; lazy thumbnails).
3. Introduce a build step (Vite) for tree-shaken Three, hashed filenames, and a `vercel.json` with immutable cache headers.
4. Re-encode posters and certs to responsive WebP/AVIF with width/height. Delete unused assets, dead JS/CSS, and the stale `#education` styles.
5. Fix the meta/canonical/sitemap/robots domain, the "Six projects" copy, and the README/AGENTS docs.
6. Accessibility: a visible Skip-intro, focus traps for modals, real `<button>`s, visible focus rings, reduced-motion for Lenis, a skip link, and no inert-trapped project cards.
