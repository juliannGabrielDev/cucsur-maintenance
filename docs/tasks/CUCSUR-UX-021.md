# CUCSUR-UX-021 · Require a service description

**Ready** · Client engineering · [Board](UX_REMEDIATION.md) · [UX-012](../audits/CUCSUR-UX-015.md#session-05-evidence)

## Baseline

All four roles use the service forms. At c58f362 both CreateServiceSchema (web) and CreateReportSchema (mobile) accepted an omitted description, an empty string, two spaces and a valid description with otherwise valid service fields. CreateReportDto requires a nonempty string. Its decorators alone do not guarantee rejection of whitespace. Treat whitespace as blank in the clients. Preserve the API contract.

## Delivery

1. Branch from current main as `fix/cucsur-ux-021-web-service-description`. Update [web schema](../../apps/web/app/schemas/reports.zod.ts), [service form](../../apps/web/app/components/reports/ServiceForm.vue) and related tests. Show an associated Spanish error such as “Describe el servicio que necesitas.” on blur or submit. Preserve other fields.
2. After integration use `fix/cucsur-ux-021-mobile-service-description` for the [native schema](../../apps/mobile/src/schemas/reports.zod.ts), [shared form](../../apps/mobile/src/components/reports/new-report-form.tsx) and tests. Remove the optional label. Verify on Android and iOS separately.
3. Keep fault validation, attachments, routing, authorization, API changes and post-submit redesign out of scope. CUCSUR-UX-034 owns confirmation and destination.

## Acceptance

- Exercise missing, empty, whitespace and valid descriptions in each schema. Expect an issue at description for the first three service cases. A valid fault remains valid and a fault without a description remains invalid.
- With all other fields valid, a blank submit sends zero creation requests, exposes the error to keyboard and assistive technology and preserves input. Correcting it clears the message. A valid submission creates exactly one service with the supplied description. Check each role wrapper for the shared behavior.
- Use synthetic records and disposable services. From root run `pnpm --filter reportes-web exec playwright test`, `pnpm --filter reportes-mobile exec tsc --noEmit`, targeted schema regressions and `git diff --check` as applicable. Record commands, versions, positive and negative evidence, device gaps and integration references in the board. Keep UX-012 open until all target checks pass.
