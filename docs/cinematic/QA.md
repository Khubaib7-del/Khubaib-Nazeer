# Cinematic QA

## PR 1 Foundation · 2026-12-01

- `npm run lint`, `npm run typecheck`, and `npm run build` passed.
- Production Chrome with Playwright passed at 1440×900 desktop, 390×844 mobile and 1440×900 reduced motion. Axe reported zero serious or critical violations. Verified the keyboard skip link and visible navigation, all 10 public projects (Oxyn UI first), five certificates, draft exclusion, media loading, and no horizontal overflow or page errors.
- Reviewed the viewport screenshots and the full-page layout for all three profiles. [Desktop](screenshots/pr-01/desktop.png) · [Mobile](screenshots/pr-01/mobile.png) · [Reduced motion](screenshots/pr-01/reduced-motion.png)
- Lighthouse 13.6 on local production output. The mobile repeat ran in isolation. An earlier mobile run with Playwright and Lighthouse overlapping scored 76.

| Profile | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 86 | 100 | 100 | 100 | 0.84 s | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.25 s | 0 |

- Lighthouse identified the hero H1 as the mobile LCP element. Script transfer in the Lighthouse network report was about 140 KiB. Mobile TBT was 552 ms on the isolated run. INP needs interaction or field data and remains open.
- Work case study and Vault login routes are scoped to PRs 5 and 8. No route screenshots for those pages in PR 1. Contact uses a mail link until PR 7.
- The original `portrait.webp` was absent from the kit and workspace. The owner supplied a JPEG in the repository root. The About phase needs the requested WebP.
