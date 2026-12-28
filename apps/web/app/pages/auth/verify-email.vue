<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	definePageMeta({ layout: 'auth' });
	useHead({ title: 'Verificar correo' });

	const route = useRoute();
	const { $api } = useNuxtApp();

	type VerifyStatus = 'verifying' | 'success' | 'error' | 'missing';

	const status = ref<VerifyStatus>('verifying');
	const message = ref('');

	const resendEmail = ref('');
	const resendLoading = ref(false);
	const resendMessage = ref('');
	const resendError = ref('');

	const verifyToken = async (token: string) => {
		status.value = 'verifying';
		message.value = '';

		try {
			await $api<{ success: boolean }>('/auth/verify-email', {
				method: 'POST',
				body: { token },
			});
			status.value = 'success';
			message.value =
				'Tu correo institucional fue verificado correctamente. Ya puedes iniciar sesión.';
		} catch (err: any) {
			status.value = 'error';
			message.value =
				err?.data?.message ||
				'No se pudo verificar el enlace. Es posible que haya expirado o ya se haya utilizado.';
		}
	};

	const handleResend = async () => {
		const email = resendEmail.value.trim();
		if (!email || resendLoading.value) return;

		resendLoading.value = true;
		resendError.value = '';
		resendMessage.value = '';

		try {
			await $api<{ success: boolean }>('/auth/resend-verification', {
				method: 'POST',
				body: { email },
			});
			resendMessage.value =
				'Si el correo existe y aún no está verificado, te enviamos un nuevo enlace.';
			resendEmail.value = '';
		} catch (err: any) {
			resendError.value =
				err?.data?.message || 'No se pudo reenviar el correo de verificación.';
		} finally {
			resendLoading.value = false;
		}
	};

	onMounted(() => {
		const rawToken = route.query.token;
		const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

		if (typeof token === 'string' && token.trim().length > 0) {
			verifyToken(token.trim());
		} else {
			status.value = 'missing';
			message.value =
				'Falta parte del enlace. Escribe tu correo institucional para recibir uno nuevo.';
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
				<p class="text-xs font-semibold text-on-surface-variant sm:text-sm">Reportes de Mantenimiento</p>
			</div>
			<img src="/default-avatar.png" alt="" width="46" height="46" class="ml-auto shrink-0" />
		</div>

		<div v-if="status === 'verifying'" class="verify-card__state" role="status" aria-live="polite">
			<div class="verify-card__icon bg-primary/15 text-primary">
				<Icon icon="ion:sync-outline" class="animate-spin" :width="32" :height="32" />
			</div>
			<h2 class="text-h2">Verificando tu correo...</h2>
			<p class="text-sm text-on-surface-variant">
				Por favor espera un momento mientras validamos tu enlace.
			</p>
		</div>

		<div v-else-if="status === 'success'" class="verify-card__state" role="status" aria-live="polite">
			<div class="verify-card__icon bg-brutalist-green/25 text-on-surface">
				<Icon icon="ion:checkmark-circle-outline" :width="36" :height="36" />
			</div>
			<h2 class="text-h2">¡Correo verificado!</h2>
			<p class="text-sm text-on-surface-variant">{{ message }}</p>
			<NuxtLink to="/auth/login" class="btn btn--primary mt-2">
				Iniciar sesión
			</NuxtLink>
			<a href="reportesmobile://auth" class="text-sm font-semibold underline sm:hidden">Volver a la app</a>
		</div>

		<div v-else class="verify-card__state" role="alert" aria-live="assertive">
			<div class="verify-card__icon bg-danger/15 text-danger">
				<Icon icon="ion:alert-circle-outline" :width="36" :height="36" />
			</div>
			<h2 class="text-h2 text-danger">
				{{ status === 'missing' ? 'Enlace incompleto' : 'Enlace no válido' }}
			</h2>
			<p class="text-sm text-on-surface-variant">{{ message }}</p>

			<form class="verify-card__resend" @submit.prevent="handleResend">
				<div class="input-group mb-0 text-left">
					<label class="input-label" for="resend-email">
						Correo institucional
					</label>
					<div class="input-box">
						<span class="input-icon">
							<Icon icon="ion:mail-outline" :width="22" :height="22" />
						</span>
						<input
							id="resend-email"
							v-model="resendEmail"
							type="email"
							required
							autocorrect="off"
							autocapitalize="none"
							class="input-field"
							placeholder="nombre@cucsur.udg.mx"
							:disabled="resendLoading"
						/>
					</div>
				</div>

				<p v-if="resendError" class="text-sm font-semibold text-danger">
					{{ resendError }}
				</p>
				<p v-if="resendMessage" class="text-sm font-semibold text-on-surface">
					{{ resendMessage }}
				</p>

				<div class="flex flex-col items-center gap-2">
					<button
						type="submit"
						class="btn btn--primary min-h-11"
						:class="{ 'btn--disabled': resendLoading }"
						:disabled="resendLoading"
					>
						<Icon
							v-if="resendLoading"
							icon="ion:sync-outline"
							class="animate-spin"
							:width="18"
							:height="18"
						/>
						<span>{{ resendLoading ? 'Enviando…' : 'Reenviar enlace' }}</span>
					</button>
					<NuxtLink to="/auth/login" class="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface-variant underline underline-offset-4 hover:text-primary">
						Iniciar sesión
					</NuxtLink>
				</div>
			</form>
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
	.verify-card__resend {
		@apply mt-4 flex w-full flex-col gap-4 border-t border-outline/10 pt-4;
	}
</style>
