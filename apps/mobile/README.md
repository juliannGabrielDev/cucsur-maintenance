<p>
  <img src="./logo.png" alt="CUCSur Reportes Logo" width="120" />
</p>

<h1>CUCSur Maintenance Mobile</h1>

<p>
  Cross-platform mobile application (iOS, Android & Web) for the <strong>University Maintenance & Service Reporting System</strong> at Centro Universitario de la Costa Sur (CUCSur).
</p>

<p>
  <img src="./mobile.png" alt="CUCSur Reportes Mobile Preview" width="100%" />
</p>

---

## Overview

**CUCSur Reportes Mobile** brings the university's maintenance and service request workflows to mobile devices, enabling fast reporting with camera/gallery evidence capture and role-specific dashboards.

### Core Workflows

- **Maintenance Faults (`FAULT`):** Reported by a Member → reviewed by the **Department Head** (24-hour SLA auto-escalation to General Services if unactioned) → assigned by the **Manager** to a specialist **Technician** → resolved and closed.
- **Service Requests (`SERVICE`):** Everyday requests (water jugs, cleaning, supplies, furniture loans) bypass Department Head approval and route directly to the **Manager** queue.

### User Roles

- **Member:** Creates fault/service reports with photo evidence, tracks status, and cancels own reports.
- **Department Head:** Reviews, approves, or rejects fault reports from their department and monitors department activity.
- **Technician:** Views assigned tasks, updates task status, logs work notes, and uploads resolution evidence.
- **Manager (General Services):** Monitors all queues, assigns technicians by specialty, manages users, departments, and access codes, and views statistics.

---

## Tech Stack

- **Framework:** [Expo](https://expo.dev/) (SDK 58) + React Native (`0.88`) + React (`19.3`) + TypeScript
- **Navigation:** Expo Router (`src/app/`) with role-based route groups
- **Styling:** Tailwind CSS v4 + [Uniwind](https://github.com/uniwind-dev/uniwind)
- **State & Data Fetching:** Zustand (`use-auth-store.ts`), TanStack React Query, Axios
- **Forms & Validation:** React Hook Form + Zod (`@hookform/resolvers`)
- **Native Capabilities:** `expo-secure-store` (JWT storage), `expo-image-picker`, `expo-image-manipulator`, `expo-haptics`, `expo-blur`, `@shopify/react-native-skia`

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

| Variable              | Description               | Example                     |
| :-------------------- | :------------------------ | :-------------------------- |
| `EXPO_PUBLIC_API_URL` | Backend REST API base URL | `http://localhost:4000/api` |

> **Tip:** When testing on a physical device or emulator, replace `localhost` with your machine's local network IP address (or `10.0.2.2` for the Android emulator).

### 3. Start the app

```bash
pnpm start     # Start Expo dev server
pnpm android   # Run on Android emulator / device
pnpm ios       # Run on iOS simulator / device
pnpm web       # Run in web browser
pnpm lint      # Run Expo ESLint checks
```

---

## Project Structure

```text
reportes-mobile/
├── src/
│   ├── app/
│   │   ├── _layout.tsx         # Root Expo Router layout
│   │   ├── index.tsx           # Entry redirect based on auth & role
│   │   ├── auth.tsx            # Login, registration & access-code flow
│   │   ├── (member)/           # Member screens
│   │   ├── (head)/             # Department Head screens
│   │   ├── (technician)/       # Technician screens
│   │   └── (manager)/          # Manager screens
│   ├── components/             # Common, forms, reports, departments, users, notifications, UI
│   ├── constants/              # Subcategories, campus options, theme, avatar config
│   ├── context/                # Alert & blur contexts
│   ├── hooks/                  # React Query hooks (reports, users, departments, stats, notifications)
│   ├── schemas/                # Zod schemas for auth, reports, users, departments
│   ├── services/api.ts         # Axios API client with JWT interceptor
│   └── stores/                 # Zustand auth store (expo-secure-store)
├── assets/                     # App icons, splash screen, fonts, images
└── app.json                    # Expo app configuration
```
