# Khubaib Nazeer — Portfolio

Source for [khubaibnazeer.me](https://khubaibnazeer.me): the portfolio of Khubaib Nazeer, a full-stack engineer based in Lahore, Pakistan, who co-built [Oxyn UI](https://oxynui.com).

## Stack

- Next.js (App Router) + TypeScript, fully static (SSG) — every word is server-rendered HTML.
- GSAP + ScrollTrigger for scroll-scrubbed motion, Lenis for smooth scrolling (one GSAP ticker drives both).
- [ogl](https://github.com/oframe/ogl) for the WebGL project carousel.
- Fonts are self-hosted with `next/font/local` (Anton, Inter Tight, Instrument Serif, JetBrains Mono).

## Sections

1. **Intro** — the name rises and splits, a line portrait draws itself in the gap, the photo wipes in and morphs into the hero portrait (`components/Loader.tsx`). Skipped for `prefers-reduced-motion`.
2. **Hero** — `components/Hero.tsx`.
3. **Selected work** — `components/FlexCarousel.tsx`, a fork of the React Bits Flex Carousel (liquid preset, default lens) whose cards are live video textures. Hover a card to pop it up with its demo, live site and GitHub links. Touch, no-WebGL and reduced-motion visitors get a flat snap carousel built from the same server-rendered `<article>` list (`components/Work.tsx`).
4. **Capabilities** — tool tiles riding two opposite waves around four animated cards (`components/Capabilities.tsx`).
5. **Certificates** — depth carousel with verify links (`components/Certificates.tsx`).
6. **Contact** — email, profiles and a form that prepares a Gmail draft (`components/Connect.tsx`, `components/ContactForm.tsx`).

## Editing content

All copy, links, projects, certificates and skills live in **`lib/content.ts`**. Media lives in `public/media/`:

- `public/media/projects/<slug>/poster.webp`, `loop.mp4` (short muted loop, H.264, faststart), `demo.mp4` (full demo).
- `public/media/certificates/cert-N.webp`
- `public/media/profile/portrait.webp`

To add a project: drop its three media files in `public/media/projects/<slug>/` and add an entry to `projects` in `lib/content.ts`.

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
