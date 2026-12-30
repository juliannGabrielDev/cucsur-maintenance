export const REFRESH_TOKEN_STORAGE_KEY = 'refreshToken';

export const PUBLIC_AUTH_PATHS = new Set([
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

export function isPublicAuthPath(url?: string): boolean {
	if (!url) return false;
	const withoutQuery = url.split('?')[0] ?? url;
	let path = withoutQuery;
	if (/^https?:\/\//i.test(withoutQuery)) {
		try {
			path = new URL(withoutQuery).pathname;
		} catch {
			path = withoutQuery;
		}
	}
	const normalized = path
		.toLowerCase()
		.replace(/^\/api(?=\/)/, '')
		.replace(/\/+$/, '');
	return PUBLIC_AUTH_PATHS.has(normalized);
}

export function shouldAttemptRefresh(
	status?: number,
	url?: string,
	alreadyRetried?: boolean,
): boolean {
	if (status !== 401) return false;
	if (alreadyRetried) return false;
	return !isPublicAuthPath(url);
}

export function createSingleFlightRefresh(
	refreshFn: () => Promise<string | null>,
): () => Promise<string | null> {
	let inFlight: Promise<string | null> | null = null;

	return () => {
		if (!inFlight) {
			inFlight = Promise.resolve()
				.then(() => refreshFn())
				.catch(() => null)
				.finally(() => {
					inFlight = null;
				});
		}
		return inFlight;
	};
}
