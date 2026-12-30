import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import {
	AuthRateLimitGuard,
	InMemoryRateLimiter,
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
