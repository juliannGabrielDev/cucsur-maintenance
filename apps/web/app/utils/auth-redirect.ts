import { Role } from '~/types/domain.types';
import { ROLE_ROUTE_MAP } from '~/utils/labels';

const PROTECTED_ROLE_PREFIXES = ['member', 'head', 'technician', 'manager'] as const;

export function getSafeRedirectTarget(rawRedirect: unknown, role: Role): string {
	const rolePrefix = ROLE_ROUTE_MAP[role] || 'member';
	const fallback = `/${rolePrefix}`;

	if (typeof rawRedirect !== 'string') return fallback;
	const candidate = rawRedirect.trim();

	// Allow only single-leading-slash relative paths (block protocol-relative //, backslashes, schemes)
	if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) {
		return fallback;
	}

	let parsed: URL;
	try {
		parsed = new URL(candidate, 'http://localhost');
	} catch {
		return fallback;
	}

	if (parsed.origin !== 'http://localhost') return fallback;

	const { pathname, search, hash } = parsed;
	const fullPath = `${pathname}${search}${hash}`;

	// Never redirect back into auth routes or root
	if (pathname === '/' || pathname.startsWith('/auth/')) {
		return fallback;
	}

	// Shared non-role pages
	if (pathname === '/credits') {
		return fullPath;
	}

	// Role-agnostic report / notifications shortcuts
	if (pathname.startsWith('/reports/') || pathname === '/notifications' || pathname.startsWith('/notifications/')) {
		return `/${rolePrefix}${fullPath}`;
	}

	const requestedRole = PROTECTED_ROLE_PREFIXES.find(
		(prefix) => pathname === `/${prefix}` || pathname.startsWith(`/${prefix}/`),
	);

	if (!requestedRole) return fallback;

	if (requestedRole === rolePrefix) {
		return fullPath;
	}

	const subPath = fullPath.slice(`/${requestedRole}`.length);
	if (
		subPath.startsWith('/reports/') ||
		subPath === '/notifications' ||
		subPath.startsWith('/notifications/')
	) {
		return `/${rolePrefix}${subPath}`;
	}

	return fallback;
}
