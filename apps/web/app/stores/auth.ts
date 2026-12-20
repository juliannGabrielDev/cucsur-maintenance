import { defineStore } from 'pinia';
import type { ApiUser } from '~/types/users.types';

export const useAuthStore = defineStore('auth', () => {
	const tokenCookie = useCookie<string | null>('authToken', { maxAge: 60 * 60 * 24 * 7 });
	const userCookie = useCookie<ApiUser | null>('authUser', { maxAge: 60 * 60 * 24 * 7 });

	const token = ref<string | null>(tokenCookie.value || null);
	const user = ref<ApiUser | null>(userCookie.value || null);

	const isAuthenticated = computed(() => !!token.value);
	const userRole = computed(() => user.value?.role || null);

	function setSession(newToken: string, newUser: ApiUser) {
		token.value = newToken;
		user.value = newUser;

		tokenCookie.value = newToken;
		userCookie.value = newUser;
	}

	function clearSession() {
		token.value = null;
		user.value = null;

		tokenCookie.value = null;
		userCookie.value = null;
	}

	return {
		token,
		user,
		isAuthenticated,
		userRole,
		setSession,
		clearSession,
	};
});
