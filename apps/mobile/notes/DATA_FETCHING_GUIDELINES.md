# Data Fetching & State Management Guidelines

To ensure code consistency across **reportes-mobile**, follow these architectural rules for data fetching, caching, and state management.

---

## 1. Core Tooling

| Domain                             | Tool / Library            | Standard Location                         |
| :--------------------------------- | :------------------------ | :---------------------------------------- |
| **HTTP Client & Interceptors**     | `axios`                   | `@/services/api`                          |
| **Server State & Caching**         | `@tanstack/react-query`   | Custom hooks in `@/hooks` or `@/services` |
| **Global Client State (Auth, UI)** | `zustand`                 | `@/stores`                                |
| **Secure Offline Storage**         | `expo-secure-store`       | `@/services/api` & `@/stores`             |
| **Forms & Validation**             | `react-hook-form` + `zod` | `@/schemas` + Component layer             |

---

## 2. HTTP Requests (`@/services/api.ts`)

- **Centralized Client**: Always import `api` from `@/services/api`. Do **not** use `fetch` or direct `axios.get()`.
- **Automatic Auth Headers**: Request interceptors automatically attach the `Bearer token` from `SecureStore`.
- **Automatic 401 Cleanup**: Response interceptors handle `401 Unauthorized` by removing tokens from `SecureStore`.

```ts
import { api } from '@/services/api';

export const getReports = async () => {
	const { data } = await api.get<Report[]>('/reports');
	return data;
};
```

---

## 3. Server State (`@tanstack/react-query`)

- Wrap GET requests in `useQuery`.
- Wrap POST / PUT / DELETE mutations in `useMutation` and invalidate relevant query keys upon success.
- **Global error alerts**: Do **not** use `try/catch` in hooks. Errors are surfaced automatically through the `QueryClient` caches configured in `@/app/_layout.tsx` (which raise `Alert.alert`). Instead, provide a human-readable message via `meta.errorMessage`.
- **`meta.errorMessage` on every query & mutation**: always set a custom message so the UI shows context instead of a generic fallback.
- **Key Factory Pattern** with structured arrays for query keys:

```ts
const reportKeys = {
	all: ['reports'] as const,
	lists: () => [...reportKeys.all, 'list'] as const,
	detail: (id: string) => [...reportKeys.all, 'detail', id] as const,
};

export function useReports() {
	return useQuery({
		queryKey: reportKeys.lists(),
		queryFn: getReports,
		meta: {
			errorMessage: 'No se pudo cargar los reportes.',
		},
	});
}

export function useCreateReport() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: createReport,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: reportKeys.all });
		},
		meta: {
			errorMessage: 'No se pudo crear el reporte.',
		},
	});
}
```

```ts
const reportKeys = {
	all: ['reports'] as const,
	lists: () => [...reportKeys.all, 'list'] as const,
	detail: (id: string) => [...reportKeys.all, 'detail', id] as const,
};

export function useReports() {
	return useQuery({
		queryKey: reportKeys.lists(),
		queryFn: getReports,
	});
}
```

---

## 4. Global Client State (`zustand`)

- Use **Zustand** only for client UI/session state (e.g. `useAuthStore`).
- Do **not** duplicate server data inside Zustand. Let React Query handle server response caching.
- Always use fine-grained selectors when consuming store values to prevent unnecessary re-renders:
    ```ts
    // GOOD
    const user = useAuthStore((state) => state.user);
    ```

---

## 5. Form Validation (`react-hook-form` + `zod`)

- Place Zod validation schemas in `@/schemas/<name>.zod.ts`.
- Connect schemas with `zodResolver(schema)` from `@hookform/resolvers/zod`.
- Use `<Controller />` for custom form inputs.

---

## ❌ Anti-Patterns to Avoid

- ❌ Calling raw `axios` or `fetch()` directly in components.
- ❌ Storing API response objects in Zustand stores.
- ❌ Executing manual API calls in `useEffect` hooks without cancellation or caching.
- ❌ Using `try/catch` inside `queryFn` / `mutationFn` to show errors — rely on `meta.errorMessage` and the global caches in `@/app/_layout.tsx`.
- ❌ Leaving a query/mutation without a `meta.errorMessage` (falls back to a generic message).
