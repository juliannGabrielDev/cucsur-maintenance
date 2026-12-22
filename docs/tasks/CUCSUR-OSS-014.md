# CUCSUR-OSS-014 · Public release readiness audit

**License:** MIT (`LICENSE`, Copyright 2026 CUCSur Maintenance contributors).
**Goal:** Verify asset permissions, third-party notices, tracked files, development fixtures, and clean-clone setup before making the repository public.

## Tracked asset & fixture inventory

Generated from `git ls-files` on branch `docs/a18-pilot-decisions` (base `main` at `4c727e9`).

| Category | Tracked paths | Required action before publication | Status |
| --- | --- | --- | --- |
| Institutional marks | `apps/web/app/assets/images/udg-logo.webp`, `apps/web/app/assets/images/cucsur.webp`, `apps/api/logo.png`, `apps/web/logo.png`, `apps/mobile/logo.png`, `apps/web/app/assets/images/logo.png`, `apps/mobile/assets/images/logo.png`, `apps/mobile/assets/images/logo-glow.png` | Confirm institutional permission for UdeG/CUCSur branding in a public MIT repo, or document trademark exclusions in `NOTICE`/`README.md`. | Open |
| Third-party brand marks | `apps/web/app/assets/images/microsoft-excel.svg`, `apps/mobile/assets/images/expo-*.png`, `apps/mobile/assets/images/react-logo*.png`, `apps/mobile/assets/expo.icon/Assets/*` | Verify redistribution rights or replace with generic/MIT-compatible icons (especially `microsoft-excel.svg` and unused Expo/React template assets). | Open |
| 3D emojis | `apps/web/app/assets/images/emojis/*_3d.*` (12 files), `apps/mobile/assets/images/emojis/*_3d.*` (4 files) | Confirm source license (e.g., Microsoft Fluent Emoji MIT) and add attribution in `THIRD_PARTY_NOTICES.md` if required. | Open |
| Banner & header photography | `apps/web/app/assets/images/banner-1.webp`, `apps/web/app/assets/images/banners/banner-001.webp`–`banner-020.jpg`, `apps/web/app/assets/images/header-new-fault.webp`, `apps/web/app/assets/images/header-new-services.webp`, `apps/mobile/assets/images/header-new-fault.webp`, `apps/mobile/assets/images/header-new-service.webp`, `apps/mobile/assets/images/tutorial-web.png` | Verify license/origin for every image; remove or replace any unverified stock photography. | Open |
| Avatar SVG packs & decorations | `apps/mobile/src/assets/avatar/{body,cat,glasses,head,item}/*.svg`, `apps/web/public/decoration/*.svg`, `apps/web/app/assets/images/figures/*.svg`, `apps/web/public/cursors/pointer.svg` | Confirm original authorship or compatible open license and document attribution. | Open |
| Bundled fonts | `apps/web/app/assets/fonts/alan-sans/AlanSans-*.ttf`, `apps/mobile/assets/fonts/alan-sans/AlanSans-*.ttf` | Confirm font license (e.g., SIL OFL) and include the license text alongside the font or in `THIRD_PARTY_NOTICES.md`. | Open |
| Spreadsheet template | `apps/web/public/templates/CREAR_AREAS_PLANTILLA.xlsx` | Inspect contents to confirm no real campus staff/student PII or internal-only codes are present. | Open |
| Database seed | `apps/api/prisma/seed.ts` | Uses synthetic `password123` and `@cucsur.udg.mx` sample accounts; review names (e.g., `Julian Gabriel`, `Gemma Alejandra`, `Dra. Patricia Flores`) to confirm none are real personal records and guard against accidental production execution. | Open |

## Publication checklist

- [ ] **Asset & trademark audit:** Resolve every `Open` row in the inventory table above and add `THIRD_PARTY_NOTICES.md` (plus trademark disclaimer if UdeG/CUCSur logos remain).
- [ ] **Secrets & PII scan:** Run a tracked-file and git-history scan for credentials, `.env` files, private keys, student/staff records, and internal IP/hostnames.
- [ ] **Unused template cleanup:** Remove unused starter assets (e.g., `react-logo*.png`, `expo-badge*.png`, `tabIcons/*` if unreferenced).
- [ ] **Clean-clone verification:** Clone into a fresh directory on Node 24, run `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm test`, `pnpm --filter reportes-mobile exec tsc --noEmit`, and `pnpm test:e2e` against disposable PostgreSQL 16.
- [ ] **Documentation check:** Verify `README.md`, `LICENSE`, `SECURITY.md`, and `.env.example` files are accurate and free of local machine paths or secrets.
