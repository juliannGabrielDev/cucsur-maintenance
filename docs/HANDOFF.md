# Next session

CUCSUR-WEB-050 · [Bilingual Spanish/English i18n (Mobile + Web)](tasks/CUCSUR-WEB-050.md) (`Review` — Slice 1 Mobile implemented locally on `feat/cucsur-web-050-mobile-i18n` from `aa22c35` with modular `es-MX/` + `en/` folders covering core, shared UI, reports, role homes/queues, users, and departments; Android/iOS device QA pending; `tsc --noEmit` exit 0, 72/72 mobile unit tests passed).

Previous task: CUCSUR-MOB-052 · [Settings screen (mobile)](tasks/CUCSUR-MOB-052.md) (`Review` — merged in PR #86 at `aa22c35`; physical Android/iOS device QA pending).

Recommended next task: Review/merge **`CUCSUR-WEB-050` Slice 1**, then implement **`CUCSUR-WEB-050` Slice 2 · Web i18n** on `feat/cucsur-web-050-web-i18n`.

Queued follow-ups:
- **`CUCSUR-WEB-050` Slice 2** (Web i18n using modular `es-MX/` + `en/` folders, after Slice 1 merges).
- **`CUCSUR-WEB-050` pending analysis** (Block 5 pure helpers/Zod/`subjects.ts` + `department` vs `Área`/`Áreas` UI terminology alignment).
- **`CUCSUR-AUTH-051`** (`Planned`) — Real profile photo upload (API + Web + Mobile).
- **`CUCSUR-API-048`** (`Ready`) — Extract `RateLimitStore` interface from `InMemoryRateLimiter` + multi-instance mock test.
- Remaining pilot release gates (`CUCSUR-AUTH-009` production SMTP/Resend relay, `CUCSUR-OPS-007`, `CUCSUR-REL-008`).

## Fresh chat prompt

    Read AGENTS.md and check Git on main. After Slice 1 of docs/tasks/CUCSUR-WEB-050.md is merged, implement Slice 2 (Web bilingual es-MX/en i18n: cookie-backed SSR locale state, enable English in apps/web/app/components/shared/SettingsModal.vue, translate core web navigation/settings/auth/shared labels, and add Playwright verification) on feat/cucsur-web-050-web-i18n.
    Do not touch unrelated edits (apps/mobile/src/uniwind-types.d.ts).
