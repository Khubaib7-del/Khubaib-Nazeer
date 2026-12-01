---
name: quality-gate
description: Use before finishing any PR on this portfolio: build, lint, type-check, Playwright screenshots, axe accessibility, Lighthouse and the visual-polish checklist.
---
# Quality gate (run before every PR)

1. `npm run lint && npm run typecheck && npm run build` pass with zero errors.
2. Playwright: `npm run test:e2e` captures `/`, one `/work/[slug]`, `/vault/login` at 1440x900 and 390x844, plus a `reducedMotion:'reduce'` run. Save to `docs/cinematic/screenshots/<pr>/`. Look at the screenshots yourself: no overlapping text, no clipped headings, no invisible content at rest, no horizontal scroll on mobile, contrast readable.
3. `@axe-core/playwright`: zero serious/critical violations.
4. Lighthouse (mobile + desktop) on the preview or `next start`: targets in PLAN.md §8. Record numbers in `docs/cinematic/QA.md`.
5. Keyboard pass: Tab through the whole page; every control visible on focus; dialogs trap focus; Escape closes.
6. Polish checklist: consistent spacing scale; type sizes from tokens; no default browser controls left unstyled (select, file input, scrollbar in vault); hover AND focus states on every interactive element; no layout shift when fonts/images load; favicon/OG correct.
7. PR description: what changed, screenshots, metrics, known gaps, and any step the owner must do (env vars, uploads).
