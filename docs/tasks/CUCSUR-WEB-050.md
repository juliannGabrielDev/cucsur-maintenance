# CUCSUR-WEB-050 · Bilingual Spanish/English i18n (Mobile + Web)

## Status and ownership

- Owner and reviewer — Mobile (`cucsur-mobile`), Web (`cucsur-web`).
- Live status — [Pilot queue](README.md) (`Review` — Slice 1 Mobile implemented locally on `feat/cucsur-web-050-mobile-i18n`; device QA and Slice 2 Web pending).
- Priority and reason — Usability & accessibility follow-up after `CUCSUR-WEB-049` (PR #85 at `3c760da`) and `CUCSUR-MOB-052` (PR #86 at `aa22c35`). Wires the `Idioma` slot already prepared in both Settings surfaces (`Español (México)` active, `English · Próximamente`) so users can switch between Spanish (`es-MX`, default) and English (`en`) with persistent preference.

## Current behavior

At `aa22c35` (`main`):
- All user-facing copy in `apps/mobile` and `apps/web` is hardcoded in Spanish (`es-MX`).
- No i18n or localization library is currently installed in `apps/mobile/package.json` or `apps/web/package.json`.
- `apps/mobile/src/components/screens/settings.tsx` displays `Español (México)` active and `English · Próximamente` disabled under **Preferencias → Idioma**.
- `apps/web/app/components/shared/SettingsModal.vue` displays `Español (México)` active and `English` disabled (`Próximamente`) under **General → Idioma**.
- `apps/mobile/src/stores/use-theme-store.ts` already establishes a clean persisted-preference pattern using `zustand` + `expo-secure-store` (zero extra native rebuilds).

## Expected behavior

1. **Supported locales:** `es-MX` (default) and `en`. Always keep `es-MX` as the fallback when a key is missing or storage is unavailable.
2. **Persistence:**
   - **Mobile:** Store `locale` in `expo-secure-store` (new `use-locale-store.ts`, restored on startup in `apps/mobile/src/app/_layout.tsx`), following the same pattern as `use-theme-store.ts`.
   - **Web:** Store `locale` in a cookie (`sameSite: 'lax'`, 30-day `maxAge`) so SSR renders the chosen language consistently.
3. **Settings UI activation:**
   - Enable switching between **Español (México)** and **English** in `apps/mobile/src/components/screens/settings.tsx` (clickable `<Box>` or `<Tag>` options, consistent with the Soft Neo-Brutalist hierarchy) and `apps/web/app/components/shared/SettingsModal.vue`.
   - Date formatting (`Intl.DateTimeFormat`) uses the active locale (`es-MX` or `en-US`).
4. **Domain & API boundary:**
   - Translate client UI labels, navigation, settings, profile, auth screens, empty/error states, and status/role/category display labels.
   - Keep **API routes, enum codes, database values, and user-submitted report content** unchanged.
   - Keep **academic deliverables** in Spanish per `AGENTS.md`.
5. **Typed dictionaries (zero native rebuilds recommended for Slice 1):**
   - Prefer lightweight strongly typed TS dictionaries (`es-MX` source of truth, `en` checked to satisfy the exact same key shape at compile time) and a tiny `useT()` hook/helper with `{param}` interpolation, so `tsc --noEmit` catches missing translations without adding heavy native dependencies.

## Scope

- **Slice 1 · Mobile (`apps/mobile`):**
  - Modular domain folders `src/i18n/es-MX/*.ts` and `src/i18n/en/*.ts` (`common`, `nav`, `domain`, `settings`, `profile`, `notifications`, `auth`, `ui`, `reports`, `homes`, `entities`, `index`) + `src/i18n/types.ts` and `src/i18n/index.ts` (typed dictionaries + pure `translate(locale, key, params)` helper, mirroring planned Web folder structure).
  - `src/stores/use-locale-store.ts` (Zustand + `expo-secure-store`, restored in `_layout.tsx`).
  - `src/hooks/use-t.ts` (convenience hook returning `{ t, locale, intlLocale, setLocale }`).
  - Wire **Preferencias → Idioma** in `src/components/screens/settings.tsx` (no redundant helper caption).
  - Translate core & operational mobile surfaces: `Settings`, `My Profile`, `Notifications Inbox` & card, `TopAppBar`, all 4 tab layouts, `Auth` (login/register/forgot-password), `+not-found`, `ErrorState`, `NetworkStatusBanner`, shared UI (`FilterDrawerBar`, `Select`, `PasswordInput`, `AlertProvider`, `AvatarEditor`), all report screens & sheets (`ReportCard`, `NewReportForm`, `ReportDetails`, `ReportDetailsScreen`, `EvidencePreview`, `AssignTechnicianSheet`, `PrioritySheet`, `AddWorkLogSheet`, `TransitionSheet`, `ManagerReportHistoryScreen`), all 4 role home/queue screens (`Member`, `Head`, `Technician`, `Manager`), `Users`, `Departments`, and shared `utils/labels.ts` helpers.
  - Update `formatSessionDate` (`src/utils/settings.ts`), `formatJoinDate`, `formatCreatedDate`, and `formatReportDate` (`src/lib/utils.ts`) to accept an optional `locale` parameter defaulting to `'es-MX'`.
  - Add unit tests in `apps/mobile/tests/i18n.test.mjs` verifying key parity, non-empty values, placeholder parity between `es-MX` and `en`, interpolation, fallback behavior, `isValidLocale`, `getIntlLocale`, and `formatSessionDate`.
- **Slice 2 · Web (`apps/web`):**
  - Reuse shared message key structure with cookie-backed SSR-safe locale state (`useLocale` / Pinia or composable).
  - Enable `English` in `SettingsModal.vue` and translate core web navigation, settings, auth, and shared labels.

## Out of scope

- Translating backend/API error payloads (continue handling status codes client-side where already mapped, or add a future API `Accept-Language` task if needed).
- Translating user-authored report descriptions, comments, or department names.
- Adding RTL languages or locales beyond `es-MX` and `en`.
- Adding native Expo dependencies requiring a dev-client rebuild (`expo-localization` is optional later if OS-locale auto-detection is desired).

## Dependencies

- `CUCSUR-WEB-049` merged (`3c760da`).
- `CUCSUR-MOB-052` merged (`aa22c35`).

## Affected files (Slice 1 · Mobile)

- `apps/mobile/src/i18n/types.ts`, `apps/mobile/src/i18n/index.ts` (new)
- `apps/mobile/src/i18n/es-MX/{common,nav,domain,settings,profile,notifications,auth,ui,reports,homes,entities,index}.ts` (new)
- `apps/mobile/src/i18n/en/{common,nav,domain,settings,profile,notifications,auth,ui,reports,homes,entities,index}.ts` (new)
- `apps/mobile/src/stores/use-locale-store.ts` (new)
- `apps/mobile/src/hooks/use-t.ts` (new)
- `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/+not-found.tsx`
- `apps/mobile/src/app/{auth,register,forgot-password}.tsx`
- `apps/mobile/src/app/(member)/(tabs)/{_layout,index}.tsx`
- `apps/mobile/src/app/(head)/(tabs)/{_layout,index,my-department,users}.tsx`
- `apps/mobile/src/app/(technician)/(tabs)/{_layout,index,history}.tsx`
- `apps/mobile/src/app/(manager)/(tabs)/{_layout,index,faults,services,departments,users}.tsx`
- `apps/mobile/src/context/alert-context.tsx`
- `apps/mobile/src/components/common/{error-state,network-status-banner,filter-drawer-bar}.tsx`
- `apps/mobile/src/components/forms/{password-input,select}.tsx`
- `apps/mobile/src/components/ui/{top-app-bar,avatar-editor}.tsx`
- `apps/mobile/src/components/notifications/notification-card.tsx`
- `apps/mobile/src/components/screens/{settings,my-profile,notifications-inbox}.tsx`
- `apps/mobile/src/components/reports/{report-card,new-report-form,report-details.screen,report-details,evidence-preview,assign-technician-sheet,priority-sheet,add-work-log-sheet,report-transition-sheet,manager-report-history.screen}.tsx`
- `apps/mobile/src/components/users/{user-card,user-details.screen,user-details}.tsx`
- `apps/mobile/src/components/departments/{department-card,department-details.screen,department-details}.tsx`
- `apps/mobile/src/lib/utils.ts`, `apps/mobile/src/utils/{settings,labels}.ts`
- `apps/mobile/tests/i18n.test.mjs` (new)
- `docs/tasks/CUCSUR-WEB-050.md`, `docs/tasks/README.md`, `docs/HANDOFF.md`

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · Mobile i18n | `feat/cucsur-web-050-mobile-i18n` | Typed `es-MX`/`en` dictionaries, `use-locale-store`, `use-t`, Settings language toggle, core screens & labels translated, unit tests | `CUCSUR-MOB-052` merged (`aa22c35`) |
| Slice 2 · Web i18n | `feat/cucsur-web-050-web-i18n` | Cookie-backed SSR locale state, `SettingsModal` language toggle enabled, core web screens & labels translated, Playwright test | Slice 1 |

## Acceptance criteria

- [ ] Given a fresh install (no saved preference), the app opens in `es-MX` with all existing Spanish copy intact.
- [ ] Given a user selects `English` in **Settings → Preferences → Language**, the UI updates immediately without restart and persists across app reloads.
- [ ] Switching back to `Español (México)` immediately restores Spanish copy and `es-MX` date formatting.
- [ ] Every key present in `es-MX` exists in `en` (enforced by TypeScript and `apps/mobile/tests/i18n.test.mjs`).
- [ ] Report enum values, API requests, and user-submitted text remain untouched.
- [ ] `pnpm --filter reportes-mobile exec tsc --noEmit` exits 0 and all mobile unit tests pass.

## Regression tests

- `pnpm --filter reportes-mobile exec tsc --noEmit`
- `pnpm --filter reportes-mobile exec node --test tests/*.test.mjs`
- `git -c core.whitespace=cr-at-eol diff --check`
- Manual device/emulator check: toggle `es-MX` ↔ `en`, verify Settings, Profile, Notifications, Auth, and Home labels update cleanly without layout overflow/truncation on narrow screens.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · Mobile i18n | `feat/cucsur-web-050-mobile-i18n` (uncommitted, based on `aa22c35`) | `pnpm --filter reportes-mobile exec tsc --noEmit && pnpm --filter reportes-mobile exec node --test tests/*.test.mjs && git -c core.whitespace=cr-at-eol diff --check` | `tsc --noEmit`: exit 0 (0 diagnostics). Unit tests: **72/72 passed, 0 failed** (including 4 tests in `tests/i18n.test.mjs` validating all modular `es-MX/` + `en/` folders for key parity, placeholder parity, non-empty values, `isValidLocale`, `getIntlLocale`, `translate`, and `formatSessionDate`). Diff whitespace check: clean. Gaps: Android/iOS device/emulator visual QA pending; optional Block 5 (pure helper/Zod validation strings such as `auth-error.ts`, `report-guidance.ts`, `report-form.ts`, `report-access-error.ts`, `work-log.ts`, `reassignment.ts`, `schemas/*.zod.ts`, and suggested report `constants/subjects.ts`) remains Spanish by default; Slice 2 (Web folders `es-MX/` + `en/`) not started. | Pending |

## Pending analysis & terminology notes

### Block 5 · Pure helpers, Zod validation messages, and suggested subjects (pending analysis)

Deferred until review so existing Node unit tests stay untouched and payload behavior stays explicit:
- Pure helpers with Spanish default messages: `apps/mobile/src/utils/{auth-error,report-form,report-access-error,report-guidance,work-log,reassignment}.ts`.
- Zod schema validation messages: `apps/mobile/src/schemas/{auth,reports,users,departments}.zod.ts`.
- Suggested report subjects: `apps/mobile/src/constants/subjects.ts` (decide whether subjects remain canonical Spanish values sent to the API or map display labels separately).

### Terminology discrepancy: `department(s)` vs `Área` / `Áreas`

- Internally (API routes, Prisma models, TypeScript types, i18n key namespaces like `departments.*`), the concept is named **`department` / `departments`**.
- In the UI, users generally see **`Área` / `Áreas`** (English: `Area` / `Areas`), but a few Spanish strings still mix **`departamento` / `departamentos`** (e.g., `Sin Departamento`, `No se pudieron cargar tus departamentos`, `Administra tu departamento`, `Sin departamentos`, `No hay departamentos registrados aún.`), and the English role label uses `Department Head`.
- **Decision pending:** standardize user-facing Spanish/English copy (`Área` / `Area` vs `Departamento` / `Department`) across Mobile and Web while keeping API routes, DB schema, and internal code identifiers stable unless a separate refactor is approved.

## Follow-up tasks

- **Slice 2 · Web i18n** (reuse this brief and modular `es-MX/` + `en/` folder layout after Slice 1 merges).
- **Block 5 & terminology alignment** (analyze before editing pure helpers, Zod messages, `subjects.ts`, and `Área`/`Departamento` copy).
- **`CUCSUR-AUTH-051`** · Real profile photo upload (API + Web + Mobile).
- **`CUCSUR-API-048`** · Pluggable `RateLimitStore` interface + multi-instance test.
