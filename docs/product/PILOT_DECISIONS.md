# CUCSur Maintenance pilot decisions

## Registration

Keep the current project name. Require a verified institutional mailbox for self-registration, including role invitations. The three domains currently used by the clients are cucsur.udg.mx, alumnos.udg.mx and academicos.udg.mx. The API checks the domain. Mailbox verification remains a release blocker.

Public departments are freely selectable through GET /api/departments/public/list. A private department requires its enrollmentCode for membership. An accessCode is a separate invitation to a technician or department head role. Preserve expiry, maximum uses and head assignment rules.

Only active managers can administer role invitations or read invitation statistics. A department head invitation requires a bound department and has a one-use limit. A technician invitation is department-independent. During registration an applicant can validate the invitation code they received before signing in. See [CUCSUR-SEC-002](../tasks/CUCSUR-SEC-002.md#a01--invitation-administration).

Before enabling external registration, verify the email with a short-lived, single-use token. Rate-limit sends and retries. Do not grant login, consume an invitation or replace a head before verification. Revalidate the invitation and department at activation and commit activation atomically. Test expired links, replay, concurrent redemption and the two client entry points with a local mail sink. Confirm SMTP availability with IT.

## Closure and audit

Retain closed and cancelled reports, logs, history and evidence. Remove permanent deletion from operational interfaces. Define retention duration, evidence access and backup policy with campus IT.

Proposed for discussion: technicians mark work resolved. The requester can confirm or describe a remaining issue. General Services retains final closure authority, records the decision and can reopen unresolved work. After two business days without a response, allow a documented manager review. Silence does not imply satisfaction. Measure disputed closures and response delay. The current manager-only close action remains in place.

## Urgent incidents

Proposed, pending campus approval. Show verified campus emergency contacts and explain that submission does not guarantee immediate response. Provide a separate risk flag with location and description. Notify the duty manager immediately, track acknowledgement and record triage decisions. Escalate unacknowledged incidents through an agreed staffed channel. Never promise round-the-clock coverage without staffing. Exercise duplicate, mistaken and after-hours reports before enabling this path.

Keep today's SLA unchanged pending confirmation of timezone and business calendar.

## Hosting and distribution

Plan for one VM. Confirm OS, admin access, container policy, DNS, TLS, SMTP, backups and monitoring with IT before choosing deployment automation. Keep Expo multiplatform. Validate Android first as a proposed pilot sequence, then iOS. Distribution through stores is a separate decision.
