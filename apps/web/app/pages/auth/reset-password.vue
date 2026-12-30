<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { resetPasswordSchema } from '~/schemas/auth.zod';
	import { getLoginErrorMessage } from '~/utils/auth-error';

	definePageMeta({ layout: 'auth' });
	useHead({
		title: 'Restablecer contraseña',
		meta: [{ name: 'referrer', content: 'no-referrer' }],
	});

	const route = useRoute();
	const router = useRouter();
	const { $api } = useNuxtApp();

	const token = ref('');
	const tokenReady = ref(false);

	onMounted(() => {
		const raw = route.query.token;
		const first = Array.isArray(raw) ? raw[0] : raw;
		const extracted = typeof first === 'string' ? first.trim() : '';
		token.value = extracted;
		tokenReady.value = true;
		if (extracted) {
			void router.replace({ path: '/auth/reset-password', query: {} });
		}
	});

	const loading = ref(false);
	const succeeded = ref(false);
	const successMessage = ref('');
	const formError = ref('');
	const tokenExpired = ref(false);
	const showNewPassword = ref(false);
	const showConfirmPassword = ref(false);

	const newPasswordInputRef = ref<HTMLInputElement | null>(null);
	const confirmPasswordInputRef = ref<HTMLInputElement | null>(null);

	const { handleSubmit, errors, defineField, validateField } = useForm({
		validationSchema: toTypedSchema(resetPasswordSchema),
		initialValues: {
			newPassword: '',
			confirmPassword: '',
		},
	});

	const [newPassword, newPasswordAttrs] = defineField('newPassword', {
		validateOnBlur: true,
		validateOnChange: false,
		validateOnInput: false,
		validateOnModelUpdate: false,
	});
	const [confirmPassword, confirmPasswordAttrs] = defineField('confirmPassword', {
		validateOnBlur: true,
		validateOnChange: false,
		validateOnInput: false,
		validateOnModelUpdate: false,
	});

	watch(newPassword, () => {
		if (formError.value) formError.value = '';
		if (errors.value.newPassword) void validateField('newPassword');
		if (errors.value.confirmPassword) void validateField('confirmPassword');
	});

	watch(confirmPassword, () => {
		if (formError.value) formError.value = '';
		if (errors.value.confirmPassword) void validateField('confirmPassword');
	});

	const handleReset = handleSubmit(
		async (values) => {
			if (loading.value || !token.value) return;
			loading.value = true;
			formError.value = '';

			try {
				const res = await $api<{ success: boolean; message?: string }>(
					'/auth/reset-password',
					{
						method: 'POST',
						body: {
							token: token.value,
							newPassword: values.newPassword,
						},
					},
				);
				successMessage.value =
					res.message || 'Tu contraseña ha sido actualizada correctamente.';
				succeeded.value = true;
			} catch (err: unknown) {
				const status =
					(err as { statusCode?: number; status?: number; response?: { status?: number } })
						?.statusCode ??
					(err as { status?: number })?.status ??
					(err as { response?: { status?: number } })?.response?.status;
				formError.value = getLoginErrorMessage(err);
				if (status === 400) {
					tokenExpired.value = true;
				}
			} finally {
				loading.value = false;
			}
		},
		async ({ errors: invalidErrors }) => {
			await nextTick();
			if (invalidErrors.newPassword) {
				newPasswordInputRef.value?.focus();
			} else if (invalidErrors.confirmPassword) {
				confirmPasswordInputRef.value?.focus();
			}
		},
	);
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
			v-if="!tokenReady"
			class="recovery-card__state"
			role="status"
			aria-live="polite"
		>
			<div class="recovery-card__icon bg-primary/15 text-primary">
				<Icon icon="ion:sync-outline" class="animate-spin" :width="32" :height="32" />
			</div>
			<h2 class="text-h2">Validando enlace...</h2>
		</div>

		<div
			v-else-if="!token && !succeeded"
			class="recovery-card__state"
			role="alert"
			aria-live="assertive"
		>
			<div class="recovery-card__icon bg-danger/15 text-danger">
				<Icon icon="ion:alert-circle-outline" :width="36" :height="36" />
			</div>
			<h2 class="text-h2 text-danger">Enlace incompleto</h2>
			<p class="text-sm text-on-surface-variant">
				Falta el código de recuperación en este enlace. Solicita uno nuevo para restablecer
				tu contraseña.
			</p>
			<NuxtLink to="/auth/forgot-password" class="btn btn--primary mt-2 min-h-11">
				Solicitar un nuevo enlace
			</NuxtLink>
			<NuxtLink
				to="/auth/login"
				class="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface-variant underline underline-offset-4 hover:text-primary"
			>
				Volver a iniciar sesión
			</NuxtLink>
		</div>

		<div
			v-else-if="succeeded"
			class="recovery-card__state"
			role="status"
			aria-live="polite"
		>
			<div class="recovery-card__icon bg-brutalist-green/25 text-on-surface">
				<Icon icon="ion:checkmark-circle-outline" :width="36" :height="36" />
			</div>
			<h2 class="text-h2">¡Contraseña actualizada!</h2>
			<p class="text-sm text-on-surface-variant">{{ successMessage }}</p>
			<p class="text-xs text-on-surface-variant">
				Por seguridad, cerramos tus sesiones activas anteriores. Inicia sesión con tu nueva
				contraseña.
			</p>
			<NuxtLink to="/auth/login" class="btn btn--primary mt-2 min-h-11">
				Iniciar sesión
			</NuxtLink>
			<a
				href="reportesmobile://auth"
				class="inline-flex min-h-11 items-center text-sm font-semibold underline sm:hidden"
			>
				Volver a la app
			</a>
		</div>

		<form
			v-else
			class="flex flex-col gap-4"
			novalidate
			@submit.prevent="handleReset"
		>
			<div class="flex flex-col gap-1">
				<h2 class="text-h2">Crea una nueva contraseña</h2>
				<p class="text-sm text-on-surface-variant">
					Elige una contraseña segura de entre 8 y 72 caracteres para recuperar el acceso a
					tu cuenta.
				</p>
			</div>

			<div class="input-group mb-0">
				<label for="new-password" class="input-label">
					Nueva contraseña<span class="text-danger">*</span>
				</label>
				<div
					class="input-box"
					:class="{ 'input-box--error': !!errors.newPassword }"
				>
					<span class="input-icon">
						<Icon icon="ion:lock-closed-outline" :width="24" :height="24" />
					</span>
					<input
						id="new-password"
						ref="newPasswordInputRef"
						v-model="newPassword"
						v-bind="newPasswordAttrs"
						class="input-field"
						name="newPassword"
						:type="showNewPassword ? 'text' : 'password'"
						autocomplete="new-password"
						placeholder="Mínimo 8 caracteres"
						aria-required="true"
						:aria-invalid="errors.newPassword ? 'true' : 'false'"
						:aria-describedby="
							errors.newPassword ? 'new-password-error' : 'new-password-hint'
						"
						:disabled="loading"
					/>
					<button
						type="button"
						class="input-toggle"
						:aria-label="
							showNewPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
						"
						:aria-pressed="showNewPassword"
						:disabled="loading"
						@click="showNewPassword = !showNewPassword"
					>
						<Icon
							:icon="showNewPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'"
							:width="24"
							:height="24"
						/>
					</button>
				</div>
				<span
					v-if="!errors.newPassword"
					id="new-password-hint"
					class="text-xs text-on-surface-variant"
				>
					Usa entre 8 y 72 caracteres.
				</span>
				<Transition
					enter-active-class="transition-all duration-200 ease-out"
					enter-from-class="opacity-0 -translate-y-1"
					leave-active-class="transition-all duration-150 ease-in"
					leave-to-class="opacity-0 -translate-y-1"
				>
					<span
						v-if="errors.newPassword"
						id="new-password-error"
						role="alert"
						class="input-error"
					>
						{{ errors.newPassword }}
					</span>
				</Transition>
			</div>

			<div class="input-group mb-0">
				<label for="confirm-password" class="input-label">
					Confirmar nueva contraseña<span class="text-danger">*</span>
				</label>
				<div
					class="input-box"
					:class="{ 'input-box--error': !!errors.confirmPassword }"
				>
					<span class="input-icon">
						<Icon icon="ion:shield-checkmark-outline" :width="24" :height="24" />
					</span>
					<input
						id="confirm-password"
						ref="confirmPasswordInputRef"
						v-model="confirmPassword"
						v-bind="confirmPasswordAttrs"
						class="input-field"
						name="confirmPassword"
						:type="showConfirmPassword ? 'text' : 'password'"
						autocomplete="new-password"
						placeholder="Repite tu nueva contraseña"
						aria-required="true"
						:aria-invalid="errors.confirmPassword ? 'true' : 'false'"
						:aria-describedby="
							errors.confirmPassword ? 'confirm-password-error' : undefined
						"
						:disabled="loading"
					/>
					<button
						type="button"
						class="input-toggle"
						:aria-label="
							showConfirmPassword
								? 'Ocultar confirmación de contraseña'
								: 'Mostrar confirmación de contraseña'
						"
						:aria-pressed="showConfirmPassword"
						:disabled="loading"
						@click="showConfirmPassword = !showConfirmPassword"
					>
						<Icon
							:icon="
								showConfirmPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'
							"
							:width="24"
							:height="24"
						/>
					</button>
				</div>
				<Transition
					enter-active-class="transition-all duration-200 ease-out"
					enter-from-class="opacity-0 -translate-y-1"
					leave-active-class="transition-all duration-150 ease-in"
					leave-to-class="opacity-0 -translate-y-1"
				>
					<span
						v-if="errors.confirmPassword"
						id="confirm-password-error"
						role="alert"
						class="input-error"
					>
						{{ errors.confirmPassword }}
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
					<div class="flex flex-col gap-2">
						<div class="flex items-center gap-2">
							<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
							<span>{{ formError }}</span>
						</div>
						<NuxtLink
							v-if="tokenExpired"
							to="/auth/forgot-password"
							class="self-start text-sm font-bold text-on-surface underline underline-offset-4 hover:text-primary"
						>
							Solicitar un nuevo enlace
						</NuxtLink>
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
					<span>{{ loading ? 'GUARDANDO...' : 'GUARDAR CONTRASEÑA' }}</span>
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
