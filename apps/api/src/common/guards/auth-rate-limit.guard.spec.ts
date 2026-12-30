import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import {
	AuthRateLimitGuard,
	InMemoryRateLimiter,
	RefreshRateLimitGuard,
} from './auth-rate-limit.guard';

describe('InMemoryRateLimiter', () => {
	it('allows requests up to maxRequests and blocks subsequent ones within the window', () => {
		const limiter = new InMemoryRateLimiter({
			maxRequests: 2,
			windowMs: 1000,
		});

		expect(limiter.consume('ip:1', 0).allowed).toBe(true);
		expect(limiter.consume('ip:1', 100).allowed).toBe(true);
		expect(limiter.consume('ip:1', 200).allowed).toBe(false);
		// Different key is unaffected
		expect(limiter.consume('ip:2', 200).allowed).toBe(true);
	});

	it('resets after the window elapses', () => {
		const limiter = new InMemoryRateLimiter({
			maxRequests: 1,
			windowMs: 500,
		});

		expect(limiter.consume('ip:1', 0).allowed).toBe(true);
		expect(limiter.consume('ip:1', 250).allowed).toBe(false);
		expect(limiter.consume('ip:1', 500).allowed).toBe(true);
	});
});

describe('AuthRateLimitGuard', () => {
	const originalMax = process.env.AUTH_RATE_LIMIT_MAX;
	const originalWindow = process.env.AUTH_RATE_LIMIT_WINDOW_MS;

	afterEach(() => {
		if (originalMax === undefined) delete process.env.AUTH_RATE_LIMIT_MAX;
		else process.env.AUTH_RATE_LIMIT_MAX = originalMax;

		if (originalWindow === undefined)
			delete process.env.AUTH_RATE_LIMIT_WINDOW_MS;
		else process.env.AUTH_RATE_LIMIT_WINDOW_MS = originalWindow;
	});

	function mockContext(ip: string, path = '/api/auth/login'): ExecutionContext {
		return {
			switchToHttp: () => ({
				getRequest: () => ({
					ip,
					method: 'POST',
					path,
				}),
			}),
		} as unknown as ExecutionContext;
	}

	it('throws 429 when configured limit is exceeded', () => {
		process.env.AUTH_RATE_LIMIT_MAX = '2';
		process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';
		const guard = new AuthRateLimitGuard();

		expect(guard.canActivate(mockContext('10.0.0.1'))).toBe(true);
		expect(guard.canActivate(mockContext('10.0.0.1'))).toBe(true);

		try {
			guard.canActivate(mockContext('10.0.0.1'));
			fail('Expected HttpException to be thrown');
		} catch (error) {
			expect(error).toBeInstanceOf(HttpException);
			expect((error as HttpException).getStatus()).toBe(
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}
	});

	it('normalizes path casing, query strings, and trailing slashes into one bucket', () => {
		process.env.AUTH_RATE_LIMIT_MAX = '2';
		process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';
		const guard = new AuthRateLimitGuard();

		expect(
			guard.canActivate(
				mockContext('10.0.0.2', '/api/auth/forgot-password'),
			),
		).toBe(true);
		expect(
			guard.canActivate(
				mockContext('10.0.0.2', '/api/auth/Forgot-Password/?x=1'),
			),
		).toBe(true);

		expect(() =>
			guard.canActivate(
				mockContext('10.0.0.2', '/api/auth/FORGOT-PASSWORD///'),
			),
		).toThrow(HttpException);
	});
});

describe('RefreshRateLimitGuard', () => {
	const originalRefreshMax = process.env.REFRESH_RATE_LIMIT_MAX;
	const originalRefreshWindow = process.env.REFRESH_RATE_LIMIT_WINDOW_MS;
	const originalAuthMax = process.env.AUTH_RATE_LIMIT_MAX;
	const originalNodeEnv = process.env.NODE_ENV;

	afterEach(() => {
		if (originalRefreshMax === undefined)
			delete process.env.REFRESH_RATE_LIMIT_MAX;
		else process.env.REFRESH_RATE_LIMIT_MAX = originalRefreshMax;

		if (originalRefreshWindow === undefined)
			delete process.env.REFRESH_RATE_LIMIT_WINDOW_MS;
		else process.env.REFRESH_RATE_LIMIT_WINDOW_MS = originalRefreshWindow;

		if (originalAuthMax === undefined)
			delete process.env.AUTH_RATE_LIMIT_MAX;
		else process.env.AUTH_RATE_LIMIT_MAX = originalAuthMax;

		if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
		else process.env.NODE_ENV = originalNodeEnv;
	});

	function mockContext(
		ip: string,
		path = '/api/auth/refresh',
	): ExecutionContext {
		return {
			switchToHttp: () => ({
				getRequest: () => ({
					ip,
					method: 'POST',
					path,
				}),
			}),
		} as unknown as ExecutionContext;
	}

	it('uses REFRESH_RATE_LIMIT_MAX independently of AUTH_RATE_LIMIT_MAX', () => {
		process.env.AUTH_RATE_LIMIT_MAX = '1';
		process.env.REFRESH_RATE_LIMIT_MAX = '3';
		process.env.REFRESH_RATE_LIMIT_WINDOW_MS = '60000';
		const guard = new RefreshRateLimitGuard();

		expect(guard.canActivate(mockContext('10.0.0.9'))).toBe(true);
		expect(guard.canActivate(mockContext('10.0.0.9'))).toBe(true);
		expect(guard.canActivate(mockContext('10.0.0.9'))).toBe(true);

		try {
			guard.canActivate(mockContext('10.0.0.9'));
			fail('Expected HttpException to be thrown');
		} catch (error) {
			expect(error).toBeInstanceOf(HttpException);
			expect((error as HttpException).getStatus()).toBe(
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}
	});

	it('defaults to 200 requests per window outside test mode to tolerate campus NAT', () => {
		process.env.NODE_ENV = 'production';
		delete process.env.REFRESH_RATE_LIMIT_MAX;
		const guard = new RefreshRateLimitGuard();

		for (let i = 0; i < 200; i++) {
			expect(guard.canActivate(mockContext('10.0.0.10'))).toBe(true);
		}
		expect(() => guard.canActivate(mockContext('10.0.0.10'))).toThrow(
			HttpException,
		);
	});
});
