# CUCSUR-AUTH-051 · Real profile photo upload (API + Web + Mobile)

## Status and ownership

- Owner and reviewer — Fullstack (`cucsur-database`, `cucsur-api`, `cucsur-web`, `cucsur-mobile`); independent review by `cucsur-reviewer` and `cucsur-security` for upload/delivery checks.
- Live status — [Pilot queue](README.md) (`CUCSUR-AUTH-051`).
- Priority and reason — Medium / post-auth UX enhancement. Allows campus staff and members to identify each other with a real profile photo while keeping Humation avatars as the default and instant fallback.

## Related audit findings

- Follows the hardened image pipeline established for report evidence in `CUCSUR-SEC-002` (A03) inside `apps/api/src/modules/upload/upload.service.ts` and `apps/api/src/modules/upload/upload.controller.ts`.
- Aligns with the authenticated image delivery pattern on Web (`$api<Blob>` + `URL.createObjectURL`) and Mobile (`{ uri, headers: { Authorization } }` in `apps/mobile/src/services/api.ts`).
- Preserves existing JSON Humation avatar configuration (`User.avatar`) so users can switch back to their illustrated avatar at any time and existing records require no data backfill.

## Current behavior

- Revision: `main` at `c4cb60f`.
- `User.avatar` in `apps/api/prisma/schema.prisma` stores only a JSON Humation configuration (`UpdateAvatarDto`).
- `PATCH /users/me/avatar` updates that JSON value; there is no endpoint or storage model for real profile photo bytes.
- `UserAvatar.vue` (Web) and `Avatar` in `apps/mobile/src/components/common/avatar.tsx` (Mobile) render only SVG Humation layers, with largest UI size `2xl` (`152px`).

## Expected behavior

1. Authenticated users can upload or replace a real profile photo from their profile screen (Web and Mobile).
2. Both clients optimize the selected image before upload: square `1:1` crop/preview and single-step resize to `512×512` (WebP or JPEG depending on platform canvas/manipulator support, quality `0.82–0.85`).
3. The API validates, strips EXIF/GPS metadata, re-encodes to normalized `512×512` WebP (`sharp`), stores bytes outside the `users` row, and serves the photo through an authenticated endpoint with versioned cache-busting.
4. Users can remove their uploaded photo and immediately fall back to their existing Humation avatar.
5. Any invalid, oversized, corrupt, unsupported, or denied image fails gracefully with a localized inline error and keeps the current avatar unchanged.

## Contract and technical design

### 1. Database schema (Prisma / PostgreSQL)

Store image bytes in a dedicated table so normal `User` list/detail queries never load binary data:

```prisma
model UserAvatarPhoto {
  userId    String   @id
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  bytes     Bytes
  version   String   // e.g. randomUUID() or cuid rotated on every upload for cache-busting
  updatedAt DateTime @updatedAt

  @@map("user_avatar_photos")
}
```

On `User`, expose only the relation (`avatarPhoto UserAvatarPhoto?`), selecting `{ version: true }` where user payloads are built so API responses include a lightweight optional field:

```ts
avatarPhotoUrl?: string | null; // e.g. "/users/<userId>/avatar-photo?v=<version>" or null
```

`User.avatar` (Humation JSON) remains untouched and is always returned as the fallback.

### 2. Limits (shared constants)

| Layer | Rule | Value |
| --- | --- | --- |
| Client pre-decode guard | Reject before canvas/manipulator decode to prevent tab/RAM freeze | `≤ 15 MiB` raw input |
| Client output target | Square `1:1` crop + single-step resize | `512×512` px, quality `0.82–0.85` |
| Client minimum hint | Warn or reject tiny images | `< 128×128` px (optional UX warning; do not fail if server accepts) |
| API Multer limit | `memoryStorage()`, single file field `'file'` | `fileSize: 2 * 1024 * 1024` (2 MiB), `files: 1`, `fields: 0` |
| API `sharp` input guard | `limitInputPixels`, `failOn: 'warning'`, non-animated only (`(pages ?? 1) === 1`) | `16_000_000` pixels; formats `jpeg`, `png`, `webp` only (reject `svg`, `gif`, `heic`, etc.) |
| API normalized output | `.rotate()` (auto-orient + strip EXIF/GPS by default), `.resize(512, 512, { fit: 'cover', position: 'centre' })`, `.webp({ quality: 82 })` | `≤ 512 * 1024` bytes (512 KiB) |

### 3. API endpoints

All endpoints require `AuthGuard` (revalidates active user session).

| Method & path | Auth | Request | Response | Notes |
| --- | --- | --- | --- | --- |
| `PUT /users/me/avatar-photo` | `AuthGuard` (self) | `multipart/form-data`, field `file` | `200 OK` updated user summary (`{ avatarPhotoUrl, avatar, ... }`) | Upserts `UserAvatarPhoto` with a new `version`. Rejects empty/invalid/oversized files with `400`/`413`. |
| `DELETE /users/me/avatar-photo` | `AuthGuard` (self) | None | `200 OK` `{ avatarPhotoUrl: null }` (idempotent if none exists) | Deletes `UserAvatarPhoto`; `User.avatar` (Humation) becomes active again. |
| `GET /users/:id/avatar-photo` | `AuthGuard` (any active user) | Optional `?v=<version>` | `200 OK` `StreamableFile` (`image/webp`) or `404` | Headers: `X-Content-Type-Options: nosniff`, `Cache-Control: private, max-age=86400` when `v` matches current `version`, otherwise `private, no-store`. Verify target user exists. |

> **Security check:** Never accept SVG or animated images. Never store original filenames or client MIME types. Never serve photos without `X-Content-Type-Options: nosniff`. Re-check `AuthGuard` active account status on upload/delete/read.

### 4. Client delivery & caching

- **Web (`apps/web`):**
  - Extend `ApiUser` / `ApiUserSummary` with `avatarPhotoUrl?: string | null`.
  - Add a small authenticated avatar blob cache composable (e.g. `useAvatarPhoto`) that validates `avatarPhotoUrl` against `/^\/users\/[a-z0-9-]+\/avatar-photo(\?v=[a-f0-9-]+)?$/`, fetches via `$api<Blob>` with `redirect: 'error'`, creates a `blob:` URL cached in memory by full `avatarPhotoUrl`, deduplicates in-flight requests, and falls back to `HumationAvatar` on `404`/error/missing token.
  - Revoke old blob URLs on logout or when a user's `avatarPhotoUrl` version changes.
- **Mobile (`apps/mobile`):**
  - Extend `ApiUser` / `ApiUserSummary` with `avatarPhotoUrl?: string | null`.
  - Add `avatarPhotoSource(path, token)` in `apps/mobile/src/services/api.ts` mirroring `evidenceImageSource` (strict regex match + `Authorization: Bearer <token>` header).
  - Render `<Image>` (or `expo-image` if already installed) inside `Avatar` when `avatarPhotoUrl` is present and loads cleanly; fall back to the existing SVG Humation layers on error (`onError`) or when absent.

### 5. Client-side validation & edge cases

- Reject non-image files, SVG, and animated GIF before upload with a clear Spanish message (and i18n keys on Mobile).
- Guard raw file size (`≤ 15 MiB`) before decoding into `<canvas>` (Web) or `ImageManipulator` (Mobile).
- Handle corrupt/unreadable files (`img.onerror`, null `canvas.toBlob`, HEIC decode failure on Web Chromium) without crashing or losing the existing avatar.
- Handle camera/gallery permission denial and picker cancellation on Mobile cleanly.
- Provide square `1:1` framing:
  - **Mobile:** `ImagePicker` with `allowsEditing: true, aspect: [1, 1]` + `manipulateAsync` resize to `{ width: 512, height: 512 }`.
  - **Web:** square preview/center-crop (or lightweight pan/zoom crop box) rendered to a `512×512` `<canvas>`.
- Disable submit/upload actions while uploading to prevent duplicate requests; never swap the persisted avatar optimistically before `200 OK`.
- Provide an explicit **"Eliminar foto"** action to revert to the Humation avatar.

## Scope

- Prisma model `UserAvatarPhoto` + migration.
- API upload (`PUT`), delete (`DELETE`), authenticated delivery (`GET`) + `avatarPhotoUrl` in user selects (excluding binary bytes from list queries).
- Web client optimization utility, crop/preview UI in profile/avatar editor, authenticated blob cache, `UserAvatar.vue` photo + Humation fallback, Playwright tests.
- Mobile client optimization hook, `ImagePicker` 1:1 editing, `avatarPhotoSource`, `avatar.tsx` photo + Humation fallback, unit tests.

## Out of scope

- Replacing or removing Humation avatars (they remain default and fallback).
- External object storage (S3/R2/Cloudinary) — single-VM pilot uses PostgreSQL `Bytes`, consistent with `ReportEvidence`.
- Public unauthenticated CDN avatar URLs.
- Automatic face detection or AI background removal.
- Admin/Manager editing another user's profile photo.

## Dependencies

- `sharp` native binary working in the API environment (already a direct dependency of `apps/api`).
- No new packages required on API or Mobile (`expo-image-picker` and `expo-image-manipulator` are already installed).
- Web uses native HTML `<canvas>` (`toBlob`) and `$api<Blob>` with no extra image-processing dependency.

## Affected files

- API & DB:
  - `apps/api/prisma/schema.prisma` + new migration
  - `apps/api/src/modules/users/avatar-photo-limits.ts` (new)
  - `apps/api/src/modules/users/users.controller.ts`
  - `apps/api/src/modules/users/users.service.ts`
  - `apps/api/src/modules/users/entities/user.entity.ts`
  - `apps/api/src/modules/users/users.service.spec.ts` (+ new spec/e2e cases)
- Web:
  - `apps/web/app/types/users.types.ts`
  - `apps/web/app/composables/useAvatarPhoto.ts` (new)
  - `apps/web/app/utils/avatar-photo.ts` (new)
  - `apps/web/app/components/UserAvatar.vue`
  - `apps/web/app/components/avatar/AvatarEditorModal.vue` (or dedicated tab/modal inside `UserProfile.vue`)
  - `apps/web/app/components/shared/UserProfile.vue`
  - `apps/web/tests/e2e/avatar-photo.spec.ts` (new)
- Mobile:
  - `apps/mobile/src/types/users.types.ts`
  - `apps/mobile/src/services/api.ts`
  - `apps/mobile/src/hooks/use-avatar-photo.ts` (new)
  - `apps/mobile/src/components/common/avatar.tsx`
  - `apps/mobile/src/components/screens/my-profile.tsx`
  - `apps/mobile/src/i18n/es-MX/profile.ts` & `apps/mobile/src/i18n/en/profile.ts`
  - `apps/mobile/tests/avatar-photo.test.mjs` (new)

## Implementation plan

| Slice | Branch from current main | Deliverable | Prerequisite |
| --- | --- | --- | --- |
| Slice 1 · DB + API | `feat/cucsur-auth-051-api-avatar-photo` | `UserAvatarPhoto` migration, `PUT`/`DELETE`/`GET` endpoints, `sharp` normalization, `avatarPhotoUrl` mapping, unit tests + disposable PostgreSQL E2E | None |
| Slice 2 · Web | `feat/cucsur-auth-051-web-avatar-photo` | Client canvas crop/resize (`512×512`), edge-case validation, `useAvatarPhoto` blob cache, `UserAvatar.vue` fallback, profile upload/remove UI, Playwright tests | Slice 1 merged |
| Slice 3 · Mobile | `feat/cucsur-auth-051-mobile-avatar-photo` | `useAvatarPhoto` (`1:1` picker + `manipulateAsync` `512×512`), `avatarPhotoSource`, `Avatar` fallback, `my-profile.tsx` upload/remove UI, i18n keys (`es-MX`/`en`), unit tests | Slice 1 merged |

## Acceptance criteria

- [ ] Given an active authenticated user, when they upload a valid JPG, PNG, or WEBP photo (`≤ 2 MiB` API / `≤ 15 MiB` client), then the server stores a normalized `512×512` WebP without EXIF metadata in `user_avatar_photos`, rotates `version`, and returns `avatarPhotoUrl`.
- [ ] Given a user uploads a new photo replacing an old one, when the response returns a new `?v=<version>`, then Navbar/Profile/Lists display the new photo without stale cache.
- [ ] Given a user uploads an invalid format (SVG, GIF animado, PDF, empty file) or oversized image, when validated on client or API, then upload is rejected with a clear error message and the previous avatar remains intact.
- [ ] Given an unauthenticated request to `GET /users/:id/avatar-photo`, `PUT /users/me/avatar-photo`, or `DELETE /users/me/avatar-photo`, when called, then the API responds with `401`.
- [ ] Given a user clicks **Eliminar foto**, when `DELETE /users/me/avatar-photo` succeeds, then `avatarPhotoUrl` becomes `null` and both clients render the Humation avatar fallback.
- [ ] Given a photo fetch fails (`404`/network error) on Web or Mobile, when rendered by `UserAvatar.vue` / `Avatar`, then the Humation avatar renders seamlessly with no broken image icon.
- [ ] Normal `GET /users/list` and `GET /users/me` queries never return raw binary bytes.

## Regression tests

- API units: `pnpm --filter reportes-backend test` (format rejection, animated rejection, SVG rejection, `> 2 MiB` rejection, EXIF stripping, `512×512` WebP output, idempotent delete, version rotation, `Cache-Control` header selection).
- API build & E2E (disposable PostgreSQL 16): `pnpm --filter reportes-backend build && pnpm test:e2e`.
- Web build & Playwright: `NUXT_TELEMETRY_DISABLED=1 pnpm --filter reportes-web build && pnpm --filter reportes-web exec playwright test tests/e2e/avatar-photo.spec.ts`.
- Mobile checks: `pnpm --filter reportes-mobile exec tsc --noEmit && pnpm --filter reportes-mobile exec node --test tests/avatar-photo.test.mjs`.
- Device QA (Android/iOS): camera/gallery permission denial, HEIC photo upload, 1:1 crop, dark/light mode avatar borders, fallback after delete.

## Verification evidence

| Slice / target | Revision | Command or steps | Result, gaps and review findings | PR / integrated SHA |
| --- | --- | --- | --- | --- |
| Slice 1 · DB + API | Pending | Pending | Pending | Pending |
| Slice 2 · Web | Pending | Pending | Pending | Pending |
| Slice 3 · Mobile | Pending | Pending | Pending | Pending |

## Follow-up tasks

- After all three slices merge, complete Android/iOS device QA before marking `CUCSUR-AUTH-051` `Done`.
- Next queued tasks remain `CUCSUR-WEB-050` Slice 2 (Web i18n) and `CUCSUR-API-048` (`RateLimitStore`).
