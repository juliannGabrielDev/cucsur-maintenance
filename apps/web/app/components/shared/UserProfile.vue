<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import AvatarEditorModal from '~/components/avatar/AvatarEditorModal.vue';
	import { revokeAvatarPhotoUrl } from '~/composables/useAvatarPhoto';
	import type { AvatarConfig } from '~/constants/avatarConfig';
	import { myProfileSchema } from '~/schemas/users.zod';
	import { useAuthStore } from '~/stores/auth';
	import type { ApiUser } from '~/types/api';
	import { Role } from '~/types/domain.types';
	import { getAvatarPhotoErrorMessage } from '~/utils/avatar-photo-error';
	import { ROLE_CONFIG, TECHNICIAN_SPECIALTY_CONFIG, USER_STATUS_CONFIG } from '~/utils/labels';

	useHead({ title: 'Mi Perfil' });

	const props = withDefaults(
		defineProps<{
			pending?: boolean;
		}>(),
		{
			pending: false,
		},
	);

	const authStore = useAuthStore();
	const { $api } = useNuxtApp();
	const { showToast } = useToast();

	const user = computed(() => authStore.user);
	const isLoading = computed(() => props.pending || !user.value);

	const roleConfig = computed(() =>
		user.value ? ROLE_CONFIG[user.value.role as Role] : undefined,
	);
	const specialtyConfigs = computed(() =>
		(user.value?.specialties ?? [])
			.map((specialty) => TECHNICIAN_SPECIALTY_CONFIG[specialty])
			.filter(Boolean),
	);
	const statusConfig = computed(() =>
		user.value
			? USER_STATUS_CONFIG[String(user.value.isActive) as 'true' | 'false']
			: undefined,
	);

	const parsedAvatarConfig = computed<Partial<AvatarConfig> | null>(() => {
		const avatar = user.value?.avatar;
		if (typeof avatar === 'string') {
			try {
				if (avatar.trim().startsWith('{')) {
					return JSON.parse(avatar);
				}
			} catch (e) {}
		}
		return (avatar as Partial<AvatarConfig> | null) || null;
	});

	const isEditing = ref(false);
	const isAvatarModalOpen = ref(false);
	const showPassword = ref(false);
	const showConfirmPassword = ref(false);
	const isSaving = ref(false);
	const isCancellingEmailChange = ref(false);
	const profileError = ref('');
	const profileNotice = ref('');
	const avatarError = ref('');
	const isPhotoSaving = ref(false);
	const photoError = ref('');

	const { errors, handleSubmit, defineField, setValues } = useForm({
		validationSchema: toTypedSchema(myProfileSchema),
	});

	const [name, nameProps] = defineField('name');
	const [email, emailProps] = defineField('email');
	const [passwordValue, passwordProps] = defineField('password');
	const [confirmPasswordValue, confirmPasswordProps] = defineField('confirmPassword');

	const startEditing = () => {
		profileError.value = '';
		profileNotice.value = '';
		avatarError.value = '';
		setValues({
			name: user.value?.name,
			email: user.value?.email,
			password: '',
			confirmPassword: '',
		});
		isEditing.value = true;
	};

	const cancelEditing = () => {
		profileError.value = '';
		isEditing.value = false;
	};

	const handleAvatarSave = async (newConfig: any) => {
		avatarError.value = '';
		try {
			const updatedUser = await $api<ApiUser>('/users/me/avatar', {
				method: 'PATCH',
				body: newConfig,
			});

			// Sync auth store
			if (authStore.user) {
				authStore.user.avatar = updatedUser.avatar;

				// Sync authUser cookie
				const userCookie = useCookie<any>('authUser');
				userCookie.value = authStore.user;
			}
		} catch (err: any) {
			console.error(err);
			avatarError.value = getAvatarPhotoErrorMessage(err, 'avatar');
		}
	};

	const clearPhotoError = () => {
		photoError.value = '';
	};

	const handleAvatarPhotoUpload = async (file: File) => {
		if (isPhotoSaving.value) return;
		photoError.value = '';
		avatarError.value = '';
		isPhotoSaving.value = true;
		const previousUrl = authStore.user?.avatarPhotoUrl ?? null;
		try {
			const formData = new FormData();
			formData.append('file', file);
			const updatedUser = await $api<ApiUser>('/users/me/avatar-photo', {
				method: 'PUT',
				body: formData,
			});

			if (authStore.user) {
				authStore.user.avatarPhotoUrl = updatedUser.avatarPhotoUrl ?? null;
				const userCookie = useCookie<any>('authUser');
				userCookie.value = authStore.user;
			}
			revokeAvatarPhotoUrl(previousUrl);
			showToast('Tu foto de perfil fue actualizada.');
			isAvatarModalOpen.value = false;
		} catch (err: any) {
			console.error(err);
			photoError.value = getAvatarPhotoErrorMessage(err, 'upload');
		} finally {
			isPhotoSaving.value = false;
		}
	};

	const handleAvatarPhotoDelete = async () => {
		if (isPhotoSaving.value) return;
		photoError.value = '';
		avatarError.value = '';
		isPhotoSaving.value = true;
		const previousUrl = authStore.user?.avatarPhotoUrl ?? null;
		try {
			await $api<{ avatarPhotoUrl: null }>('/users/me/avatar-photo', {
				method: 'DELETE',
			});

			if (authStore.user) {
				authStore.user.avatarPhotoUrl = null;
				const userCookie = useCookie<any>('authUser');
				userCookie.value = authStore.user;
			}
			revokeAvatarPhotoUrl(previousUrl);
			showToast('Foto de perfil eliminada. Se restauró tu avatar ilustrado.');
			isAvatarModalOpen.value = false;
		} catch (err: any) {
			console.error(err);
			photoError.value = getAvatarPhotoErrorMessage(err, 'delete');
		} finally {
			isPhotoSaving.value = false;
		}
	};

	const cancelPendingEmailChange = async () => {
		if (isCancellingEmailChange.value) return;
		profileError.value = '';
		profileNotice.value = '';
		isCancellingEmailChange.value = true;
		try {
			await $api<{ success: boolean }>('/users/me/cancel-email-change', {
				method: 'POST',
			});
			if (authStore.user) {
				authStore.user.pendingEmail = null;
				const userCookie = useCookie<any>('authUser');
				userCookie.value = authStore.user;
			}
			const msg = 'La solicitud de cambio de correo fue cancelada.';
			profileNotice.value = msg;
			showToast(msg);
		} catch (err: any) {
			console.error(err);
			profileError.value =
				err?.data?.message ||
				'No se pudo cancelar el cambio de correo. Intenta nuevamente.';
		} finally {
			isCancellingEmailChange.value = false;
		}
	};

	const saveProfile = handleSubmit(async (values) => {
		if (isSaving.value) return;
		profileError.value = '';
		profileNotice.value = '';

		const payload: Record<string, any> = {};
		if (values.name !== user.value?.name) payload.name = values.name;
		if (values.email !== user.value?.email) payload.email = values.email;
		if (values.password) payload.password = values.password;

		if (Object.keys(payload).length > 0) {
			const previousPending = user.value?.pendingEmail ?? null;
			isSaving.value = true;
			try {
				const updatedUser = await $api<ApiUser>('/users/me/edit', {
					method: 'PATCH',
					body: payload,
				});

				// Update auth store with the new values
				if (authStore.user) {
					authStore.user.name = updatedUser.name;
					authStore.user.email = updatedUser.email;
					authStore.user.pendingEmail = updatedUser.pendingEmail ?? null;

					// Sync authUser cookie
					const userCookie = useCookie<any>('authUser');
					userCookie.value = authStore.user;
				}
				if (
					updatedUser.pendingEmail &&
					(payload.email || updatedUser.pendingEmail !== previousPending)
				) {
					const msg = `Te enviamos un enlace de confirmación a ${updatedUser.pendingEmail}. Tu correo actual seguirá activo hasta que lo verifiques.`;
					profileNotice.value = msg;
					showToast({ message: msg, duration: 8 });
				} else {
					const msg = 'Tu perfil fue actualizado correctamente.';
					profileNotice.value = msg;
					showToast(msg);
				}
				isEditing.value = false;
			} catch (err: any) {
				console.error(err);
				profileError.value =
					err?.data?.message ||
					'No se pudieron guardar los cambios de tu perfil. Intenta nuevamente.';
			} finally {
				isSaving.value = false;
			}
			return;
		}
		isEditing.value = false;
	});

	const joinedDate = computed(() => {
		if (!user.value?.createdAt) return 'Fecha de registro desconocida';
		const date = new Date(user.value.createdAt);
		const formatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
		const formatted = formatter.format(date);
		return `Se unió en ${formatted.charAt(0).toUpperCase() + formatted.slice(1)}`;
	});
</script>

<template>
	<div class="space-y-8 pb-12">
		<h1 class="text-h1--super">Mi Perfil</h1>

		<UserProfileSkeleton v-if="isLoading" />

		<template v-else>
			<header
				class="shadow-medium relative overflow-hidden rounded-3xl border border-outline/20 bg-surface-container p-6 transition-all sm:p-8"
			>
				<!-- Top Gradient Accent Line -->
				<div
					class="absolute inset-x-0 top-0 h-1.5 bg-linear-to-r from-primary to-brutalist-purple"
				></div>

				<div class="flex flex-col gap-6 sm:flex-row sm:items-center">
					<!-- Avatar Display -->
					<div class="relative shrink-0 self-center sm:self-start">
						<UserAvatar
							:avatar="user?.avatar"
							:photo-url="user?.avatarPhotoUrl"
							:alt="user?.name ? `Foto de perfil de ${user.name}` : 'Foto de perfil'"
							size="2xl"
						/>
						<button
							type="button"
							class="btn btn--nothing btn--square absolute right-0 bottom-0 transition-transform hover:scale-105"
							title="Cambiar avatar"
							aria-label="Cambiar avatar"
							@click="isAvatarModalOpen = true"
						>
							<Icon icon="ion:camera-outline" class="text-lg text-on-surface" />
						</button>
					</div>

					<!-- User Info -->
					<div class="flex flex-1 flex-col gap-3 text-center sm:text-left">
						<div>
							<h2
								class="font-super text-2xl leading-tight font-black text-on-surface md:text-3xl"
							>
								{{ user?.name || 'Usuario' }}
							</h2>
							<p class="text-sm font-medium text-on-surface-variant">
								{{ user?.email }}
							</p>
						</div>

						<div
							class="flex flex-wrap items-center justify-center gap-2 sm:justify-start"
						>
							<Chip
								v-if="roleConfig"
								:icon="roleConfig.icon"
								:label="roleConfig.label"
								:bg-color="roleConfig.color"
								:text-color="roleConfig.textColor"
							/>
							<span v-else class="text-sm text-on-surface-variant italic"
								>Sin rol</span
							>
							<Chip
								v-if="statusConfig"
								:icon="statusConfig.icon"
								:label="statusConfig.label"
								:bg-color="statusConfig.color"
								:text-color="statusConfig.textColor"
							/>
						</div>
						<div
							v-if="user?.role === Role.TECHNICIAN && specialtyConfigs.length > 0"
							class="space-y-2"
						>
							<p class="text-sm font-bold text-on-surface-variant">Especialidades:</p>
							<div
								class="flex flex-wrap items-center justify-center gap-2 sm:justify-start"
							>
								<Chip
									v-for="specialtyConfig in specialtyConfigs"
									:key="specialtyConfig.icon"
									:icon="specialtyConfig.icon"
									:label="specialtyConfig.label"
									:bg-color="specialtyConfig.color"
									:text-color="specialtyConfig.textColor"
									icon-only
								/>
							</div>
						</div>
						<div
							class="mt-1 flex flex-wrap items-center justify-center gap-3 sm:justify-start"
						>
							<div
								class="inline-flex items-center gap-2 rounded-xl border border-outline/15 bg-surface-bright px-3 py-1.5 text-xs font-semibold text-on-surface shadow-sm"
							>
								<Icon
									icon="ion:business-outline"
									width="18"
									class="shrink-0 text-on-surface"
								/>
								<span>{{ user?.department?.name || 'Sin departamento' }}</span>
							</div>
							<div
								class="inline-flex items-center gap-2 rounded-xl border border-outline/15 bg-surface-bright px-3 py-1.5 text-xs font-semibold text-on-surface shadow-sm"
							>
								<Icon
									icon="ion:calendar-outline"
									width="18"
									class="shrink-0 text-on-surface"
								/>
								<span>{{ joinedDate }}</span>
							</div>
						</div>
					</div>
				</div>
			</header>

			<div
				v-if="avatarError"
				role="alert"
				class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
			>
				<div class="flex items-center gap-2">
					<Icon icon="ion:alert-circle-outline" class="shrink-0" width="20" height="20" />
					<span>{{ avatarError }}</span>
				</div>
			</div>

			<!-- Section 1: Account Info -->
			<section class="brutalist-section border-b-brutalist-cyan">
				<div class="mb-6 flex justify-end">
					<button
						v-if="!isEditing"
						class="btn btn--compact uppercase"
						@click="startEditing"
					>
						<Icon icon="ion:pencil" width="20" />
						Editar
					</button>
				</div>
				<div class="mb-6 flex items-center gap-2">
					<Icon icon="ion:person-outline" class="text-lg text-on-surface" />
					<h2 class="text-xl font-bold">Información de la Cuenta</h2>
				</div>

				<div v-if="!isEditing" class="space-y-6">
					<div
						v-if="profileNotice"
						role="status"
						aria-live="polite"
						class="rounded-xl border-2 border-primary bg-primary/10 p-3 text-sm font-semibold text-on-surface"
					>
						<div class="flex items-start gap-2">
							<Icon
								icon="ion:information-circle-outline"
								class="mt-0.5 shrink-0 text-primary"
								width="20"
								height="20"
							/>
							<span>{{ profileNotice }}</span>
						</div>
					</div>

					<div
						v-if="user?.pendingEmail"
						role="status"
						aria-live="polite"
						class="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-secondary bg-secondary/10 p-4 text-sm text-on-surface"
					>
						<div class="flex items-start gap-2">
							<Icon
								icon="ion:mail-unread-outline"
								class="mt-0.5 shrink-0 text-secondary"
								width="20"
								height="20"
							/>
							<div>
								<p class="font-bold">Cambio de correo pendiente de verificación</p>
								<p class="text-on-surface-variant">
									Revisa la bandeja de
									<strong class="text-on-surface">{{ user.pendingEmail }}</strong>
									para confirmar el cambio. Tu correo actual seguirá activo mientras tanto.
								</p>
							</div>
						</div>
						<button
							type="button"
							class="btn btn--nothing btn--compact uppercase"
							:disabled="isCancellingEmailChange"
							@click="cancelPendingEmailChange"
						>
							{{ isCancellingEmailChange ? 'Cancelando...' : 'Cancelar cambio' }}
						</button>
					</div>

					<div
						v-if="profileError"
						role="alert"
						class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
					>
						<div class="flex items-center gap-2">
							<Icon icon="ion:alert-circle-outline" width="20" height="20" />
							<span>{{ profileError }}</span>
						</div>
					</div>

					<div class="grid grid-cols-1 gap-6 text-sm md:grid-cols-2">
						<div class="flex flex-col gap-1">
							<span class="font-bold text-on-surface-variant">Nombre Completo</span>
							<span class="text-base font-medium">{{ user?.name }}</span>
						</div>
						<div class="flex flex-col gap-1">
							<span class="font-bold text-on-surface-variant">Correo Electrónico</span>
							<span class="text-base font-medium">{{ user?.email }}</span>
						</div>
						<div class="flex flex-col gap-1">
							<span class="font-bold text-on-surface-variant">Contraseña</span>
							<span class="text-base font-medium">••••••••</span>
						</div>
						<div class="flex flex-col gap-1">
							<span class="font-bold text-on-surface-variant">Avatar Seleccionado</span>
							<span class="text-base font-medium">Avatar Personalizado</span>
						</div>
					</div>
				</div>

				<form v-else class="space-y-4" @submit.prevent="saveProfile">
					<div
						v-if="profileError"
						role="alert"
						class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
					>
						<div class="flex items-center gap-2">
							<Icon icon="ion:alert-circle-outline" width="20" height="20" />
							<span>{{ profileError }}</span>
						</div>
					</div>
					<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
						<!-- Name -->
						<div class="input-group mb-0">
							<label class="input-label">Nombre Completo</label>
							<div class="input-box" :class="{ 'input-box--error': errors.name }">
								<span class="input-icon">
									<Icon icon="ion:person-outline" width="24" />
								</span>
								<input
									v-model="name"
									v-bind="nameProps"
									type="text"
									class="input-field"
									placeholder="Nombre"
								/>
							</div>
							<span v-if="errors.name" class="input-error">{{ errors.name }}</span>
						</div>

						<!-- Email -->
						<div class="input-group mb-0">
							<label class="input-label">Correo Electrónico</label>
							<div class="input-box" :class="{ 'input-box--error': errors.email }">
								<span class="input-icon">
									<Icon icon="ion:mail-outline" width="24" />
								</span>
								<input
									v-model="email"
									v-bind="emailProps"
									type="email"
									class="input-field"
									placeholder="Correo"
								/>
							</div>
							<span v-if="errors.email" class="input-error">{{ errors.email }}</span>
						</div>

						<!-- Avatar Selection trigger -->
						<div class="input-group mb-0">
							<label class="input-label">Avatar</label>
							<div class="flex items-center gap-4">
								<UserAvatar
									:avatar="user?.avatar"
									:photo-url="user?.avatarPhotoUrl"
									:alt="user?.name ? `Foto de perfil de ${user.name}` : 'Foto de perfil'"
									size="lg"
								/>
								<button
									type="button"
									class="btn btn--secondary btn--compact uppercase"
									@click="isAvatarModalOpen = true"
								>
									Cambiar Avatar
								</button>
							</div>
						</div>
					</div>

					<hr class="my-6 border-t-2 border-dashed border-outline-variant" />
					<h3 class="mb-4 text-lg font-bold">Actualizar Contraseña</h3>

					<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
						<div class="input-group mb-0">
							<label class="input-label">Nueva Contraseña</label>
							<div class="input-box" :class="{ 'input-box--error': errors.password }">
								<span class="input-icon">
									<Icon icon="ion:key-outline" width="24" />
								</span>
								<input
									v-model="passwordValue"
									v-bind="passwordProps"
									:type="showPassword ? 'text' : 'password'"
									class="input-field"
									placeholder="Opcional (mín. 8 caracteres)"
								/>
								<button
									type="button"
									class="input-toggle"
									@click="showPassword = !showPassword"
								>
									<Icon
										:icon="
											showPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'
										"
										width="24"
									/>
								</button>
							</div>
							<span v-if="errors.password" class="input-error">{{
								errors.password
							}}</span>
						</div>

						<div class="input-group mb-0">
							<label class="input-label">Confirmar Contraseña</label>
							<div
								class="input-box"
								:class="{ 'input-box--error': errors.confirmPassword }"
							>
								<span class="input-icon">
									<Icon icon="ion:shield-checkmark-outline" width="24" />
								</span>
								<input
									v-model="confirmPasswordValue"
									v-bind="confirmPasswordProps"
									:type="showConfirmPassword ? 'text' : 'password'"
									class="input-field"
									placeholder="••••••••"
								/>
								<button
									type="button"
									class="input-toggle"
									@click="showConfirmPassword = !showConfirmPassword"
								>
									<Icon
										:icon="
											showConfirmPassword
												? 'ion:eye-off-outline'
												: 'ion:eye-outline'
										"
										width="24"
									/>
								</button>
							</div>
							<span v-if="errors.confirmPassword" class="input-error">{{
								errors.confirmPassword
							}}</span>
						</div>
					</div>

					<div class="mt-6 flex justify-end gap-2 pt-4">
						<button
							type="button"
							class="btn btn--nothing uppercase"
							:disabled="isSaving"
							@click="cancelEditing"
						>
							Cancelar
						</button>
						<button
							type="submit"
							class="btn btn--primary uppercase"
							:disabled="isSaving"
						>
							<Icon icon="ion:save" width="24" />
							{{ isSaving ? 'Guardando...' : 'Guardar' }}
						</button>
					</div>
				</form>
			</section>

			<!-- Avatar Selector Modal -->
			<AvatarEditorModal
				v-model="isAvatarModalOpen"
				:initial-config="parsedAvatarConfig"
				:current-photo-url="user?.avatarPhotoUrl"
				:is-photo-saving="isPhotoSaving"
				:photo-error="photoError"
				@save="handleAvatarSave"
				@upload-photo="handleAvatarPhotoUpload"
				@delete-photo="handleAvatarPhotoDelete"
				@clear-photo-error="clearPhotoError"
			/>
		</template>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";
</style>
