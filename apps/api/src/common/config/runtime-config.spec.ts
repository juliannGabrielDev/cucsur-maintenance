import {
	buildCorsOriginCallback,
	DEFAULT_DEV_CORS_ORIGINS,
	INSECURE_JWT_SECRET_FALLBACK,
	isOriginAllowed,
	parseAllowedOrigins,
	parseTrustProxy,
	resolveJwtSecret,
	validateRuntimeConfig,
} from './runtime-config';

describe('runtime-config', () => {
	describe('parseAllowedOrigins', () => {
		it('parses comma-separated origins from CORS_ORIGINS', () => {
			expect(
				parseAllowedOrigins({
					NODE_ENV: 'production',
					CORS_ORIGINS:
						' https://app.cucsur.udg.mx , https://admin.cucsur.udg.mx , ',
				}),
			).toEqual([
				'https://app.cucsur.udg.mx',
				'https://admin.cucsur.udg.mx',
			]);
		});

		it('returns dev localhost defaults when NODE_ENV is not production and CORS_ORIGINS is unset', () => {
			expect(parseAllowedOrigins({ NODE_ENV: 'development' })).toEqual(
				DEFAULT_DEV_CORS_ORIGINS,
			);
		});

		it('returns an empty allowlist in production when CORS_ORIGINS is unset', () => {
			expect(parseAllowedOrigins({ NODE_ENV: 'production' })).toEqual([]);
		});
	});

	describe('isOriginAllowed / buildCorsOriginCallback', () => {
		const allowed = ['https://app.cucsur.udg.mx'];

		it('allows requests with no Origin header', () => {
			expect(isOriginAllowed(undefined, allowed)).toBe(true);
		});

		it('allows listed origins and rejects unlisted origins', () => {
			const cb = buildCorsOriginCallback(allowed);
			const results: Array<[Error | null, boolean | undefined]> = [];
			cb('https://app.cucsur.udg.mx', (err, allow) =>
				results.push([err, allow]),
			);
			cb('https://evil.example', (err, allow) =>
				results.push([err, allow]),
			);
			expect(results).toEqual([
				[null, true],
				[null, false],
			]);
		});
	});

	describe('resolveJwtSecret', () => {
		it('fails closed in production when JWT_SECRET is missing or empty', () => {
			expect(() =>
				resolveJwtSecret({ NODE_ENV: 'production' }),
			).toThrow();
			expect(() =>
				resolveJwtSecret({ NODE_ENV: 'production', JWT_SECRET: '   ' }),
			).toThrow();
		});

		it('fails closed in production when JWT_SECRET is the insecure fallback', () => {
			expect(() =>
				resolveJwtSecret({
					NODE_ENV: 'production',
					JWT_SECRET: INSECURE_JWT_SECRET_FALLBACK,
				}),
			).toThrow();
		});

		it('returns configured JWT_SECRET in production', () => {
			expect(
				resolveJwtSecret({
					NODE_ENV: 'production',
					JWT_SECRET: 'a-strong-production-secret',
				}),
			).toBe('a-strong-production-secret');
		});

		it('falls back in non-production environments when unset', () => {
			expect(resolveJwtSecret({ NODE_ENV: 'test' })).toBe(
				INSECURE_JWT_SECRET_FALLBACK,
			);
		});
	});

	describe('validateRuntimeConfig', () => {
		it('skips strict checks outside production', () => {
			expect(() =>
				validateRuntimeConfig({ NODE_ENV: 'development' }),
			).not.toThrow();
		});

		it('throws in production when DATABASE_URL is missing', () => {
			expect(() =>
				validateRuntimeConfig({
					NODE_ENV: 'production',
					JWT_SECRET: 'a-strong-production-secret',
				}),
			).toThrow(/DATABASE_URL/);
		});

		it('passes in production when JWT_SECRET, DATABASE_URL, and https APP_WEB_URL are set', () => {
			expect(() =>
				validateRuntimeConfig({
					NODE_ENV: 'production',
					JWT_SECRET: 'a-strong-production-secret',
					DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
					APP_WEB_URL: 'https://mantenimiento.cucsur.udg.mx',
				}),
			).not.toThrow();
		});

		it('throws in production when APP_WEB_URL is missing', () => {
			expect(() =>
				validateRuntimeConfig({
					NODE_ENV: 'production',
					JWT_SECRET: 'a-strong-production-secret',
					DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
				}),
			).toThrow(/APP_WEB_URL/);
		});

		it('rejects non-HTTPS APP_WEB_URL in production', () => {
			expect(() =>
				validateRuntimeConfig({
					NODE_ENV: 'production',
					JWT_SECRET: 'a-strong-production-secret',
					DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
					APP_WEB_URL: 'http://mantenimiento.cucsur.udg.mx',
				}),
			).toThrow(/https:\/\//);
		});
	});

	describe('parseTrustProxy', () => {
		it('parses disabled, boolean, numeric hop count, and named proxy settings', () => {
			expect(parseTrustProxy({})).toBeUndefined();
			expect(parseTrustProxy({ TRUST_PROXY: 'false' })).toBeUndefined();
			expect(parseTrustProxy({ TRUST_PROXY: '0' })).toBeUndefined();
			expect(parseTrustProxy({ TRUST_PROXY: 'true' })).toBe(true);
			expect(parseTrustProxy({ TRUST_PROXY: '1' })).toBe(1);
			expect(parseTrustProxy({ TRUST_PROXY: 'loopback' })).toBe(
				'loopback',
			);
		});
	});
});
