import { defineNuxtPlugin, navigateTo, useRuntimeConfig } from '#app';
import { useAuthStore } from '~/stores/auth';

const PUBLIC_AUTH_PATHS = new Set([
	'/auth/login',
	'/auth/register',
	'/auth/refresh',
	'/auth/logout',
	'/auth/verify-email',
	'/auth/resend-verification',
	'/auth/forgot-password',
	'/auth/reset-password',
	'/auth/confirm-email-change',
	'/auth/validate-code',
]);

function normalizeRequestPath(request: Parameters<typeof $fetch>[0]): string {
	const raw = typeof request === 'string' ? request : request.toString();
	const withoutQuery = raw.split('?')[0] ?? raw;
	if (/^https?:\/\//i.test(withoutQuery)) {
		try {
			return new URL(withoutQuery).pathname.replace(/^\/api(?=\/)/, '').replace(/\/+$/, '');
		} catch {
			return withoutQuery.replace(/\/+$/, '');
		}
	}
	return withoutQuery.replace(/^\/api(?=\/)/, '').replace(/\/+$/, '');
}

function getErrorStatus(error: unknown): number | undefined {
	if (!error || typeof error !== 'object') return undefined;
	const err = error as { status?: number; statusCode?: number; response?: { status?: number } };
	return err.response?.status ?? err.statusCode ?? err.status;
}

export default defineNuxtPlugin<{ api: typeof $fetch }>((nuxtApp) => {
	const config = useRuntimeConfig();

	const rawApi = $fetch.create({
		baseURL: config.public.apiBase,

		onRequest({ options }) {
			const authStore = useAuthStore();
			if (authStore.token) {
				const headers = new Headers(options.headers);
				if (!headers.has('Authorization')) {
					headers.set('Authorization', `Bearer ${authStore.token}`);
				}
				options.headers = headers;
			}
		},
	});

	let refreshPromise: Promise<string | null> | null = null;

	async function refreshAccessToken(): Promise<string | null> {
		if (!refreshPromise) {
			refreshPromise = rawApi<{ token: string }>('/auth/refresh', {
				method: 'POST',
				credentials: 'include',
				body: {},
			})
				.then((res) => {
					if (!res?.token) return null;
					const authStore = useAuthStore();
					authStore.setToken(res.token);
					return res.token;
				})
				.catch(() => null)
				.finally(() => {
					refreshPromise = null;
				});
		}
		return refreshPromise;
	}

	async function redirectToLogin() {
		const authStore = useAuthStore();
		authStore.clearSession();

		await nuxtApp.runWithContext(() => {
			const route = useRoute();
			if (route.path !== '/auth/login') {
				return navigateTo({
					path: '/auth/login',
					query: route.fullPath && route.fullPath !== '/' ? { redirect: route.fullPath } : undefined,
				});
			}
		});
	}

	const api = (async (
		request: Parameters<typeof $fetch>[0],
		options?: Parameters<typeof $fetch>[1],
	) => {
		try {
			return await rawApi(request, options);
		} catch (error) {
			const status = getErrorStatus(error);
			const path = normalizeRequestPath(request);
			const canAttemptRefresh =
				import.meta.client && status === 401 && !PUBLIC_AUTH_PATHS.has(path);

			if (!canAttemptRefresh) {
				throw error;
			}

			const newToken = await refreshAccessToken();
			if (!newToken) {
				await redirectToLogin();
				throw error;
			}

			const retryHeaders = new Headers(options?.headers as HeadersInit | undefined);
			retryHeaders.set('Authorization', `Bearer ${newToken}`);

			try {
				return await rawApi(request, {
					...options,
					headers: retryHeaders,
				});
			} catch (retryError) {
				if (getErrorStatus(retryError) === 401) {
					await redirectToLogin();
				}
				throw retryError;
			}
		}
	}) as typeof $fetch;

	api.raw = rawApi.raw;
	api.create = rawApi.create;

	return {
		provide: {
			api,
		},
	};
});
