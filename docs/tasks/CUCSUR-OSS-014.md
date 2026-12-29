# CUCSUR-OSS-014 · Public release readiness audit

**License:** MIT (`LICENSE`, Copyright 2026 CUCSur Maintenance contributors).
**Goal:** Verify asset permissions, third-party notices, tracked files, development fixtures, and clean-clone setup before making the repository public.

## Tracked asset & fixture inventory

Audited on branch `chore/cucsur-oss-014-cleanup` (based on `main` at `38593c4`).

| Category | Tracked paths | Resolution / action | Status |
| --- | --- | --- | --- |
| Institutional marks | `apps/web/app/assets/images/udg-logo.webp`, `apps/web/app/assets/images/cucsur.webp` | Removed from repo (`Footer.vue` keeps project logo; `login.vue` uses `banner-1.webp`). | Done |
| Original project logos | `apps/api/logo.png`, `apps/web/logo.png`, `apps/mobile/logo.png`, `apps/web/app/assets/images/logo.png`, `apps/mobile/assets/images/logo.png`, `apps/web/public/mail-logo.png` | Created by the project authors; retained under repository MIT license. | Done |
| Third-party brand marks & starter assets | `apps/web/app/assets/images/microsoft-excel.svg`, `apps/mobile/assets/images/{react-logo*,expo-badge*,expo-logo,tutorial-web,logo-glow}.png`, `apps/mobile/assets/images/tabIcons/*` | Confirmed unused and removed from repo. | Done |
| 3D emojis | `apps/web/app/assets/images/emojis/*_3d.*` (12 files), `apps/mobile/assets/images/emojis/*_3d.*` (4 files) | Microsoft Fluent Emoji (MIT). Attributed in `THIRD_PARTY_NOTICES.md` and `credits.vue`. | Done |
| Avatar SVG packs | `apps/mobile/src/assets/avatar/{body,cat,glasses,head,item}/*.svg` | Humation (`https://github.com/humation-labs/humation`, MIT). Attributed in `THIRD_PARTY_NOTICES.md` and `credits.vue`. | Done |
| Bundled fonts | `apps/web/app/assets/fonts/alan-sans/AlanSans-*.ttf`, `apps/mobile/assets/fonts/alan-sans/AlanSans-*.ttf` | Alan Sans (SIL OFL). Attributed in `THIRD_PARTY_NOTICES.md` and `credits.vue`. | Done |
| Banner & header photography | `apps/web/app/assets/images/banner-1.webp`, `apps/web/app/assets/images/banners/banner-001.webp`–`banner-020.jpg`, `apps/web/app/assets/images/header-new-*.webp`, `apps/mobile/assets/images/header-new-*.webp` | Sourced from Unsplash (Unsplash License). Documented in `THIRD_PARTY_NOTICES.md` as excluded from MIT relicensing. | Done |
| Spreadsheet template | `apps/web/public/templates/CREAR_AREAS_PLANTILLA.xlsx` | Inspected with `exceljs`: 1 sheet (`Sheet1`), 1 header row (`["NOMBRE","ES PÚBLICO"]`), zero PII. | Done |
| Database seed | `apps/api/prisma/seed.ts` | Replaced real contributor/coordinator names (`Julian Gabriel`, `Gemma Alejandra`) with `Usuario Demo` and `Coordinador Demo`; remaining sample names are synthetic. | Done |

## Publication checklist

- [x] **Secrets & `.env` scan:** Zero real `.env` files, private keys, or secret token patterns tracked in Git (only `.env.template` files).
- [x] **Local machine paths cleanup:** Replaced `file:///home/juliann/...` links in 5 `notes/*.md` files with repo-relative paths.
- [x] **Unused template & institutional asset cleanup:** Removed `udg-logo.webp`, `cucsur.webp`, `microsoft-excel.svg`, `react-logo*.png`, `expo-badge*.png`, `expo-logo.png`, `tutorial-web.png`, `logo-glow.png`, and `tabIcons/*`.
- [x] **Third-party notices & env template:** Added `THIRD_PARTY_NOTICES.md`, updated `apps/web/app/pages/credits.vue`, and updated `apps/api/.env.template` with `CORS_ORIGINS`, `APP_WEB_URL`, `MAIL_PROVIDER`, `MAIL_FROM`, `SMTP_*`, and `RESEND_API_KEY`.
- [x] **Banner photography license review:** Confirmed Unsplash origin (Unsplash License) and documented in `THIRD_PARTY_NOTICES.md`.
- [x] **Clean-clone verification:** Maintainer verified clean-clone setup (`pnpm install --frozen-lockfile`, `pnpm build`, `pnpm test`, `pnpm --filter reportes-mobile exec tsc --noEmit`, and `pnpm test:e2e`). Task kept open pending **Bun** evaluation (package manager / test runner / runtime).
