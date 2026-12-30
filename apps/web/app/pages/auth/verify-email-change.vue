<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { useAuthStore } from '~/stores/auth';

	definePageMeta({ layout: 'auth' });
	useHead({ title: 'Confirmar cambio de correo' });

	const route = useRoute();
	const authStore = useAuthStore();
	const { $api } = useNuxtApp();

	type ConfirmStatus = 'verifying' | 'success' | 'error' | 'missing';

	const status = ref<ConfirmStatus>('verifying');
	const message = ref('');
	const confirmedEmail = ref('');

	const confirmToken = async (token: string) => {
		status.value = 'verifying';
		message.value = '';

		try {
			const res = await $api<{
				success: boolean;
				email: string;
				message?: string;
			}>('/auth/confirm-email-change', {
				method: 'POST',
				body: { token },
			});
			status.value = 'success';
			confirmedEmail.value = res.email;
			message.value =
				res.message ||
				'Tu correo institucional fue actualizado correctamente. Usa esta nueva dirección la próxima vez que inicies sesión.';

			// Sync local session if the user currently has this account open in this browser
			if (authStore.user) {
				authStore.user.email = res.email;
				authStore.user.pendingEmail = null;
				const userCookie = useCookie<any>('authUser');
				userCookie.value = authStore.user;
			}
		} catch (err: any) {
			status.value = 'error';
			message.value =
				err?.data?.message ||
				'No se pudo confirmar el cambio de correo. Es posible que el enlace haya expirado, se haya cancelado o ya se haya utilizado.';
		}
	};

	const returnTarget = computed(() => {
		if (!authStore.isAuthenticated) return '/auth/login';
		const prefix = authStore.userRole
			? ROLE_ROUTE_MAP[authStore.userRole as keyof typeof ROLE_ROUTE_MAP] || 'member'
			: 'member';
		return `/${prefix}/profile`;
	});

	onMounted(() => {
		const rawToken = route.query.token;
		const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

		if (typeof token === 'string' && token.trim().length > 0) {
			confirmToken(token.trim());
		} else {
			status.value = 'missing';
			message.value =
				'Falta el token del enlace. Solicita nuevamente el cambio desde tu perfil o revisa el correo completo.';
		}
	});
</script>

<template>
	<section class="verify-card">
		<div class="verify-card__header">
			<img
				src="~/assets/images/logo.png"
				alt="CUCSur"
				width="56"
				height="56"
				class="verify-card__logo"
			/>
			<div>
				<h1 class="font-super text-2xl font-extrabold">CUCSur</h1>
				<p class="text-xs font-semibold text-on-surface-variant sm:text-sm">
					Reportes de Mantenimiento
				</p>
			</div>
			<img
				src="/default-avatar.png"
				alt=""
				width="46"
				height="46"
				class="ml-auto shrink-0"
			/>
		</div>

		<div
			v-if="status === 'verifying'"
			class="verify-card__state"
			role="status"
			aria-live="polite"
		>
			<div class="verify-card__icon bg-primary/15 text-primary">
				<Icon icon="ion:sync-outline" class="animate-spin" :width="32" :height="32" />
			</div>
			<h2 class="text-h2">Confirmando cambio de correo...</h2>
			<p class="text-sm text-on-surface-variant">
				Por favor espera un momento mientras validamos tu enlace.
			</p>
		</div>

		<div
			v-else-if="status === 'success'"
			class="verify-card__state"
			role="status"
			aria-live="polite"
		>
			<div class="verify-card__icon bg-brutalist-green/25 text-on-surface">
				<Icon icon="ion:checkmark-circle-outline" :width="36" :height="36" />
			</div>
			<h2 class="text-h2">¡Correo actualizado!</h2>
			<p class="text-sm text-on-surface-variant">{{ message }}</p>
			<p
				v-if="confirmedEmail"
				class="rounded-xl border-2 border-outline bg-surface-container-high px-4 py-2 text-sm font-bold text-on-surface"
			>
				{{ confirmedEmail }}
			</p>
			<NuxtLink :to="returnTarget" class="btn btn--primary mt-2">
				{{ authStore.isAuthenticated ? 'Volver a mi perfil' : 'Iniciar sesión' }}
			</NuxtLink>
		</div>

		<div v-else class="verify-card__state" role="alert" aria-live="assertive">
			<div class="verify-card__icon bg-danger/15 text-danger">
				<Icon icon="ion:alert-circle-outline" :width="36" :height="36" />
			</div>
			<h2 class="text-h2 text-danger">
				{{ status === 'missing' ? 'Enlace incompleto' : 'Enlace no válido' }}
			</h2>
			<p class="text-sm text-on-surface-variant">{{ message }}</p>
			<NuxtLink :to="returnTarget" class="btn btn--primary mt-2">
				{{ authStore.isAuthenticated ? 'Volver a mi perfil' : 'Iniciar sesión' }}
			</NuxtLink>
		</div>
	</section>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.verify-card {
		@apply flex w-full max-w-[540px] flex-col gap-6 rounded-3xl bg-surface-container p-5 shadow-sm sm:p-8;
	}
	.verify-card__header {
		@apply flex items-center gap-3 border-b border-outline/10 pb-5;
	}
	.verify-card__logo {
		@apply aspect-square shrink-0 rounded-xl shadow-md shadow-blue-400/50;
	}
	.verify-card__state {
		@apply flex flex-col items-center gap-3 py-2 text-center;
	}
	.verify-card__icon {
		@apply flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-outline;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}
</style>
