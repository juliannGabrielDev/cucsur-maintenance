<p>
  <img src="./apps/api/logo.png" alt="CUCSur Maintenance Logo" width="120" />
</p>

# CUCSur Maintenance

University maintenance and service reporting for Centro Universitario de la Costa Sur (CUCSur). The first release targets a campus pilot; other institutions should eventually be able to configure their own departments and policies.

## Previews

### Web (`apps/web`)
<p>
  <img src="./apps/web/web.png" alt="CUCSur Maintenance Web Preview" width="100%" />
</p>

### Mobile (`apps/mobile`)
<p>
  <img src="./apps/mobile/mobile.png" alt="CUCSur Maintenance Mobile Preview" width="100%" />
</p>

## Workspaces

| Workspace | Runtime | Start individually from root |
| --- | --- | --- |
| [API](apps/api) | NestJS, Prisma, PostgreSQL | `pnpm --filter reportes-backend dev` |
| [Web](apps/web) | Nuxt 4 PWA | `pnpm --filter reportes-web dev` |
| [Mobile](apps/mobile) | Expo (SDK 58) | `pnpm --filter reportes-mobile dev` |

## Getting Started

Use **Node 24 LTS** (CI baseline) and **pnpm 12.29.0**.

### Quick start (all workspaces)

```bash
pnpm start:dev
```

`pnpm start:dev` runs `scripts/dev.mjs` to bootstrap the local workspace:
- Installs dependencies with `pnpm install --frozen-lockfile` if `node_modules` is missing.
- Creates `.env` files from each app's `.env.template` (generating a random `JWT_SECRET` for `apps/api`).
- Checks Docker and starts PostgreSQL (`apps/api/docker-compose.yml`), then launches API, Web, and Mobile via Turbo.

If you prefer non-blocking warnings instead of exiting on prerequisite checks:

```bash
pnpm dev
```

### Manual setup

1. Run `pnpm install --frozen-lockfile` and `pnpm check:workspace` to inspect the Turbo graph.
2. Copy each app's `.env.template` to `.env` locally and generate a unique random `JWT_SECRET`.
3. Set distinct ports for Nuxt and Nest, point both clients at the API including `/api`, and use a reachable LAN IP (or `10.0.2.2` on Android emulator) for devices. Keep signing and database secrets server-side.
4. Start PostgreSQL (`apps/api/docker-compose.yml`) and apply migrations:
   ```bash
   pnpm --filter reportes-backend exec prisma migrate deploy
   ```
5. Start individual workspaces from the table above, or run `pnpm dev` / `pnpm start:dev`.

### Checks & Builds

- `pnpm test` — API unit tests (Jest)
- `pnpm test:e2e` — API end-to-end suite (requires disposable PostgreSQL)
- `pnpm build` — Build API and Web
- `pnpm --filter reportes-mobile exec tsc --noEmit` — Mobile TypeScript check

See [verification strategy](docs/testing/STRATEGY.md) for coverage limits and physical device checks.

## Documentation & License

Start with the [documentation map](docs/README.md). Project code uses the [MIT license](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) and preserve [Expo attribution](apps/mobile/LICENSE).
