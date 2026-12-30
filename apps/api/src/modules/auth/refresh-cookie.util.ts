import type { CookieOptions } from 'express';

export const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';
export const REFRESH_TOKEN_COOKIE_PATH = '/api/auth';
const DEFAULT_REFRESH_TOKEN_TTL_DAYS = 30;

function getRefreshTokenTtlDays(): number {
	const rawDays = Number(
		process.env.REFRESH_TOKEN_TTL_DAYS || DEFAULT_REFRESH_TOKEN_TTL_DAYS,
	);
	return Number.isFinite(rawDays) && rawDays > 0
		? rawDays
		: DEFAULT_REFRESH_TOKEN_TTL_DAYS;
}

export function getRefreshTokenCookieOptions(): CookieOptions {
	return {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		path: REFRESH_TOKEN_COOKIE_PATH,
		maxAge: getRefreshTokenTtlDays() * 24 * 60 * 60 * 1000,
	};
}

export function getClearRefreshTokenCookieOptions(): CookieOptions {
	return {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		path: REFRESH_TOKEN_COOKIE_PATH,
	};
}

export function extractCookieValue(
	cookieHeader: string | undefined,
	name: string,
): string | undefined {
	if (!cookieHeader) return undefined;
	const prefix = `${name}=`;
	for (const part of cookieHeader.split(';')) {
		const trimmed = part.trim();
		if (trimmed.startsWith(prefix)) {
			const rawValue = trimmed.slice(prefix.length);
			if (!rawValue) return undefined;
			try {
				return decodeURIComponent(rawValue);
			} catch {
				return rawValue;
			}
		}
	}
	return undefined;
}

export function resolveRefreshToken(
	bodyToken: string | undefined,
	cookieHeader: string | undefined,
): string | undefined {
	const fromBody = bodyToken?.trim();
	if (fromBody) return fromBody;
	const fromCookie = extractCookieValue(
		cookieHeader,
		REFRESH_TOKEN_COOKIE_NAME,
	)?.trim();
	return fromCookie || undefined;
}
