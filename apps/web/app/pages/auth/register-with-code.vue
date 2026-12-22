<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import z from 'zod';
	import { Role, TechnicianSpecialty } from '~/types/domain.types';
	import { TECHNICIAN_SPECIALTY_CONFIG } from '~/utils/labels';

	definePageMeta({ layout: 'auth' });
	useHead({ title: 'Registro con Código' });

	const authStore = useAuthStore();
	const { $api } = useNuxtApp();

	const activationCode = ref('');
	const isValidated = ref(false);
	const userRole = ref<Role | null>(null);
	const deptName = ref('');
	const specialties = Object.values(TechnicianSpecialty);

	const showPassword = ref(false);
	const showConfirmPassword = ref(false);
	const isLoading = ref(false);
	const errorMessage = ref('');
	const registrationComplete = ref(false);
	const registeredEmail = ref('');

	const registerSchema = z
		.object({
			name: z.string().min(1, 'El nombre completo es obligatorio.'),
			email: z
				.string()
				.email('El correo electrónico no es válido.')
				.min(1, 'El correo electrónico es obligatorio.')
				.refine(
					(val) =>
						val.endsWith('@cucsur.udg.mx') ||
						val.endsWith('@alumnos.udg.mx') ||
						val.endsWith('@academicos.udg.mx'),
					{ message: 'Debe ingresar un correo institucional válido (red UdeG).' },
				),
			specialties: z.array(z.nativeEnum(TechnicianSpecialty)).optional(),
			password: z
				.string()
				.min(6, 'La contraseña debe tener al menos 6 caracteres.')
				.min(1, 'La contraseña es obligatoria.'),
			confirmPassword: z.string().min(1, 'La confirmación de contraseña es obligatoria.'),
		})
		.refine((data) => data.password === data.confirmPassword, {
			message: 'Las contraseñas no coinciden.',
			path: ['confirmPassword'],
		})
		.superRefine((data, ctx) => {
			if (
				userRole.value === Role.TECHNICIAN &&
				(!data.specialties || data.specialties.length === 0)
			) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Selecciona al menos una especialidad técnica.',
					path: ['specialties'],
				});
			}
		});

	const { handleSubmit, errors, defineField, setFieldValue, setFieldError } = useForm({
		validationSchema: toTypedSchema(registerSchema),
		initialValues: {
			name: '',
			email: '',
			specialties: [] as TechnicianSpecialty[],
			password: '',
			confirmPassword: '',
		},
	});

	const [name] = defineField('name');
	const [email] = defineField('email');
	const [selectedSpecialties] = defineField('specialties', {
		validateOnModelUpdate: false,
	});
	const [password] = defineField('password');
	const [confirmPassword] = defineField('confirmPassword');

	const toggleSpecialty = (specialty: TechnicianSpecialty) => {
		const current = selectedSpecialties.value || [];
		const updated = current.includes(specialty)
			? current.filter((s) => s !== specialty)
			: [...current, specialty];
		setFieldValue('specialties', updated, false);
		if (errors.value.specialties && updated.length > 0) {
			setFieldError('specialties', undefined);
		}
	};

	const validateCode = async () => {
		isLoading.value = true;
		errorMessage.value = '';

		try {
			const res = await $api<{ role: Role; departmentName: string | null }>(
				`/auth/validate-code`,
				{
					method: 'POST',
					body: { code: activationCode.value.trim() },
				},
			);

			userRole.value = res.role;
			deptName.value = res.departmentName || '';
			// Reset specialties without triggering immediate validation error
			setFieldValue('specialties', [], false);
			isValidated.value = true;
		} catch (err: any) {
			console.error('Error al validar código:', err);
			errorMessage.value = err.data?.message || 'El código de acceso no es válido.';
		} finally {
			isLoading.value = false;
		}
	};

	const handleRegister = handleSubmit(async (values) => {
		isLoading.value = true;
		errorMessage.value = '';

		try {
			const normalizedEmail = values.email.toLowerCase().trim();
			await $api('/auth/register', {
				method: 'POST',
				body: {
					name: values.name.trim(),
					email: normalizedEmail,
					password: values.password,
					accessCode: activationCode.value.trim(),
					specialties:
						userRole.value === Role.TECHNICIAN ? values.specialties : undefined,
				},
			});

			registeredEmail.value = normalizedEmail;
			registrationComplete.value = true;
		} catch (err: any) {
			console.error('Error al registrar:', err);
			errorMessage.value = err.data?.message || 'Error de comunicación con el servidor.';
		} finally {
			isLoading.value = false;
		}
	});
</script>

<template>
	<div class="register shadow-low">
		<div class="flex flex-col gap-2">
			<nuxt-link to="/auth/login" class="text-caption self-end underline">
				¿Ya tienes una cuenta? <span class="font-bold uppercase">¡Inicia sesión!</span>
			</nuxt-link>
			<img
				src="~/assets/images/logo.png"
				alt="CUCSur"
				width="56px"
				height="56px"
				class="mb-4 aspect-square rounded-xl"
			/>
			<div class="flex items-center justify-between">
				<h1 class="text-2xl font-bold">Registro Especial</h1>
				<span class="text-sm font-medium text-on-surface">
					{{ isValidated ? 'Paso 2 de 2' : 'Paso 1 de 2' }}
				</span>
			</div>
			<!-- Indicador de progreso -->
			<div class="mb-2 flex gap-2">
				<div
					v-for="i in 2"
					:key="i"
					:class="[
						'h-1.5 flex-1 rounded-full transition-all duration-300',
						i === 1 || (i === 2 && isValidated)
							? 'bg-brutalist-green'
							: 'bg-zinc-200 dark:bg-zinc-700',
					]"
				></div>
			</div>
		</div>

		<div
			v-if="registrationComplete"
			class="flex flex-col items-center gap-4 py-6 text-center"
			role="status"
			aria-live="polite"
		>
			<div
				class="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-outline bg-brutalist-green/25 shadow-[2px_2px_0_0_var(--color-shadow)]"
			>
				<Icon icon="ion:mail-unread-outline" :width="34" :height="34" />
			</div>
			<h2 class="text-2xl font-bold">¡Revisa tu correo!</h2>
			<p class="text-sm text-on-surface-variant">
				Enviamos un enlace de verificación a
				<strong class="text-on-surface">{{ registeredEmail }}</strong>.
				Abre el enlace para activar tu cuenta antes de iniciar sesión.
			</p>
			<div class="mt-2 flex flex-wrap justify-center gap-3">
				<NuxtLink to="/auth/login" class="btn btn--primary">
					IR A INICIAR SESIÓN
				</NuxtLink>
				<NuxtLink to="/auth/verify-email" class="btn btn--nothing">
					REENVIAR ENLACE
				</NuxtLink>
			</div>
		</div>
		<form v-else @submit.prevent="handleRegister" class="flex flex-1 flex-col gap-4">
			<!-- Paso 1: Validación de Código -->
			<div v-if="!isValidated" class="step-content">
				<h2 class="mb-4 font-display text-lg font-medium text-on-surface">
					Código de Activación
				</h2>
				<div class="input-group">
					<label class="input-label"
						>Ingrese su código<span class="text-danger">*</span></label
					>
					<div class="input-box">
						<span class="input-icon">
							<Icon icon="ion:qr-code-outline" :width="24" :height="24" />
						</span>
						<input
							v-model="activationCode"
							type="text"
							class="input-field"
							placeholder="EJ. JEF-X7B9 o TEC-123"
							:disabled="isLoading"
						/>
					</div>
				</div>
				<p class="mt-2 text-sm text-zinc-500">
					Este código fue proporcionado por la administración para su rol específico.
				</p>

				<div class="mt-8 flex justify-end">
					<button
						type="button"
						class="btn flex items-center gap-2 uppercase"
						:class="{ 'btn--disabled': !activationCode || isLoading }"
						:disabled="!activationCode || isLoading"
						@click="validateCode"
					>
						<span v-if="isLoading">Validando...</span>
						<span v-else>Validar Código</span>
						<Icon v-if="!isLoading" icon="ion:checkmark-circle" :width="20" />
						<Icon v-else icon="ion:sync-outline" class="animate-spin" :width="20" />
					</button>
				</div>
			</div>

			<!-- Paso 2: Datos Personales y Especialidad -->
			<div v-else class="step-content flex flex-col gap-4">
				<!-- Banner Informativo para Jefes -->
				<div
					v-if="userRole === Role.DEPARTMENT_HEAD"
					class="flex items-center gap-3 rounded-xl border border-brutalist-green bg-brutalist-green/10 p-4"
				>
					<Icon
						icon="ion:information-circle-outline"
						class="text-brutalist-green"
						:width="24"
					/>
					<p class="text-sm font-medium text-zinc-800 dark:text-zinc-200">
						Te registrarás como Jefe del Departamento de
						<span class="font-bold text-brutalist-green">{{ deptName }}</span>
					</p>
				</div>

				<h2 class="font-display text-lg font-medium text-on-surface">Datos Personales</h2>

				<div class="input-group">
					<label class="input-label"
						>Nombre Completo<span class="text-danger">*</span></label
					>
					<div class="input-box" :class="{ 'input-box--error': !!errors.name }">
						<span class="input-icon">
							<Icon icon="ion:person-outline" :width="24" :height="24" />
						</span>
						<input
							v-model="name"
							type="text"
							class="input-field"
							placeholder="Escríbelo aquí..."
							required
							:disabled="isLoading"
						/>
					</div>
					<Transition
						enter-active-class="transition-all duration-200 ease-out"
						enter-from-class="opacity-0 -translate-y-1"
						leave-active-class="transition-all duration-150 ease-in"
						leave-to-class="opacity-0 -translate-y-1"
					>
						<span v-if="errors.name" class="input-error mt-1 block">{{
							errors.name
						}}</span>
					</Transition>
				</div>

				<div class="input-group">
					<label class="input-label"
						>Correo Institucional<span class="text-danger">*</span></label
					>
					<div class="input-box" :class="{ 'input-box--error': !!errors.email }">
						<span class="input-icon">
							<Icon icon="ion:mail-outline" :width="24" :height="24" />
						</span>
						<input
							v-model="email"
							type="email"
							class="input-field"
							placeholder="tu.correo@cucsur.udg.mx"
							required
							:disabled="isLoading"
						/>
					</div>
					<Transition
						enter-active-class="transition-all duration-200 ease-out"
						enter-from-class="opacity-0 -translate-y-1"
						leave-active-class="transition-all duration-150 ease-in"
						leave-to-class="opacity-0 -translate-y-1"
					>
						<span v-if="errors.email" class="input-error mt-1 block">{{
							errors.email
						}}</span>
					</Transition>
				</div>

				<!-- Especialidades solo para Técnicos -->
				<div v-if="userRole === Role.TECHNICIAN" class="input-group">
					<span class="input-label"
						>Especialidades<span class="text-danger">*</span></span
					>

					<div class="flex flex-wrap gap-2">
						<button
							v-for="s in specialties"
							:key="s"
							type="button"
							class="tag p-2 transition-all active:shadow-none"
							:class="{
								'text-on-surface-variant': !(selectedSpecialties || []).includes(s),
							}"
							:style="
								(selectedSpecialties || []).includes(s)
									? {
											backgroundColor: TECHNICIAN_SPECIALTY_CONFIG[s].color,
											color: TECHNICIAN_SPECIALTY_CONFIG[s].textColor,
										}
									: undefined
							"
							:disabled="isLoading"
							@click="toggleSpecialty(s)"
						>
							<Icon
								:icon="TECHNICIAN_SPECIALTY_CONFIG[s].icon"
								class="shrink-0 text-sm"
							/>
							{{ TECHNICIAN_SPECIALTY_CONFIG[s].label }}
						</button>
					</div>

					<Transition
						enter-active-class="transition-all duration-200 ease-out"
						enter-from-class="opacity-0 -translate-y-1"
						leave-active-class="transition-all duration-150 ease-in"
						leave-to-class="opacity-0 -translate-y-1"
					>
						<span v-if="errors.specialties" class="input-error mt-1 block">{{
							errors.specialties
						}}</span>
					</Transition>
				</div>

				<div class="input-group">
					<label class="input-label">Contraseña<span class="text-danger">*</span></label>
					<div class="input-box" :class="{ 'input-box--error': !!errors.password }">
						<span class="input-icon">
							<Icon icon="ion:key-outline" :width="24" :height="24" />
						</span>
						<input
							v-model="password"
							class="input-field"
							:type="showPassword ? 'text' : 'password'"
							placeholder="••••••••"
							required
							:disabled="isLoading"
						/>
						<button
							type="button"
							class="input-toggle"
							:disabled="isLoading"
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
						<span v-if="errors.password" class="input-error mt-1 block">{{
							errors.password
						}}</span>
					</Transition>
				</div>

				<div class="input-group">
					<label class="input-label">Confirmar<span class="text-danger">*</span></label>
					<div
						class="input-box"
						:class="{ 'input-box--error': !!errors.confirmPassword }"
					>
						<span class="input-icon">
							<Icon icon="ion:shield-checkmark-outline" :width="24" :height="24" />
						</span>
						<input
							v-model="confirmPassword"
							class="input-field"
							:type="showConfirmPassword ? 'text' : 'password'"
							placeholder="••••••••"
							required
							:disabled="isLoading"
						/>
						<button
							type="button"
							class="input-toggle"
							:disabled="isLoading"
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
						<span v-if="errors.confirmPassword" class="input-error mt-1 block">{{
							errors.confirmPassword
						}}</span>
					</Transition>
				</div>

				<!-- Navegación -->
				<div class="mt-auto flex items-center justify-between pt-6">
					<button
						type="button"
						class="btn btn--secondary btn--square"
						:disabled="isLoading"
						@click="isValidated = false"
					>
						<Icon icon="ion:arrow-back-outline" :width="20" />
					</button>

					<button
						type="submit"
						class="btn flex items-center gap-2 uppercase"
						:class="{ 'btn--disabled': isLoading }"
						:disabled="isLoading"
					>
						<Icon
							v-if="isLoading"
							icon="ion:sync-outline"
							class="animate-spin"
							:width="20"
						/>
						<span v-if="isLoading">Registrando...</span>
						<span v-else>Finalizar Registro</span>
					</button>
				</div>
			</div>

			<!-- Error Alert Dynamic Block -->
			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-1"
				leave-active-class="transition-all duration-150 ease-in"
				leave-to-class="opacity-0 -translate-y-1"
			>
				<div
					v-if="errorMessage"
					class="animate-fade-in rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
				>
					<div class="flex items-center gap-2">
						<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
						<span>{{ errorMessage }}</span>
					</div>
				</div>
			</Transition>
		</form>

		<nuxt-link to="/auth/register" class="text-caption self-center underline">
			Soy <span class="font-semibold">Estudiante o Profesor</span> (Registro normal)
		</nuxt-link>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.register {
		@apply flex w-full max-w-lg flex-col gap-6 rounded-2xl bg-surface-container p-8 sm:min-h-140;
		animation: register-enter 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.step-content {
		animation: step-enter 0.4s ease-out;
	}

	@keyframes register-enter {
		from {
			opacity: 0;
			transform: translateY(20px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes step-enter {
		from {
			opacity: 0;
			transform: translateX(10px);
		}
		to {
			opacity: 1;
			transform: translateX(0);
		}
	}
</style>
