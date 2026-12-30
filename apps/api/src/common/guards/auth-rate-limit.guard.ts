import {
	CanActivate,
	ExecutionContext,
	HttpException,
	HttpStatus,
	Injectable,
} from '@nestjs/common';

interface RateLimitEntry {
	count: number;
	resetAt: number;
}

export interface RateLimiterOptions {
	maxRequests: number;
	windowMs: number;
}

const DEFAULT_MAX_REQUESTS = 20;
const DEFAULT_REFRESH_MAX_REQUESTS = 200;
const DEFAULT_TEST_MAX_REQUESTS = 1000;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

const MAX_TRACKED_KEYS = 10_000;

export class InMemoryRateLimiter {
	private readonly hits = new Map<string, RateLimitEntry>();
	private readonly maxRequests: number;
	private readonly windowMs: number;

	constructor(options: RateLimiterOptions) {
		this.maxRequests = options.maxRequests;
		this.windowMs = options.windowMs;
	}

	consume(key: string, now = Date.now()): {
		allowed: boolean;
		remaining: number;
		resetAt: number;
	} {
		this.pruneIfNeeded(now);

		const existing = this.hits.get(key);
		if (!existing || now >= existing.resetAt) {
			const resetAt = now + this.windowMs;
			this.hits.set(key, { count: 1, resetAt });
			return {
				allowed: true,
				remaining: Math.max(0, this.maxRequests - 1),
				resetAt,
			};
		}

		if (existing.count >= this.maxRequests) {
			return {
				allowed: false,
				remaining: 0,
				resetAt: existing.resetAt,
			};
		}

		existing.count += 1;
		return {
			allowed: true,
			remaining: Math.max(0, this.maxRequests - existing.count),
			resetAt: existing.resetAt,
		};
	}

	private pruneIfNeeded(now: number): void {
		if (this.hits.size < 1000) {
			return;
		}
		for (const [key, entry] of this.hits.entries()) {
			if (now >= entry.resetAt) {
				this.hits.delete(key);
			}
		}
		if (this.hits.size >= MAX_TRACKED_KEYS) {
			const overflow = this.hits.size - MAX_TRACKED_KEYS + 1;
			let removed = 0;
			for (const key of this.hits.keys()) {
				this.hits.delete(key);
				removed += 1;
				if (removed >= overflow) break;
			}
		}
	}
}

function readPositiveInt(
	raw: string | undefined,
	fallback: number,
): number {
	const parsed = Number(raw);
	if (Number.isFinite(parsed) && parsed > 0) {
		return Math.floor(parsed);
	}
	return fallback;
}

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
	private readonly limiter: InMemoryRateLimiter;

	constructor() {
		const defaultMax =
			process.env.NODE_ENV === 'test'
				? DEFAULT_TEST_MAX_REQUESTS
				: DEFAULT_MAX_REQUESTS;
		this.limiter = new InMemoryRateLimiter({
			maxRequests: readPositiveInt(
				process.env.AUTH_RATE_LIMIT_MAX,
				defaultMax,
			),
			windowMs: readPositiveInt(
				process.env.AUTH_RATE_LIMIT_WINDOW_MS,
				DEFAULT_WINDOW_MS,
			),
		});
	}

	canActivate(context: ExecutionContext): boolean {
		const req = context.switchToHttp().getRequest<{
			ip?: string;
			socket?: { remoteAddress?: string };
			method?: string;
			path?: string;
			url?: string;
		}>();
		const ip = req.ip || req.socket?.remoteAddress || 'unknown';
		const rawPath = (req.path || req.url || 'auth').split('?')[0] ?? 'auth';
		const normalizedPath =
			rawPath.toLowerCase().replace(/\/+$/, '') || '/';
		const key = `${ip}:${(req.method || 'POST').toUpperCase()}:${normalizedPath}`;

		const result = this.limiter.consume(key);
		if (!result.allowed) {
			throw new HttpException(
				'Demasiadas solicitudes. Intente nuevamente más tarde.',
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}
		return true;
	}
}

@Injectable()
export class RefreshRateLimitGuard implements CanActivate {
	private readonly limiter: InMemoryRateLimiter;

	constructor() {
		const defaultMax =
			process.env.NODE_ENV === 'test'
				? DEFAULT_TEST_MAX_REQUESTS
				: DEFAULT_REFRESH_MAX_REQUESTS;
		this.limiter = new InMemoryRateLimiter({
			maxRequests: readPositiveInt(
				process.env.REFRESH_RATE_LIMIT_MAX,
				defaultMax,
			),
			windowMs: readPositiveInt(
				process.env.REFRESH_RATE_LIMIT_WINDOW_MS ??
					process.env.AUTH_RATE_LIMIT_WINDOW_MS,
				DEFAULT_WINDOW_MS,
			),
		});
	}

	canActivate(context: ExecutionContext): boolean {
		const req = context.switchToHttp().getRequest<{
			ip?: string;
			socket?: { remoteAddress?: string };
			method?: string;
			path?: string;
			url?: string;
		}>();
		const ip = req.ip || req.socket?.remoteAddress || 'unknown';
		const rawPath =
			(req.path || req.url || 'refresh').split('?')[0] ?? 'refresh';
		const normalizedPath =
			rawPath.toLowerCase().replace(/\/+$/, '') || '/';
		const key = `${ip}:${(req.method || 'POST').toUpperCase()}:${normalizedPath}`;

		const result = this.limiter.consume(key);
		if (!result.allowed) {
			throw new HttpException(
				'Demasiadas solicitudes. Intente nuevamente más tarde.',
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}
		return true;
	}
}
