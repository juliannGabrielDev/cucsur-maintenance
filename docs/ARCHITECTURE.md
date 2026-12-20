# Architecture and data

Nuxt PWA and Expo clients call NestJS under /api. Nest owns validation, permissions and PostgreSQL writes through Prisma. It also provides scheduled escalation, WebSocket notifications and Web Push.

The [schema](../apps/api/prisma/schema.prisma) owns field definitions. User membership and leadership link to Department independently. Report links creator, department and assignee. ReportStatusHistory records transitions and WorkLog captures technician activity. AccessCode supports onboarding. Notification and PushSubscription separate stored events from delivery.

Verify that report changes and their history persist atomically. Evidence files live outside PostgreSQL under apps/api/uploads/files. Recover both stores together. Check client schemas against HTTP payloads before extracting shared types.
