export const INSECURE_JWT_SECRET_FALLBACK = 'mi_llave_secreta_super_segura';

export const DEFAULT_DEV_CORS_ORIGINS: readonly string[] = [
	'http://localhost:3000',
	'http://localhost:3001',
	'http://localhost:5173',
	'http://localhost:8081',
	'http://127.0.0.1:3000',
	'http://127.0.0.1:3001',
	'http://127.0.0.1:5173',
	'http://127.0.0.1:8081',
];

export function parseAllowedOrigins(
	env: NodeJS.ProcessEnv = process.env,
): string[] {
	const raw = env.CORS_ORIGINS?.trim();
	if (raw) {
		return raw
			.split(',')
			.map((origin) => origin.trim())
			.filter((origin) => origin.length > 0);
	}

	if (env.NODE_ENV === 'production') {
		return [];
	}

	return [...DEFAULT_DEV_CORS_ORIGINS];
}

export function isOriginAllowed(
	origin: string | undefined,
	allowedOrigins: readonly string[],
): boolean {
	if (!origin) {
		return true;
	}
	return allowedOrigins.includes(origin);
}

export function buildCorsOriginCallback(allowedOrigins: readonly string[]) {
	return (
		origin: string | undefined,
		callback: (err: Error | null, allow?: boolean) => void,
	): void => {
		callback(null, isOriginAllowed(origin, allowedOrigins));
	};
}

export function resolveJwtSecret(
	env: NodeJS.ProcessEnv = process.env,
): string {
	const secret = env.JWT_SECRET?.trim();
	const isProduction = env.NODE_ENV === 'production';

	if (isProduction) {
		if (!secret || secret === INSECURE_JWT_SECRET_FALLBACK) {
			throw new Error(
				'Error de configuración: JWT_SECRET debe estar definido y no usar el valor por defecto en producción.',
			);
		}
		return secret;
	}

	return secret || INSECURE_JWT_SECRET_FALLBACK;
}

export function parseTrustProxy(
	env: NodeJS.ProcessEnv = process.env,
): boolean | number | string | undefined {
	const raw = env.TRUST_PROXY?.trim();
	if (!raw) return undefined;
	const lower = raw.toLowerCase();
	if (lower === 'false' || lower === '0') return undefined;
	if (lower === 'true') return true;
	if (/^\d+$/.test(raw)) return Number(raw);
	return raw;
}

export function validateRuntimeConfig(
	env: NodeJS.ProcessEnv = process.env,
): void {
	if (env.NODE_ENV !== 'production') {
		return;
	}

	resolveJwtSecret(env);

	const databaseUrl = env.DATABASE_URL?.trim();
	if (!databaseUrl) {
		throw new Error(
			'Error de configuración: DATABASE_URL debe estar definido en producción.',
		);
	}

	const appWebUrl = env.APP_WEB_URL?.trim();
	if (!appWebUrl) {
		throw new Error(
			'Error de configuración: APP_WEB_URL debe estar definido en producción.',
		);
	}

	let parsed: URL;
	try {
		parsed = new URL(appWebUrl);
	} catch {
		throw new Error(
			'Error de configuración: APP_WEB_URL debe ser una URL válida en producción.',
		);
	}
	if (parsed.protocol !== 'https:') {
		throw new Error(
			'Error de configuración: APP_WEB_URL debe usar https:// en producción.',
		);
	}
}
