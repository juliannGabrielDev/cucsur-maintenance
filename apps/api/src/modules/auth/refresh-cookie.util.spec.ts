import {
	REFRESH_TOKEN_COOKIE_PATH,
	extractCookieValue,
	getClearRefreshTokenCookieOptions,
	getRefreshTokenCookieOptions,
	resolveRefreshToken,
} from './refresh-cookie.util';

describe('refresh-cookie.util', () => {
	const originalNodeEnv = process.env.NODE_ENV;
	const originalTtlDays = process.env.REFRESH_TOKEN_TTL_DAYS;

	afterEach(() => {
		if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
		else process.env.NODE_ENV = originalNodeEnv;

		if (originalTtlDays === undefined)
			delete process.env.REFRESH_TOKEN_TTL_DAYS;
		else process.env.REFRESH_TOKEN_TTL_DAYS = originalTtlDays;
	});

	it('extracts and decodes the named cookie value safely', () => {
		expect(extractCookieValue(undefined, 'refreshToken')).toBeUndefined();
		expect(
			extractCookieValue('other=1; refreshToken=abc%2Bdef; x=2', 'refreshToken'),
		).toBe('abc+def');
		expect(
			extractCookieValue('refreshToken=   ', 'refreshToken'),
		).toBeUndefined();
	});

	it('prefers body token over cookie token and falls back to cookie', () => {
		expect(
			resolveRefreshToken('from-body', 'refreshToken=from-cookie'),
		).toBe('from-body');
		expect(
			resolveRefreshToken(undefined, 'other=1; refreshToken=from-cookie'),
		).toBe('from-cookie');
		expect(resolveRefreshToken('   ', 'refreshToken=from-cookie')).toBe(
			'from-cookie',
		);
		expect(resolveRefreshToken(undefined, 'other=1')).toBeUndefined();
	});

	it('sets HttpOnly, SameSite=Lax, scoped path, and Secure in production', () => {
		process.env.NODE_ENV = 'production';
		process.env.REFRESH_TOKEN_TTL_DAYS = '14';
		const opts = getRefreshTokenCookieOptions();
		expect(opts).toEqual({
			httpOnly: true,
			sameSite: 'lax',
			secure: true,
			path: REFRESH_TOKEN_COOKIE_PATH,
			maxAge: 14 * 24 * 60 * 60 * 1000,
		});

		process.env.NODE_ENV = 'development';
		expect(getClearRefreshTokenCookieOptions()).toEqual({
			httpOnly: true,
			sameSite: 'lax',
			secure: false,
			path: REFRESH_TOKEN_COOKIE_PATH,
		});
	});
});
