---
name: vault-admin
description: Use for the hidden admin ("the Vault"), content.json schema, Vercel Blob storage, auth, the contact API with Resend, environment variables and setup docs.
---
# Vault, content and contact

Spec: `docs/cinematic/PLAN.md` §4.6 (Contact), §6 (Vault), §7 (env vars). Code references: `docs/cinematic/RESEARCH.md` §6.

## Security rules (never break)
- Secrets only in server code. Nothing secret behind `NEXT_PUBLIC_`.
- Password check server-side with bcrypt compare; JWT (jose) in httpOnly, Secure, SameSite=Strict cookie, 8h; `middleware.ts` guards `/vault/:path*` (except `/vault/login`) and `/api/vault/:path*`; every vault API route re-verifies.
- Rate-limit login (5/15min/IP) and contact (3/10min/IP). Use Upstash when env vars exist, otherwise an in-memory limiter with a console warning.
- All writes validated with the zod `ContentSchema`; reject unknown keys; sanitise markdown on render.
- `/vault*` is noindex (header + metadata) and excluded from sitemap. The hero asterisk trigger is obscurity only.
- Uploads: allow only image/webp|png|jpeg|avif, video/mp4|webm, application/pdf; size caps (images 8MB, video 60MB via client upload to Blob with signed token).

## Content
- Single source: `ContentSchema` in `src/content/schema.ts`; default data in `content/default-content.json` (committed). `getContent()` reads Blob `content.json` when `BLOB_READ_WRITE_TOKEN` exists, else the default. Cache with tag `content`; every vault save calls `revalidateTag('content')`.
- Projects have `status: 'published'|'draft'`; drafts never render publicly.
- Never invent facts about Khubaib (roles, metrics, clients). Unknowns become `TODO(khubaib)` strings that the vault highlights.

## Contact
- `/api/contact`: zod validation, honeypot `company` + time-trap `t` (drop silently), rate limit, Resend `emails.send` with `from: process.env.CONTACT_FROM`, `to: process.env.CONTACT_TO`, `replyTo: visitor`, idempotency key; also store the submission in Blob `submissions/` for the Vault inbox. Return clear JSON errors.
- Works with `onboarding@resend.dev` as sender as long as the Resend account email equals `CONTACT_TO`.

## Setup docs
Maintain `docs/cinematic/SETUP.md` (click-by-click: Resend key, Blob store, Upstash, generating hash/secret with `npm run vault:hash` / `npm run vault:secret`, adding each env var in Vercel, redeploy) and `.env.example`. When a step needs the owner, stop and print exactly what to paste where.
