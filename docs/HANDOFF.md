# Next session

CUCSUR-WEB-053 · [Web UI polish (mobile footer, mobile settings layout, inverse badge, heading rhythm)](tasks/CUCSUR-WEB-053.md) (`Review` — implemented locally on `fix/cucsur-web-053-ui-polish` from `origin/main` at `d446b7d`; web build exit 0, 5/5 targeted Playwright tests passed, mobile/desktop light+dark screenshots visually inspected).

Previous task: CUCSUR-WEB-050 · [Bilingual Spanish/English i18n (Mobile + Web)](tasks/CUCSUR-WEB-050.md) (`Review` — **Slice 1 Mobile merged in PR #87 at `d446b7d`**; Android/iOS device QA pending; `tsc --noEmit` exit 0, 72/72 mobile unit tests passed).

Recommended next task: Review/merge **`CUCSUR-WEB-053`**, then resume **`CUCSUR-WEB-050` Slice 2 · Web i18n** on `feat/cucsur-web-050-web-i18n`.

Queued follow-ups:
- **`CUCSUR-WEB-050` Slice 2** (Web i18n using modular `es-MX/` + `en/` folders).
- **`CUCSUR-WEB-050` pending analysis** (Block 5 pure helpers/Zod/`subjects.ts` + `department` vs `Área`/`Áreas` UI terminology alignment).
- **`CUCSUR-AUTH-047` follow-up** (review active session limits evaluation documented in `docs/tasks/CUCSUR-AUTH-047.md`).
- **`CUCSUR-AUTH-051`** (`Planned`) — Real profile photo upload (API + Web + Mobile).
- **`CUCSUR-API-048`** (`Ready`) — Extract `RateLimitStore` interface from `InMemoryRateLimiter` + multi-instance mock test.
- Remaining pilot release gates (`CUCSUR-AUTH-009` production SMTP/Resend relay, `CUCSUR-OPS-007`, `CUCSUR-REL-008`).

## Fresh chat prompt

    Read AGENTS.md and check Git on main. After docs/tasks/CUCSUR-WEB-053.md is reviewed/merged, resume Slice 2 of docs/tasks/CUCSUR-WEB-050.md (Web bilingual es-MX/en i18n using modular es-MX/ and en/ folders matching Mobile, cookie-backed SSR locale state, enable English in apps/web/app/components/shared/SettingsModal.vue, translate core web navigation/settings/auth/shared labels, and add Playwright verification) on feat/cucsur-web-050-web-i18n.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
