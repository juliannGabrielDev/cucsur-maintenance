<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { loginSchema } from '~/schemas/auth.zod';
	import { Role } from '~/types/domain.types';
	import type { ApiUser } from '~/types/users.types';
	import { getSafeRedirectTarget } from '~/utils/auth-redirect';

	definePageMeta({ layout: 'auth' });
	useHead({ title: 'Inicia sesión' });

	const authStore = useAuthStore();
	const route = useRoute();
	const { $api } = useNuxtApp();

	const showPassword = ref(false);
	const loading = ref(false);
	const errorMessage = ref('');

	const rememberMe = ref(false);

	const { handleSubmit, errors, defineField } = useForm({
		validationSchema: toTypedSchema(loginSchema),
		initialValues: {
			email: '',
			password: '',
		},
	});

	const [email, emailAttrs] = defineField('email');
	const [password, passwordAttrs] = defineField('password');

	onMounted(() => {
		const savedEmail = localStorage.getItem('remembered_email');
		if (savedEmail) {
			email.value = savedEmail;
			rememberMe.value = true;
		}
	});

	const handleLogin = handleSubmit(async (values) => {
		if (loading.value) return;

		loading.value = true;
		errorMessage.value = '';

		try {
			const data = await $api<{ token: string; user: ApiUser }>('/auth/login', {
				method: 'POST',
				body: {
					email: values.email,
					password: values.password,
				},
			});

			authStore.setSession(data.token, data.user);

			// ponytail: persist only the email to localStorage. Browsers should handle credentials securely.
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
		} catch (err: any) {
			console.error('Error en intento de acceso:', err);
			errorMessage.value = err.data?.message || 'Error de comunicación con el servidor.';
		} finally {
			loading.value = false;
		}
	});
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
			<form class="login__form" @submit.prevent="handleLogin">
				<div class="flex flex-1 flex-col justify-center">
					<div class="input-group">
						<label class="input-label"
							>Correo Electrónico<span class="text-danger">*</span></label
						>
						<div class="input-box" :class="{ 'input-box--error': !!errors.email }">
							<span class="input-icon">
								<Icon icon="ion:mail-outline" :width="24" :height="24" />
							</span>
							<input
								v-model="email"
								class="input-field"
								type="text"
								autocorrect="off"
								autocapitalize="none"
								placeholder="Ingrese su correo electrónico"
								:disabled="loading"
							/>
						</div>
						<Transition
							enter-active-class="transition-all duration-200 ease-out"
							enter-from-class="opacity-0 -translate-y-1"
							leave-active-class="transition-all duration-150 ease-in"
							leave-to-class="opacity-0 -translate-y-1"
						>
							<span v-if="errors.email" class="input-error">{{ errors.email }}</span>
						</Transition>
					</div>
					<div class="input-group">
						<label class="input-label"
							>Contraseña<span class="text-danger">*</span></label
						>
						<div class="input-box" :class="{ 'input-box--error': !!errors.password }">
							<span class="input-icon">
								<Icon icon="ion:lock-closed-outline" :width="24" :height="24" />
							</span>
							<input
								v-model="password"
								class="input-field"
								:type="showPassword ? 'text' : 'password'"
								placeholder="••••••••"
								:disabled="loading"
							/>
							<button
								type="button"
								class="input-toggle"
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
							<span v-if="errors.password" class="input-error">{{
								errors.password
							}}</span>
						</Transition>
					</div>

					<div class="mb-6 flex items-center">
						<label class="flex cursor-pointer items-center gap-2 select-none">
							<div
								class="relative flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline bg-surface-bright shadow-[2px_2px_0_0_var(--color-shadow)] transition-all duration-100 active:translate-x-[0.5px] active:translate-y-[0.5px] active:shadow-none"
							>
								<input type="checkbox" v-model="rememberMe" class="sr-only" />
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
					</div>

					<Transition
						enter-active-class="transition-all duration-200 ease-out"
						enter-from-class="opacity-0 -translate-y-1"
						leave-active-class="transition-all duration-150 ease-in"
						leave-to-class="opacity-0 -translate-y-1"
					>
						<div
							v-if="errorMessage"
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
