<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { forgotPasswordSchema } from '~/schemas/auth.zod';
	import { getLoginErrorMessage } from '~/utils/auth-error';

	definePageMeta({ layout: 'auth' });
	useHead({ title: 'Recuperar contraseña' });

	const { $api } = useNuxtApp();

	const loading = ref(false);
	const submitted = ref(false);
	const successMessage = ref('');
	const formError = ref('');
	const emailInputRef = ref<HTMLInputElement | null>(null);
	const cooldownSeconds = ref(0);
	let cooldownTimer: ReturnType<typeof setInterval> | null = null;

	const stopCooldown = () => {
		if (cooldownTimer !== null) {
			clearInterval(cooldownTimer);
			cooldownTimer = null;
		}
	};

	const startCooldown = (seconds = 60) => {
		stopCooldown();
		cooldownSeconds.value = seconds;
		cooldownTimer = setInterval(() => {
			if (cooldownSeconds.value <= 1) {
				cooldownSeconds.value = 0;
				stopCooldown();
			} else {
				cooldownSeconds.value -= 1;
			}
		}, 1000);
	};

	onBeforeUnmount(stopCooldown);

	const { handleSubmit, errors, defineField, validateField } = useForm({
		validationSchema: toTypedSchema(forgotPasswordSchema),
		initialValues: {
			email: '',
		},
	});

	const [email, emailAttrs] = defineField('email', {
		validateOnBlur: true,
		validateOnChange: false,
		validateOnInput: false,
		validateOnModelUpdate: false,
	});

	watch(email, () => {
		if (formError.value) formError.value = '';
		if (errors.value.email) void validateField('email');
	});

	const handleRequest = handleSubmit(
		async (values) => {
			if (loading.value) return;
			loading.value = true;
			formError.value = '';

			try {
				const res = await $api<{ success: boolean; message?: string }>(
					'/auth/forgot-password',
					{
						method: 'POST',
						body: { email: values.email },
					},
				);
				successMessage.value =
					res.message ||
					'Si el correo está registrado y activo, recibirás un enlace para restablecer tu contraseña.';
				submitted.value = true;
				startCooldown(60);
			} catch (err: unknown) {
				formError.value = getLoginErrorMessage(err);
			} finally {
				loading.value = false;
			}
		},
		async ({ errors: invalidErrors }) => {
			await nextTick();
			if (invalidErrors.email) {
				emailInputRef.value?.focus();
			}
		},
	);

	const resetView = () => {
		if (cooldownSeconds.value > 0) return;
		submitted.value = false;
		formError.value = '';
		successMessage.value = '';
		void nextTick(() => emailInputRef.value?.focus());
	};
</script>

<template>
	<section class="recovery-card">
		<div class="recovery-card__header">
			<img
				src="~/assets/images/logo.png"
				alt="CUCSur"
				width="56"
				height="56"
				class="recovery-card__logo"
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
			v-if="submitted"
			class="recovery-card__state"
			role="status"
			aria-live="polite"
		>
			<div class="recovery-card__icon bg-brutalist-green/25 text-on-surface">
				<Icon icon="ion:mail-open-outline" :width="34" :height="34" />
			</div>
			<h2 class="text-h2">Revisa tu correo</h2>
			<p class="text-sm text-on-surface-variant">{{ successMessage }}</p>
			<p class="text-xs text-on-surface-variant">
				Si no lo ves en unos minutos, revisa tu carpeta de correo no deseado. El enlace
				es de un solo uso y vence en 1 hora.
			</p>
			<div class="mt-2 flex w-full flex-col items-center gap-2">
				<NuxtLink to="/auth/login" class="btn btn--primary min-h-11">
					Volver a iniciar sesión
				</NuxtLink>
				<button
					type="button"
					:disabled="cooldownSeconds > 0"
					class="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
					:class="
						cooldownSeconds > 0
							? 'cursor-not-allowed text-on-surface-variant/70 no-underline'
							: 'text-on-surface-variant hover:text-primary'
					"
					@click="resetView"
				>
					{{
						cooldownSeconds > 0
							? `Reenviar disponible en ${cooldownSeconds} s`
							: 'Usar otro correo o reenviar'
					}}
				</button>
			</div>
		</div>

		<form
			v-else
			class="flex flex-col gap-4"
			novalidate
			@submit.prevent="handleRequest"
		>
			<div class="flex flex-col gap-1">
				<h2 class="text-h2">¿Olvidaste tu contraseña?</h2>
				<p class="text-sm text-on-surface-variant">
					Escribe tu correo institucional y te enviaremos un enlace para crear una nueva
					contraseña.
				</p>
			</div>

			<div class="input-group mb-0">
				<label for="recovery-email" class="input-label">
					Correo electrónico<span class="text-danger">*</span>
				</label>
				<div class="input-box" :class="{ 'input-box--error': !!errors.email }">
					<span class="input-icon">
						<Icon icon="ion:mail-outline" :width="24" :height="24" />
					</span>
					<input
						id="recovery-email"
						ref="emailInputRef"
						v-model="email"
						v-bind="emailAttrs"
						class="input-field"
						name="email"
						type="email"
						inputmode="email"
						autocomplete="email"
						autocorrect="off"
						autocapitalize="none"
						placeholder="nombre@cucsur.udg.mx"
						aria-required="true"
						:aria-invalid="errors.email ? 'true' : 'false'"
						:aria-describedby="errors.email ? 'recovery-email-error' : undefined"
						:disabled="loading"
					/>
				</div>
				<Transition
					enter-active-class="transition-all duration-200 ease-out"
					enter-from-class="opacity-0 -translate-y-1"
					leave-active-class="transition-all duration-150 ease-in"
					leave-to-class="opacity-0 -translate-y-1"
				>
					<span
						v-if="errors.email"
						id="recovery-email-error"
						role="alert"
						class="input-error"
					>
						{{ errors.email }}
					</span>
				</Transition>
			</div>

			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-1"
				leave-active-class="transition-all duration-150 ease-in"
				leave-to-class="opacity-0 -translate-y-1"
			>
				<div
					v-if="formError"
					role="alert"
					aria-live="assertive"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
				>
					<div class="flex items-center gap-2">
						<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
						<span>{{ formError }}</span>
					</div>
				</div>
			</Transition>

			<div class="mt-2 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
				<NuxtLink
					to="/auth/login"
					class="order-2 inline-flex min-h-11 items-center text-sm font-semibold text-on-surface-variant underline underline-offset-4 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:order-1"
				>
					Volver a iniciar sesión
				</NuxtLink>
				<button
					type="submit"
					class="btn btn--primary order-1 min-h-11 w-full sm:order-2 sm:w-auto"
					:class="{ 'btn--disabled': loading }"
					:disabled="loading"
				>
					<Icon
						v-if="loading"
						icon="ion:sync-outline"
						class="animate-spin"
						:width="20"
						:height="20"
					/>
					<span>{{ loading ? 'ENVIANDO...' : 'ENVIAR ENLACE' }}</span>
				</button>
			</div>
		</form>
	</section>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.recovery-card {
		@apply flex w-full max-w-[540px] flex-col gap-6 rounded-3xl bg-surface-container p-5 shadow-sm sm:p-8;
	}
	.recovery-card__header {
		@apply flex items-center gap-3 border-b border-outline/10 pb-5;
	}
	.recovery-card__logo {
		@apply aspect-square shrink-0 rounded-xl shadow-md shadow-blue-400/50;
	}
	.recovery-card__state {
		@apply flex flex-col items-center gap-3 py-2 text-center;
	}
	.recovery-card__icon {
		@apply flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-outline;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}
</style>
