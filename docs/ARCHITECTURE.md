# Architecture and data

Nuxt PWA and Expo clients call NestJS under /api. Nest owns validation, permissions and PostgreSQL writes through Prisma. It also provides scheduled escalation, WebSocket notifications and Web Push.

The [schema](../apps/api/prisma/schema.prisma) owns field definitions. User membership and leadership link to Department independently. Report links creator, department and assignee. ReportStatusHistory records transitions and WorkLog captures technician activity. AccessCode supports onboarding. Notification and PushSubscription separate stored events from delivery.

Report creation commits managed evidence, report state and initial history together. PostgreSQL stores normalized image bytes alongside report records. Clients request media through an authenticated report-scoped endpoint. See [ADR 002](adr/002-private-report-evidence.md) for retention, recovery and legacy records. Check client schemas against HTTP payloads before extracting shared types.
