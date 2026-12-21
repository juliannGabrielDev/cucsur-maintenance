# CUCSur Maintenance

University maintenance reporting for Centro Universitario de la Costa Sur. The first release targets a campus pilot. Other institutions should eventually be able to configure their own departments and policies.

| Workspace | Runtime | Start from root |
| --- | --- | --- |
| [API](apps/api) | NestJS, Prisma, PostgreSQL | `pnpm --filter reportes-backend dev` |
| [Web](apps/web) | Nuxt PWA | `pnpm --filter reportes-web dev` |
| [Mobile](apps/mobile) | Expo | `pnpm --filter reportes-mobile dev` |

Use Node 24 LTS as the proposed CI baseline and pnpm 12.29.0. Copy each app's .env.template to .env locally. Generate a unique random JWT_SECRET. Set distinct ports for Nuxt and Nest, point both clients at the API including /api, and use a reachable host for physical devices. Keep signing and database secrets server-side.

1. Run `pnpm install --frozen-lockfile` and `pnpm check:workspace` to inspect the Turbo graph.
2. Configure a disposable PostgreSQL database matching DATABASE_URL. The local Compose file lives in apps/api. Apply migrations with `pnpm --filter reportes-backend exec prisma migrate deploy`.
3. Start individual workspaces above or use `pnpm dev` for all three.
4. Run `pnpm test` for API units and `pnpm build` for API and web. Mobile requires separate device checks. See [verification](docs/testing/STRATEGY.md) for coverage limits.

Start with the [documentation map](docs/README.md). Project code uses the [MIT license](LICENSE). Preserve [Expo attribution](apps/mobile/LICENSE). Review institutional assets before public release.
