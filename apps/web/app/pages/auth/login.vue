<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { loginSchema } from '~/schemas/auth.zod';
	import { Role } from '~/types/domain.types';
	import type { ApiUser } from '~/types/users.types';
	import { getLoginErrorMessage } from '~/utils/auth-error';
	import { getSafeRedirectTarget } from '~/utils/auth-redirect';
	import { getWebDeviceLabel } from '~/utils/device-label';

	definePageMeta({ layout: 'auth' });
	useHead({ title: 'Inicia sesión' });

	const authStore = useAuthStore();
	const route = useRoute();
	const { $api } = useNuxtApp();

	const showPassword = ref(false);
	const loading = ref(false);
	const errorMessage = ref('');
	const rememberMe = ref(false);

	const emailInputRef = ref<HTMLInputElement | null>(null);
	const passwordInputRef = ref<HTMLInputElement | null>(null);

	const { handleSubmit, errors, defineField, validateField } = useForm({
		validationSchema: toTypedSchema(loginSchema),
		initialValues: {
			email: '',
			password: '',
		},
	});

	const [email, emailAttrs] = defineField('email', {
		validateOnBlur: true,
		validateOnChange: false,
		validateOnInput: false,
		validateOnModelUpdate: false,
	});
	const [password, passwordAttrs] = defineField('password', {
		validateOnBlur: true,
		validateOnChange: false,
		validateOnInput: false,
		validateOnModelUpdate: false,
	});

	watch(email, () => {
		if (errorMessage.value) errorMessage.value = '';
		if (errors.value.email) void validateField('email');
	});

	watch(password, () => {
		if (errorMessage.value) errorMessage.value = '';
		if (errors.value.password) void validateField('password');
	});

	onMounted(() => {
		const savedEmail = localStorage.getItem('remembered_email');
		if (savedEmail) {
			email.value = savedEmail;
			rememberMe.value = true;
		}
	});

	const handleLogin = handleSubmit(
		async (values) => {
			if (loading.value) return;

			loading.value = true;
			errorMessage.value = '';

			try {
				const data = await $api<{ token: string; user: ApiUser }>('/auth/login', {
					method: 'POST',
					credentials: 'include',
					body: {
						email: values.email,
						password: values.password,
						deviceLabel: getWebDeviceLabel(),
					},
				});

				authStore.setSession(data.token, data.user);

				// Persist only the normalized email on successful sign-in.
				if (rememberMe.value) {
					localStorage.setItem('remembered_email', values.email);
				} else {
					localStorage.removeItem('remembered_email');
				}

				const targetRoute = getSafeRedirectTarget(
					route.query.redirect,
					data.user.role as Role,
				);
				await navigateTo(targetRoute);
			} catch (err: unknown) {
				console.error('Error en intento de acceso:', err);
				errorMessage.value = getLoginErrorMessage(err);
			} finally {
				loading.value = false;
			}
		},
		async ({ errors: invalidErrors }) => {
			await nextTick();
			if (invalidErrors.email) {
				emailInputRef.value?.focus();
			} else if (invalidErrors.password) {
				passwordInputRef.value?.focus();
			}
		},
	);
</script>

<template>
	<section class="login shadow-low">
		<div class="login__image">
			<img src="~assets/images/banner-1.webp" alt="CUCSur Mantenimiento" />
		</div>
		<div class="login__content">
			<nuxt-link to="/auth/register" class="text-caption self-end underline">
				¿No tienes una cuenta? <span class="font-bold uppercase">¡Regístrate!</span>
			</nuxt-link>
			<img
				src="~/assets/images/logo.png"
				alt="CUCSur"
				width="56px"
				height="56px"
				class="login__logo"
			/>
			<div class="flex flex-col">
				<h1 class="text-4xl font-extrabold">CUCSur</h1>
				<h2 class="text-lg text-on-surface-variant">Reportes de Mantenimiento</h2>
			</div>
			<form class="login__form" novalidate @submit.prevent="handleLogin">
				<div class="flex flex-1 flex-col justify-center">
					<div class="input-group">
						<label for="email" class="input-label"
							>Correo Electrónico<span class="text-danger">*</span></label
						>
						<div class="input-box" :class="{ 'input-box--error': !!errors.email }">
							<span class="input-icon">
								<Icon icon="ion:mail-outline" :width="24" :height="24" />
							</span>
							<input
								id="email"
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
								placeholder="Ingrese su correo electrónico"
								aria-required="true"
								:aria-invalid="errors.email ? 'true' : 'false'"
								:aria-describedby="errors.email ? 'email-error' : undefined"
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
								id="email-error"
								role="alert"
								class="input-error"
								>{{ errors.email }}</span
							>
						</Transition>
					</div>
					<div class="input-group">
						<label for="password" class="input-label"
							>Contraseña<span class="text-danger">*</span></label
						>
						<div class="input-box" :class="{ 'input-box--error': !!errors.password }">
							<span class="input-icon">
								<Icon icon="ion:lock-closed-outline" :width="24" :height="24" />
							</span>
							<input
								id="password"
								ref="passwordInputRef"
								v-model="password"
								v-bind="passwordAttrs"
								class="input-field"
								name="password"
								:type="showPassword ? 'text' : 'password'"
								autocomplete="current-password"
								placeholder="••••••••"
								aria-required="true"
								:aria-invalid="errors.password ? 'true' : 'false'"
								:aria-describedby="errors.password ? 'password-error' : undefined"
								:disabled="loading"
							/>
							<button
								type="button"
								class="input-toggle"
								:aria-label="
									showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
								"
								:aria-pressed="showPassword"
								:disabled="loading"
								@click="showPassword = !showPassword"
							>
								<Icon
									:icon="showPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'"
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
								v-if="errors.password"
								id="password-error"
								role="alert"
								class="input-error"
								>{{ errors.password }}</span
							>
						</Transition>
					</div>

					<div class="mb-6 flex flex-wrap items-center justify-between gap-2">
						<label
							for="remember-me"
							class="flex cursor-pointer items-center gap-2 select-none"
						>
							<div
								class="relative flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline bg-surface-bright shadow-[2px_2px_0_0_var(--color-shadow)] transition-all duration-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary active:translate-x-[0.5px] active:translate-y-[0.5px] active:shadow-none"
							>
								<input
									id="remember-me"
									v-model="rememberMe"
									type="checkbox"
									class="sr-only"
								/>
								<Icon
									v-if="rememberMe"
									icon="ion:checkmark-sharp"
									class="font-bold text-on-surface"
									:width="14"
									:height="14"
								/>
							</div>
							<span class="text-sm font-semibold text-on-surface-variant"
								>Recordar mi correo</span
							>
						</label>
						<NuxtLink
							to="/auth/forgot-password"
							class="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface-variant underline underline-offset-4 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						>
							¿Olvidaste tu contraseña?
						</NuxtLink>
					</div>

					<Transition
						enter-active-class="transition-all duration-200 ease-out"
						enter-from-class="opacity-0 -translate-y-1"
						leave-active-class="transition-all duration-150 ease-in"
						leave-to-class="opacity-0 -translate-y-1"
					>
						<div
							v-if="errorMessage"
							id="login-form-error"
							role="alert"
							aria-live="assertive"
							class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
						>
							<div class="flex items-center gap-2">
								<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
								<span>{{ errorMessage }}</span>
							</div>
						</div>
					</Transition>
				</div>
				<button
					type="submit"
					class="btn self-end"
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
					<span v-if="loading">ACCEDIENDO...</span>
					<span v-else>¡ACCEDER!</span>
				</button>
			</form>
		</div>
	</section>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.login {
		@apply w-full max-w-4xl grid-cols-2 gap-6 rounded-2xl bg-surface-container p-6 sm:grid sm:min-h-140;
		animation: login-enter 1s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	@keyframes login-enter {
		from {
			opacity: 0.5;
			transform: translateY(32px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	.login__image {
		@apply hidden overflow-hidden rounded-xl sm:block;

		img {
			@apply h-full w-full object-cover;
		}
	}
	.login__content {
		@apply flex flex-col gap-4;
	}
	.login__logo {
		@apply aspect-square rounded-xl shadow-md shadow-blue-400/50;
	}
	.login__form {
		@apply flex h-full flex-col gap-4;
	}
</style>
