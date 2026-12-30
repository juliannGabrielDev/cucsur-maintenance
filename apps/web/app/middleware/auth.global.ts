import { useAuthStore } from '~/stores/auth';
import { Role } from '~/types/domain.types';

export default defineNuxtRouteMiddleware((to, from) => {
	if (
		to.path === '/auth/login' ||
		to.path === '/auth/register' ||
		to.path === '/auth/register-with-code' ||
		to.path === '/auth/verify-email' ||
		to.path === '/auth/verify-email-change' ||
		to.path === '/auth/forgot-password' ||
		to.path === '/auth/reset-password'
	)
		return;

	const authStore = useAuthStore();

	if (!authStore.isAuthenticated) {
		if (to.path === '/') {
			return navigateTo('/auth/login');
		}
		return navigateTo({
			path: '/auth/login',
			query: { redirect: to.fullPath },
		});
	}

	const expectedRolePrefix = ROLE_ROUTE_MAP[authStore.userRole as Role] || 'member';

	if (to.path === '/') {
		return navigateTo(`/${expectedRolePrefix}`);
	}

	if (to.path.startsWith('/reports/') || to.path === '/notifications') {
		return navigateTo(`/${expectedRolePrefix}${to.fullPath}`);
	}

	const protectedRoles = ['member', 'head', 'technician', 'manager'];
	const requestedRole = protectedRoles.find(
		(role) => to.path === `/${role}` || to.path.startsWith(`/${role}/`),
	);

	if (requestedRole && requestedRole !== expectedRolePrefix) {
		const subPath = to.fullPath.slice(`/${requestedRole}`.length);
		if (subPath.startsWith('/reports/') || subPath.startsWith('/notifications')) {
			return navigateTo(`/${expectedRolePrefix}${subPath}`);
		}
		return navigateTo(`/${expectedRolePrefix}`);
	}
});
