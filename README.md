# Khubaib Nazeer — Portfolio

Source for [khubaibnazeer.me](https://khubaibnazeer.me): the portfolio of Khubaib Nazeer, a full-stack engineer based in Lahore, Pakistan, who co-built [Oxyn UI](https://oxynui.com).

## Stack

- Next.js (App Router) + TypeScript, fully static (SSG) — every word is server-rendered HTML.
- GSAP + ScrollTrigger for scroll-scrubbed motion, Lenis for smooth scrolling (one GSAP ticker drives both).
- [ogl](https://github.com/oframe/ogl) for the WebGL project carousel.
- Fonts are self-hosted with `next/font/local` (Anton name subset, Inter Tight, Instrument Serif italic). The Capabilities hub name is pre-generated outlines (`lib/hubName.ts`), so no script font ships.

## Sections

1. **Intro** — the name rises and splits, a line portrait draws itself in the gap, the photo wipes in and morphs into the hero portrait (`components/Loader.tsx`). Skipped for `prefers-reduced-motion`.
2. **Hero** — `components/Hero.tsx`.
3. **Selected work** — `components/FlexCarousel.tsx`, a fork of the React Bits Flex Carousel (liquid preset, default lens) whose cards are live video textures. Hover a card to pop it up with its demo, live site and GitHub links. Touch, no-WebGL and reduced-motion visitors get a flat snap carousel built from the same server-rendered `<article>` list (`components/Work.tsx`).
4. **Capabilities** — a beam network of tool logos running into his name on desktop, orbiting rings on phones (`components/Capabilities.tsx`).
5. **Certificates** — depth carousel with verify links (`components/Certificates.tsx`).
6. **Contact** — email, profiles and a form that prepares a Gmail draft (`components/Connect.tsx`, `components/ContactForm.tsx`).

## Editing content

All copy, links, projects, certificates and skills live in **`lib/content.ts`**. Media lives in `public/media/`:

- `public/media/projects/<slug>/poster.webp` (+ `poster-640.webp`), `loop.mp4` (short muted loop, ≤960px wide, H.264 CRF ~28, no audio, faststart), `demo.mp4` (full demo, ≤1280px, H.264, faststart).
- `public/media/certificates/cert-N.webp`
- `public/media/profile/portrait.webp`

To add a project: drop its three media files in `public/media/projects/<slug>/` and add an entry to `projects` in `lib/content.ts`.

## Performance notes

- One animation loop: Lenis, ScrollTrigger and the WebGL carousel all run on `gsap.ticker`; the carousel only renders while it is on screen, at a device pixel ratio of at most 1.5, and its chunk (with ogl) loads after first paint.
- Videos never preload; only the cards nearest the centre play (1 on phones), only while visible.
- SVG-refraction Liquid Glass runs on fine-pointer screens ≥ 768px; phones and tablets get the frosted fallback. Glass maps are encoded off the main thread and applied in one batch.
- Capabilities pulses repaint on their own layer and pause off screen; reduced motion stops every loop.

## SEO / GEO

- Canonical domain `https://khubaibnazeer.me` (`metadataBase` in `app/layout.tsx`).
- JSON-LD graph: `Person` (with `sameAs` GitHub, LinkedIn, X, Oxyn UI), `WebSite`, `ProfilePage`, `ItemList` of projects, `EducationalOccupationalCredential` certificates.
- `app/robots.ts` allows all crawlers including AI crawlers, `app/sitemap.ts`, `public/llms.txt`, OpenGraph/Twitter image, favicon set and web manifest.

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

## Credits

- Flex Carousel and Depth Carousel patterns from [React Bits](https://reactbits.dev) by David Haz (MIT + Commons Clause). See the header comments in `components/FlexCarousel.tsx` and `components/Certificates.tsx`.
- Tool icons from [Devicon](https://devicon.dev) (MIT).
