import { defineNuxtPlugin } from '#app';
import { useNotifications } from '~/composables/useNotifications';
import { useAuthStore } from '~/stores/auth';

export default defineNuxtPlugin(() => {
	const authStore = useAuthStore();
	const { connect, disconnect } = useNotifications();

	if (authStore.token) {
		connect(authStore.token);
	}

	watch(
		() => authStore.token,
		(token) => {
			if (token) {
				connect(token);
			} else {
				disconnect();
			}
		},
	);
});
