import { defineStore } from 'pinia';
import { clearAvatarPhotoCache } from '~/composables/useAvatarPhoto';
import type { ApiUser } from '~/types/users.types';

export const useAuthStore = defineStore('auth', () => {
	const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
	const tokenCookie = useCookie<string | null>('authToken', {
		maxAge: SESSION_COOKIE_MAX_AGE,
		sameSite: 'lax',
	});
	const userCookie = useCookie<ApiUser | null>('authUser', {
		maxAge: SESSION_COOKIE_MAX_AGE,
		sameSite: 'lax',
	});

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

	function setToken(newToken: string) {
		token.value = newToken;
		tokenCookie.value = newToken;
	}

	function clearSession() {
		token.value = null;
		user.value = null;

		tokenCookie.value = null;
		userCookie.value = null;

		if (import.meta.client) {
			clearAvatarPhotoCache();
		}
	}

	return {
		token,
		user,
		isAuthenticated,
		userRole,
		setSession,
		setToken,
		clearSession,
	};
});
