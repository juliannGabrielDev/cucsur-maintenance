# CUCSUR-DEPS-010 · Deprecated dependency triage

**Base:** `main` at `74aa26d` (16 deprecation entries in `pnpm-lock.yaml`).
**Policy:** Do **not** force major versions globally. Upgrade compatible parent packages in separate compatibility branches, and track transitive blockers until upstream releases update them.

## Complete inventory (16 entries)

| # | Package & version | Category | Deprecation notice | Recommended action |
| --- | --- | --- | --- | --- |
| 1 | `eslint@9.39.5` | Direct devDependency (`apps/api`, `apps/web`, `apps/mobile`) | Version no longer supported | Upgrade to ESLint 10 in a dedicated compatibility PR after verifying `@eslint/*`, `typescript-eslint`, and Nuxt/Expo lint plugins. |
| 2 | `@xmldom/xmldom@0.8.13` | Transitive (XML/mobile build tooling) | Critical issues, update to latest | Track upstream parent package; do not override globally without verifying Android/Expo XML parsing. |
| 3 | `@xmldom/xmldom@0.9.10` | Transitive (XML/mobile build tooling) | Critical issues, update to latest | Same as above. |
| 4 | `glob@7.2.3` | Transitive (Jest/build/archive tooling) | Unsupported, security advisories in old versions | Track upstream parents; migrate when Jest/CLI parents drop `glob@7`. |
| 5 | `glob@10.5.0` | Transitive (build/CLI tooling) | Unsupported, security advisories in old versions | Track upstream parents. |
| 6 | `glob@11.1.0` | Transitive (build/CLI tooling) | Unsupported, security advisories in old versions | Track upstream parents. |
| 7 | `glob@13.0.6` | Transitive (build/CLI tooling) | Unsupported, security advisories in old versions | Track upstream parents. |
| 8 | `inflight@1.0.6` | Transitive (via `glob@7`) | Unsupported, memory leak | Clears automatically when `glob@7` is dropped upstream. |
| 9 | `rimraf@2.7.1` | Transitive (build/archive tooling) | Versions prior to v4 unsupported | Track upstream parent; verify before forcing v4+. |
| 10 | `fstream@1.0.12` | Transitive (archive tooling) | Package no longer supported | Track upstream archive parent (`exceljs`/zip tooling). |
| 11 | `uuid@8.3.2` | Transitive (tooling) | `uuid@10` and below unsupported | Track upstream parent; update when parent adopts `uuid@11+` or `crypto.randomUUID()`. |
| 12 | `lodash.isequal@4.5.0` | Transitive | Deprecated in favor of `node:util.isDeepStrictEqual` | Low risk; clears with upstream parent updates. |
| 13 | `node-abort-controller@3.1.1` | Transitive | Unneeded on Node 16+ | Low risk; clears with upstream parent updates. |
| 14 | `prebuild-install@7.1.3` | Transitive (native addon tooling) | No longer maintained | Low risk; clears with native addon parent updates. |
| 15 | `source-map@0.8.0-beta.0` | Transitive (build tooling) | Beta branch discontinued | Low risk; clears with bundler parent updates. |
| 16 | `@types/parse-path@7.1.0` | Transitive (stub types) | `parse-path` ships its own types | Low risk; clears with upstream parent updates. |

## Verification & follow-up

- Enumerated directly from `pnpm-lock.yaml` (`16` `deprecated:` entries matching `PROJECT_STATUS.md` and `CUCSUR-AUDIT-011.md`).
- **Next compatibility upgrade slice (when prioritized):** migrate direct `eslint@9.39.5` → ESLint 10 on a dedicated branch and run full workspace lint/build/test checks.
- **No lockfile or dependency modifications** were made in this triage doc PR.
