# CUCSur Maintenance pilot decisions

## Registration and email delivery

Keep the current project name. Require a verified institutional mailbox for self-registration, including role invitations. The three domains currently used by the clients are `cucsur.udg.mx`, `alumnos.udg.mx` and `academicos.udg.mx`. The API checks the domain. Mailbox verification is implemented in the API and web (`CUCSUR-AUTH-009`, PR #8); production email transport remains a release blocker.

Public departments are freely selectable through `GET /api/departments/public/list`. A private department requires its `enrollmentCode` for membership. An `accessCode` is a separate invitation to a technician or department head role. Preserve expiry, maximum uses and head assignment rules.

Only active managers can administer role invitations or read invitation statistics. A department head invitation requires a bound department and has a one-use limit. A technician invitation is department-independent. During registration an applicant can validate the invitation code they received before signing in. See [CUCSUR-SEC-002](../tasks/CUCSUR-SEC-002.md#a01--invitation-administration).

Before enabling external registration, verify the email with a short-lived, single-use token. Rate-limit sends and retries. Do not grant login, consume an invitation or replace a head before verification. Revalidate the invitation and department at activation and commit activation atomically.

**Production email provider decision (A18):** Support both transports in `MailService`, selectable by environment variable:
- **Default:** institutional SMTP relay with `STARTTLS`/`TLS` and `SMTP AUTH` (when campus IT provides relay credentials or VM IP allowlisting).
- **Alternative:** Resend HTTPS API (selectable via environment configuration when using a verified domain/subdomain).
- Both options require setting `APP_WEB_URL` to the public HTTPS frontend origin and verifying `SPF`/`DKIM`/`DMARC` DNS records before pilot launch.
- **Pending follow-up (deferred by maintainer):** Campus IT has not yet confirmed whether they will provide an SMTP relay or DNS subdomain records. If neither is available, acquire a dedicated domain (e.g., via registrar or GitHub Student Developer Pack) and verify it in Resend before launch. Verification emails include an institutional HTML template with a plain-text fallback (`multipart/alternative` on SMTP; `html` + `text` on Resend).

**Mobile onboarding decision (A18):** Build registration and email verification UI in the mobile app (`apps/mobile`) before the pilot so users are not limited to web-only onboarding.

## Operational policies (A18 confirmed)

- **Service request evidence:** Keep evidence uploads restricted to **fault** reports only. Service requests do not collect photo attachments in web or mobile.
- **SLA timezone and calendar:** Pin the weekday hourly escalation job (`08:00–17:00`, Monday–Friday, 24 elapsed hours) explicitly to `America/Mexico_City`. No institutional holiday calendar is required for the pilot.
- **Cancellation of approved service requests:** Keep the current rule. Members may cancel only `PENDING_APPROVAL` reports; once a report is `APPROVED` (including direct-route service requests), only a manager may cancel it.
- **Unassigned members:** Keep the current routing rule. Reports created without a target department enter `APPROVED` at `LOW` priority.
- **Rejected reports:** Keep `REJECTED` as a final state. If a reporter needs to correct a rejected submission, they submit a new report.

## Closure and audit

Retain closed and cancelled reports, logs, history and evidence. Remove permanent deletion from operational interfaces. Define retention duration, evidence access and backup policy with campus IT.

**Requester confirmation (A18 decision — post-pilot):** Keep manager-only closure for the pilot. Defer requester resolution confirmation (where a requester confirms resolution or flags a remaining issue within two business days before manager closure) to a post-pilot phase.

## Urgent incidents (`CUCSUR-PROD-013`)

**Urgent workflow (A18 decision — post-pilot):** Keep the standard workflow and SLA for the pilot. Defer dedicated urgent/emergency incident handling (verified campus emergency contacts, non-24/7 disclaimer, separate risk flag, duty-manager acknowledgement and staffed escalation channel) until campus leadership approves staffed channels, acknowledgement deadlines and after-hours fallback.

## Hosting and distribution

Plan for one VM. Confirm OS, admin access, container policy, DNS, TLS, SMTP, backups and monitoring with IT before choosing deployment automation. Keep Expo multiplatform.

**Mobile pilot distribution (A18 confirmed):** Validate **Android first** (direct/internal pilot distribution), then **iOS**. App store distribution remains a separate decision.

**Open-source publication (`CUCSUR-OSS-014`):** MIT license is selected (`LICENSE`). Complete the publication audit checklist in [CUCSUR-OSS-014](../tasks/CUCSUR-OSS-014.md) (asset permissions, third-party notices, seed/template review, tracked-file scan and clean-clone verification) before making the repository public.
