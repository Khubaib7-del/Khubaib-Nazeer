# AGENTS.md: Khubaib Nazeer portfolio (cinematic rebuild)

This replaces the old content-only guide. The site is being rebuilt as a cinematic Next.js portfolio. The old "do not refactor" rule no longer applies on the `cinematic` branch.

## Source of truth
- `docs/cinematic/PLAN.md`: what to build, section by section, phases, env vars, gates. Follow it.
- `docs/cinematic/RESEARCH.md`: references, techniques, GLSL and code snippets.
- `docs/cinematic/AUDIT.md`: how the old static site worked and its problems (content inventory in §9).

## Skills (load the matching one before working)
- `.agents/skills/cinematic-motion/SKILL.md`: animation, scroll, cursor, transitions.
- `.agents/skills/webgl-corridor/SKILL.md`: Three.js / R3F work.
- `.agents/skills/vault-admin/SKILL.md`: admin, content schema, Blob, auth, contact/Resend, env setup.
- `.agents/skills/quality-gate/SKILL.md`: run before finishing every PR.

## Working rules
- Work on branch `cinematic`, one PR per phase in PLAN.md §10, each PR targeting `cinematic` (not `main`). Do not push to `main`. Keep moving phase to phase; the owner tests at the end.
- Never invent facts about Khubaib (roles, numbers, clients, employers). Use `TODO(khubaib)`.
- Never commit secrets. Env vars go in `.env.example` (names only) and `docs/cinematic/SETUP.md`.
- Content lives in `content/default-content.json` + the Vault, not hard-coded in components.
- Commands: `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run test:e2e`, `npm run vault:hash`, `npm run vault:secret`, `npm run media:optimize`.
