<p>
  <img src="./logo.png" alt="CUCSur Reportes Logo" width="120" />
</p>

<h1>CUCSur Maintenance Web</h1>

<p>
  Web application & PWA for the <strong>University Maintenance & Service Reporting System</strong> at Centro Universitario de la Costa Sur (CUCSur).
</p>

<p>
  <img src="./web.png" alt="CUCSur Reportes Web Preview" width="100%" />
</p>

---

## Overview

**CUCSur Reportes** organizes infrastructure maintenance and daily service requests across university departments, replacing informal channels (phone calls, chat groups) with a traceable, role-based workflow.

### Core Workflows

- **Maintenance Faults (`FAULT`):** Reported by a Member → reviewed by the **Department Head** (with a **24-hour SLA** that auto-escalates to General Services if unactioned) → assigned by the **Manager** to a specialist **Technician** → resolved and closed. _(Faults created by Heads, Technicians, or Managers skip head approval.)_
- **Service Requests (`SERVICE`):** Everyday requests (water jugs, cleaning, supplies, furniture loans) skip Department Head approval and go directly to the **Manager** queue for immediate dispatch.

### User Roles

- **Member:** Students, faculty, and staff. Creates fault/service reports, tracks status, and cancels own reports.
- **Department Head:** Reviews, approves, or rejects fault reports within their own department and views department history/users.
- **Technician:** Views assigned tasks, logs work updates, uploads evidence, and marks tasks as resolved.
- **Manager (General Services):** Oversees all departments, assigns/reassigns technicians by specialty, manages users, access codes, and departments (including Excel import), views analytics, and exports reports to Excel.

---

## Tech Stack

- **Framework:** [Nuxt 4](https://nuxt.com/) (`app/` directory) + Vue 3 + TypeScript
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + `@nuxtjs/color-mode`
- **State & Validation:** Pinia (`@pinia/nuxt`), VeeValidate + Zod (`@vee-validate/zod`)
- **PWA & Realtime:** `@vite-pwa/nuxt` (custom Workbox + Web Push service worker), `socket.io-client`
- **i18n & Media:** `@nuxtjs/i18n` (`es` default / `en`), `@nuxt/image` (IPX), `@nuxt/content`, `@iconify/vue`

---

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

```bash
cp .env.template .env
```

| Variable                       | Description                   | Example                                          |
| :----------------------------- | :---------------------------- | :----------------------------------------------- |
| `API_BASE_URL`                 | Backend REST API base URL     | `http://localhost:4000/api`                      |
| `NUXT_PUBLIC_VAPID_PUBLIC_KEY` | VAPID public key for Web Push | Generated via `npx web-push generate-vapid-keys` |

### 3. Run the development server

```bash
pnpm dev
```

### Other Scripts

```bash
pnpm build     # Build for production
pnpm generate  # Generate static site
pnpm preview   # Preview production build locally
pnpm format    # Format code with Prettier
```

---

## Project Structure

```text
reportes-web/
├── app/
│   ├── app.vue                 # Root shell (<NuxtLayout>, <VitePwaManifest />, <NuxtPage />, <Toast />)
│   ├── assets/                 # Tailwind v4 CSS (main.css), fonts, and images
│   ├── components/             # Auto-imported UI components (pathPrefix: false)
│   ├── composables/            # useNotifications, usePwa, useToast, useWebPush
│   ├── constants/              # Static subcategories, banners, avatar config
│   ├── layouts/                # auth, default, member, head, technician, manager
│   ├── middleware/
│   │   └── auth.global.ts      # Global JWT & role-prefix route guard
│   ├── pages/                  # Role-scoped routes (member/, head/, technician/, manager/, auth/, docs/)
│   ├── plugins/
│   │   ├── api.ts              # $fetch client ($api) with Bearer token & 401 redirect
│   │   └── notifications.client.ts
│   ├── schemas/                # Zod validation schemas
│   ├── service-worker/sw.ts    # Custom PWA & Web Push service worker
│   ├── stores/auth.ts          # Pinia cookie-backed auth store
│   └── types/                  # TypeScript domain & API types
├── content/                    # Markdown docs (@nuxt/content)
├── i18n/locales/               # Spanish (es) and English (en) translations
└── public/                     # Static assets, favicons, Excel templates
```
