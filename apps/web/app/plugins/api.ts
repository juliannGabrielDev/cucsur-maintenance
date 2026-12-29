import { defineNuxtPlugin, navigateTo, useRuntimeConfig } from '#app';
import { useAuthStore } from '~/stores/auth';

export default defineNuxtPlugin<{ api: typeof $fetch }>((nuxtApp) => {
	const config = useRuntimeConfig();
	const authStore = useAuthStore();

	const api: typeof $fetch = $fetch.create({
		baseURL: config.public.apiBase,

		onRequest({ options }) {
			const authStore = useAuthStore();
			if (authStore.token) {
				const headers = new Headers(options.headers);
				headers.set('Authorization', `Bearer ${authStore.token}`);
				options.headers = headers;
			}
		},

		async onResponseError({ response }) {
			if (response.status === 401) {
				const authStore = useAuthStore();
				authStore.clearSession();

				await nuxtApp.runWithContext(() => {
					const route = useRoute();
					if (route.path !== '/auth/login') {
						return navigateTo('/auth/login');
					}
				});
			}

			// Aquí puedes agregar un console.error global o una notificación toast (ej. Vue Sonner)
			// para mostrar los errores 400 (Bad Request) que mande NestJS si Zod/class-validator falla.
		},
	});

	return {
		provide: {
			api,
		},
	};
});
