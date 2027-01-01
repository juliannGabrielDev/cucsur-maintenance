# Pilot queue

Use Ready → Active → Review → Done. Track evidence by task ID. Limit the active column to one change per contributor. Follow the [task handoff](../DEVELOPMENT_STANDARDS.md#task-handoff) and [brief template](TEMPLATE.md). Linked boards own live status for their tasks.

| ID | Outcome | Acceptance |
| --- | --- | --- |
| CUCSUR-QA-001 | Reproducible baseline | Frozen install, peer report, API units, both builds and Expo startup captured on clean checkout |
| [CUCSUR-SEC-002](CUCSUR-SEC-002.md) | Review/Done · A01–A05, A08, A09 (+ residuals), A15, A16 merged | Own, headed, unrelated and reassigned resource cases tested through HTTP and Socket.IO |
| CUCSUR-CI-003 | Pull request checks | Clean runner reproduces baseline and fails on a broken assertion |
| CUCSUR-API-004 | Active · A06/A07 (PR #9) and A10/A12 (PR #10) merged | Disposable PostgreSQL proves both creation branches, deadlines and atomic history |
| CUCSUR-E2E-005 | Web journeys | Playwright completes both paths with isolated role sessions |
| [CUCSUR-MOB-006](#cucsur-mob-006-registration-and-email-verification) | Registration implemented locally · Device QA pending | [Type check](#mobile-type-check) passes before device verification. Four role journeys demonstrated against the same API |
| CUCSUR-OPS-007 | Recovery and capacity | Restore database and media, record measurements and draft server request |
| CUCSUR-REL-008 | Release candidate | Verify permissions, license, clean deployment, rollback and demo |
| CUCSUR-AUTH-009 | Week 1 · A02 merged (PR #8); prod SMTP pending | Local mail sink proves verification, expiry, replay denial and atomic invitation redemption; institutional SMTP relay or Resend still open |
| [CUCSUR-DEPS-010](CUCSUR-DEPS-010.md) | Triaged · 16 entries documented | Trace all 16 entries with pnpm why, migrate compatible parents, record blockers and rerun checks |
| [CUCSUR-AUDIT-011](CUCSUR-AUDIT-011.md) | Review · Functional and security audit documented | [Audit report](../audits/CUCSUR-AUDIT-011.md) with verification, release gates and prioritized remediation |
| CUCSUR-OPS-012 | After VM confirmation · CD | Manual staging gate, smoke checks, backup and verified rollback before production |
| CUCSUR-PROD-013 | Design · Urgent incidents | Campus signs off staffed channels, acknowledgement deadline and fallback before activation |
| [CUCSUR-OSS-014](CUCSUR-OSS-014.md) | Active · Publication checklist drafted | Confirm asset permissions, scan tracked files and validate setup from a clean clone |
| [CUCSUR-UX-015](CUCSUR-UX-015.md) | Done · Audit package integrated in #27 at `66639b5` | [Review results](CUCSUR-UX-015.md#publication-review) and [open remediation](UX_REMEDIATION.md) |
| CUCSUR-PROD-016 | Ready · Manager home definition | Agree on priority actions, metric definitions, data sources and mobile boundaries before implementation |
| CUCSUR-WEB-017 | Planned after PROD-016 · Manager home | Authorized counts match filtered queues. Loading and failures never look like zero work |
| CUCSUR-MOB-018 | Planned after PROD-016 · Manager home | Manager reaches approved daily actions on device and can recover from failed loading |
| [CUCSUR-DS-019](CUCSUR-DS-019.md) | Done · Merged in PR #71 at `86ac270` | Both design guides specify timing, focus, accessible messages and visual examples for field and form errors |
| [CUCSUR-UX-020](CUCSUR-UX-020.md) | Review · Both merged (PR #72, #73); device QA open | Verify first entry, correction, denied login and retry against the approved pattern per client |
| [CUCSUR-DOCS-043](../DEVELOPMENT_STANDARDS.md#task-handoff) | Done · Merged in PR #28 at `1f52b02` | Reuse a multi-slice brief, prepare one successor and require verified integration for closure |
| [CUCSUR-AUTH-044](CUCSUR-AUTH-044.md) | Review · Merged (PR #78 at `6755fe4`); device QA & live SMTP open | Require email verification (`pendingEmail` / hashed token) before replacing `User.email` in `PATCH /users/me/edit`, preserving institutional-domain checks and notifying the previous address |
| [CUCSUR-AUTH-045](CUCSUR-AUTH-045.md) | Review · Merged (PR #79 at `63adb3d`); live SMTP/Resend pending | Add `forgot-password` / `reset-password` API endpoints (SHA-256 single-use expiring tokens, non-enumerating async delivery, UTF-8 72-byte check, rate limit, `tokenVersion` revocation) plus Web and Mobile recovery UI (`WEB-001`, `MOB-001`) |
| [CUCSUR-MOB-046](CUCSUR-MOB-046.md) | Deferred · Post-pilot (AUTH-047 sliding 30-day refresh tokens cover session continuity) | Optional local privacy lock via `expo-local-authentication` + `expo-secure-store` (`requireAuthentication: true`) for shared/unattended devices; requires native dev build and device QA |
| [CUCSUR-AUTH-047](CUCSUR-AUTH-047.md) | Review · Slices 1 (#81), 2 (#82) & 3 (#83 at `80b71cb`) merged; device QA open | Replace 7-day JWT with 15-min access token + rotated hashed 30-day refresh tokens per device (`refresh_tokens` table, reuse detection, single-flight Web/Mobile interceptors) |
| CUCSUR-API-048 | Ready · Pluggable rate-limit store (defense / horizontal scaling) | Extract `RateLimitStore` interface from `InMemoryRateLimiter` with a multi-instance mock test demonstrating shared Redis-style counting without adding Redis to the single-VM pilot |
| [CUCSUR-WEB-049](CUCSUR-WEB-049.md) | Review · Extended settings modal implemented locally (`feat/cucsur-web-049-settings-modal`) | Replace compact navbar settings popover and provisional profile Push card with an extended `Modal.vue` panel covering theme, migrated Push notifications, active session management (`GET/DELETE /auth/sessions` + logout all), profile link, and future language slot |
| [CUCSUR-WEB-050](CUCSUR-WEB-050.md) | Review · Slice 1 Mobile implemented locally (`feat/cucsur-web-050-mobile-i18n`); device QA & Slice 2 Web pending | Typed `es-MX`/`en` dictionaries, persisted locale store, and active language switcher across Mobile (`settings.tsx`) and Web (`SettingsModal.vue`) |
| [CUCSUR-AUTH-051](CUCSUR-AUTH-051.md) | Ready · Brief drafted (`docs/cucsur-auth-051-brief`); Slices 1 (API) → 2 (Web) → 3 (Mobile) | Support uploading/replacing a real profile photo (normalized `512×512` WebP with size/pixel limits, EXIF stripping, authenticated delivery with versioned cache-busting, fallback to Humation avatar) across API, Web, and Mobile |
| [CUCSUR-MOB-052](CUCSUR-MOB-052.md) | Review · Merged in PR #86 at `aa22c35`; device QA open | Native `/settings` screen (`Cuenta y perfil`, `Preferencias`, `Notificaciones`, `Sesiones activas`, `Sesión`) using `SectionTitle`, `Box`, `Button`, `Tag`, persisted theme switcher, `x-refresh-token` current-session detection, revoke/`logoutAll`, and tappable home avatars |
| [CUCSUR-WEB-053](CUCSUR-WEB-053.md) | Done · Merged in PR #88 at `6d24669` | Fix mobile footer `Próximamente` overflow/overlap, replace mobile `SettingsModal` horizontal tabs with stacked mobile-style sections (preserving desktop rail), switch `AppNavbar` unread badge to inverse surface container tokens, and tighten title-to-subtitle vertical spacing across views |

For each active task record owner, scope, exclusions, dependencies, acceptance examples, commands, results and review findings. QA-001 excludes framework upgrades. Document failures as follow-up fixes before declaring the baseline green.

## UX follow-ups

The [UX remediation board](UX_REMEDIATION.md) tracks tasks 016–042, verification and integration. Start [CUCSUR-UX-021](CUCSUR-UX-021.md) after DOCS-043 integrates. Activate one outcome at a time. Preserve the separate pilot gates below.

## Audit remediation order

1. **Merged · CUCSUR-SEC-002.** A01, A03, A04, [A05](../audits/CUCSUR-SEC-002-A05.md#independent-review-of-the-timing-follow-up), A08, A09 (+ residuals `e76975e`, PR #7), A15, and A16 (`6dac116`, PR #6) are integrated into `main`.
2. **Merged (prod SMTP open) · CUCSUR-AUTH-009.** A02 API, local SMTP sink E2E, web `/auth/verify-email`, and updated registration flow are merged in `main` (`7e11d03`, PR #8). Production email provider (institutional SMTP relay or Resend) remains open.
3. **Active · CUCSUR-API-004 / CUCSUR-OPS-007 / CUCSUR-OPS-012.** A06/A07 (`aefb38e`, PR #9) and A10/A12 (`7616b7b`, PR #10) are merged in `main`. Remaining gate items: A14, retention, limits and deployment rehearsal.
4. **CUCSUR-QA-001 / CUCSUR-CI-003 / CUCSUR-DEPS-010 / CUCSUR-E2E-005 / CUCSUR-MOB-006.** Verify production web startup, clean-runner and dependency evidence, browser and device journeys, mobile reassignment and session isolation (A11, A13, A16, A17 and A19).
5. **CUCSUR-REL-008.** Reassess pilot exposure after the gates close. Follow the separate product and publication decisions for A18.

## Mobile type check

Make these fixes the first implementation slice of CUCSUR-MOB-006, before the Android/iOS role journeys. The acceptance command is `pnpm --filter reportes-mobile exec tsc --noEmit`. Require zero diagnostics, then rerun Android export and smoke-test inputs, theme styles and evidence preview on a device.

| Diagnostics | Locations | Remediation |
| --- | --- | --- |
| One CSS module declaration error | [Mobile entry](../../apps/mobile/src/app/index.tsx#L1) | Declare the stylesheet import for TypeScript and retain the existing Metro styling entry point. |
| Three incompatible React Native ref types | [Input](../../apps/mobile/src/components/forms/input.tsx#L124), [evidence preview](../../apps/mobile/src/components/reports/evidence-preview.tsx#L72), [blur target](../../apps/mobile/src/context/blur-target-context.tsx#L17) | Type the refs as native instances accepted by the installed component definitions. Verify input focus and the Android blur target. |
| Two references to the missing `NamedStyles` export | [Theme helper](../../apps/mobile/src/hooks/use-theme.ts#L42) | Use supported React Native style typing for the style factory and hook, preserving the inferred keys. |

## CUCSUR-MOB-006 registration and email verification

On the unauthenticated mobile stack, choose **Crear una cuenta**. Members enter their name and institutional email first, then choose an optional public department or private enrollment code. The **Soy Jefe de Área o parte del Personal de Mantenimiento** link opens staff code validation immediately. Staff confirm their role and any required specialties before entering their name and email. Back navigation follows the selected sequence. Text actions on both auth screens use the [ActionText component](../../apps/mobile/src/components/common/action-text.tsx) in the onSurface theme color. On Android and iOS, it measures each line with onTextLayout and draws a 1.5 dp underline near its lower edge. Use StyledText for inline emphasis inside ActionText. Check the wrapped staff link at default and enlarged font sizes in both themes. Both clients allow members to choose **Omitir** or clear a previous selection with **Sin carrera o área**. Omission sends neither departmentId nor enrollmentCode. Confirm the password in step three. Only staff invitations call `POST /auth/validate-code`. Changing the invitation clears its role and specialties. Technicians must choose at least one specialty. The server checks private enrollment codes at registration.

Registration leaves the session signed out. The email opens the existing HTTPS verification page. On narrow screens, successful verification offers `reportesmobile://auth` without the verification token. Users can also reopen the installed app manually. The login and pending screens both support resending. On the web error screen, the resend button takes priority over the text link to login.

Run `pnpm --filter reportes-mobile exec node --test tests/registration.test.mjs` with Node 24+ and the mobile type check above. On a device, exercise each branch, invalid and expired invitations, mismatched passwords, resending, expired and replayed email links, app return and login. Confirm that editing a validated invitation requires validation again. No production mail or live accounts are needed for local testing with a mail sink.
