<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { computed, ref, watch } from 'vue';
	import * as z from 'zod';
	import { formatDateShort } from '~/lib/utils';
	import { userAccountSchema } from '~/schemas/users.zod';
	import { useAuthStore } from '~/stores/auth';
	import type { ApiUser } from '~/types/api';
	import {
		Campus,
		FaultCategory,
		ImpactLevel,
		Priority,
		ReportStatus,
		ReportType,
		Role,
		ServiceCategory,
		TechnicianSpecialty,
	} from '~/types/domain.types';
	import {
		CAMPUS_LABELS,
		FAULT_CATEGORY_CONFIG,
		getCategoryConfig,
		IMPACT_CONFIG,
		IMPACT_LABELS,
		PRIORITY_LABELS,
		ROLE_CONFIG,
		ROLE_LABELS,
		SERVICE_CATEGORY_CONFIG,
		SPECIALTY_LABELS,
		STATUS_CONFIG,
		TECHNICIAN_SPECIALTY_CONFIG,
		USER_STATUS_CONFIG,
	} from '~/utils/labels';

	const props = defineProps({
		userId: {
			type: String,
			required: true,
		},
	});

	const authStore = useAuthStore();
	const viewerRole = computed(() => (authStore.user?.role as Role) || Role.MEMBER);
	const router = useRouter();

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.state?.back) {
			router.back();
		} else {
			navigateTo(viewerRole.value === Role.MANAGER ? '/manager/users' : '/head/users');
		}
	}

	const { $api } = useNuxtApp();
	const {
		data: user,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiUser>(`user-detail-${props.userId}`, () =>
		$api(`/users/${props.userId}/view`),
	);

	const roleConfig = computed(() =>
		user.value ? ROLE_CONFIG[user.value.role as Role] : undefined,
	);
	const specialtyConfigs = computed(() =>
		(user.value?.specialties ?? [])
			.map((specialty) => TECHNICIAN_SPECIALTY_CONFIG[specialty])
			.filter(Boolean),
	);
	const userStatusConfig = computed(() =>
		user.value
			? USER_STATUS_CONFIG[String(user.value.isActive) as 'true' | 'false']
			: undefined,
	);

	// --- Area 3 Modal state ---
	const isDepartmentModalOpen = ref(false);
	const selectedDepartmentName = ref<string | null>(null);

	// --- Area 1: Account Info ---
	const isEditingAccount = ref(false);
	const isSavingAccount = ref(false);
	const accountErrorMsg = ref('');
	const showPassword = ref(false);
	const showConfirmPassword = ref(false);

	const {
		errors: accountErrors,
		handleSubmit: handleAccountSubmit,
		defineField: defineAccountField,
		setValues: setAccountValues,
	} = useForm({ validationSchema: toTypedSchema(userAccountSchema) });

	const [name, nameProps] = defineAccountField('name');
	const [email, emailProps] = defineAccountField('email');
	const [isActive, isActiveProps] = defineAccountField('isActive');
	const [passwordValue, passwordProps] = defineAccountField('password');
	const [confirmPasswordValue, confirmPasswordProps] = defineAccountField('confirmPassword');

	const startEditingAccount = () => {
		accountErrorMsg.value = '';
		setAccountValues({
			name: user.value?.name,
			email: user.value?.email,
			isActive: user.value?.isActive,
			password: '',
			confirmPassword: '',
		});
		isEditingAccount.value = true;
	};

	const cancelEditingAccount = () => {
		accountErrorMsg.value = '';
		isEditingAccount.value = false;
	};

	const saveAccount = handleAccountSubmit(async (values) => {
		if (isSavingAccount.value) return;
		accountErrorMsg.value = '';
		const payload: Record<string, any> = {};
		if (values.name !== user.value?.name) payload.name = values.name;
		if (values.email !== user.value?.email) payload.email = values.email;
		if (values.isActive !== user.value?.isActive) payload.isActive = values.isActive;
		if (values.password) payload.password = values.password;

		if (Object.keys(payload).length === 0) {
			isEditingAccount.value = false;
			return;
		}

		isSavingAccount.value = true;
		try {
			await $api(`/users/${props.userId}/edit`, { method: 'PATCH', body: payload });
			await refresh();
			isEditingAccount.value = false;
		} catch (err: any) {
			const msg = err?.data?.message;
			accountErrorMsg.value = Array.isArray(msg)
				? msg.join(' ')
				: msg ||
					err?.message ||
					'No se pudo actualizar la información de la cuenta. Inténtalo de nuevo.';
		} finally {
			isSavingAccount.value = false;
		}
	});

	// --- Area 2: Role Info ---
	const isEditingRole = ref(false);
	const roleErrorMsg = ref('');
	const roleSchema = z
		.object({
			role: z.nativeEnum(Role),
			specialties: z.array(z.nativeEnum(TechnicianSpecialty)).optional(),
		})
		.refine(
			(data) => {
				if (data.role === Role.TECHNICIAN) {
					return !!data.specialties?.length;
				}
				return true;
			},
			{
				message: 'Selecciona al menos una especialidad para el rol de Técnico',
				path: ['specialties'],
			},
		);

	const {
		errors: roleErrors,
		handleSubmit: handleRoleSubmit,
		defineField: defineRoleField,
		setValues: setRoleValues,
	} = useForm({ validationSchema: toTypedSchema(roleSchema) });

	const [role, roleProps] = defineRoleField('role');
	const [specialties] = defineRoleField('specialties');

	const startEditingRole = () => {
		roleErrorMsg.value = '';
		setRoleValues({
			role: user.value?.role,
			specialties: user.value?.specialties ?? [],
		});
		isEditingRole.value = true;
	};

	watch(role, (newRole) => {
		if (newRole === Role.TECHNICIAN && !specialties.value?.length) {
			specialties.value = [TechnicianSpecialty.GENERAL];
		}
	});

	const allSpecialties = Object.values(TechnicianSpecialty);

	function toggleSpecialty(spec: TechnicianSpecialty) {
		const current = specialties.value ?? [];
		specialties.value = current.includes(spec)
			? current.filter((s) => s !== spec)
			: [...current, spec];
	}

	const cancelEditingRole = () => {
		roleErrorMsg.value = '';
		isEditingRole.value = false;
	};

	const sameSpecialties = (
		a: TechnicianSpecialty[] | undefined,
		b: TechnicianSpecialty[] | undefined,
	) => (a ?? []).length === (b ?? []).length && (a ?? []).every((s) => (b ?? []).includes(s));

	const saveRole = handleRoleSubmit(async (values) => {
		roleErrorMsg.value = '';
		if (
			values.role !== user.value?.role ||
			!sameSpecialties(values.specialties, user.value?.specialties)
		) {
			try {
				await $api(`/users/${props.userId}/edit/role`, {
					method: 'PATCH',
					body: {
						role: values.role,
						specialties:
							values.role === Role.TECHNICIAN ? values.specialties : undefined,
					},
				});
				await refresh();
				isEditingRole.value = false;
			} catch (err: any) {
				console.error(err);
				roleErrorMsg.value =
					err?.data?.message ||
					err?.message ||
					'No se pudo actualizar el rol del usuario';
			}
		} else {
			isEditingRole.value = false;
		}
	});

	const showDeptHeadLeavingDisclaimer = computed(() => {
		return user.value?.role === Role.DEPARTMENT_HEAD && role.value !== Role.DEPARTMENT_HEAD;
	});

	const showTechnicianLeavingDisclaimer = computed(() => {
		return user.value?.role === Role.TECHNICIAN && role.value !== Role.TECHNICIAN;
	});

	const showDeptHeadNoDeptError = computed(() => {
		return role.value === Role.DEPARTMENT_HEAD && !user.value?.departmentId;
	});

	// --- Area 3: Department Info ---
	const isEditingDepartment = ref(false);
	const departmentErrorMsg = ref('');
	const departmentSchema = z.object({
		departmentId: z.string().nullable().optional(),
	});

	const {
		handleSubmit: handleDepartmentSubmit,
		defineField: defineDepartmentField,
		setValues: setDepartmentValues,
	} = useForm({ validationSchema: toTypedSchema(departmentSchema) });

	const [departmentId] = defineDepartmentField('departmentId');

	const startEditingDepartment = () => {
		departmentErrorMsg.value = '';
		setDepartmentValues({ departmentId: user.value?.department?.id || 'null' });
		selectedDepartmentName.value = user.value?.department?.name || 'Sin área';
		isEditingDepartment.value = true;
	};

	const onSelectDepartmentFromModal = (dep: any) => {
		if (!dep) {
			setDepartmentValues({ departmentId: 'null' });
			selectedDepartmentName.value = 'Sin área';
		} else {
			setDepartmentValues({ departmentId: dep.id });
			selectedDepartmentName.value = dep.name;
		}
	};

	const cancelEditingDepartment = () => {
		departmentErrorMsg.value = '';
		isEditingDepartment.value = false;
	};

	const saveDepartment = handleDepartmentSubmit(async (values) => {
		departmentErrorMsg.value = '';
		const currentDepId = user.value?.department?.id || null;
		const newDepId = values.departmentId === 'null' ? null : values.departmentId || null;

		if (newDepId !== currentDepId) {
			try {
				await $api(`/users/${props.userId}/edit/department`, {
					method: 'PATCH',
					body: { departmentId: newDepId },
				});
				await refresh();
				isEditingDepartment.value = false;
			} catch (err: any) {
				console.error(err);
				departmentErrorMsg.value =
					err?.data?.message || err?.message || 'No se pudo asignar el área';
			}
		} else {
			isEditingDepartment.value = false;
		}
	});

	const joinedDate = computed(() => {
		if (!user.value?.createdAt) return 'Fecha desconocida';
		const date = new Date(user.value.createdAt);
		const formatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
		const formatted = formatter.format(date);
		return `Se unió en ${formatted.charAt(0).toUpperCase() + formatted.slice(1)}`;
	});

	// Reports list state and fetch
	const activeTab = ref<ReportType>(ReportType.FAULT);

	const reportsPage = ref(1);
	const reportsSearchInput = ref('');
	const reportsSearch = ref('');
	const reportsStatusFilter = ref('all');
	const reportsCategoryFilter = ref('all');
	const reportsSedeFilter = ref('all');
	const reportsPriorityFilter = ref('all');
	const reportsImpactFilter = ref('all');
	const reportsStartDateFilter = ref('');
	const reportsEndDateFilter = ref('');

	let reportsSearchTimeout: any;
	watch(reportsSearchInput, (newVal) => {
		clearTimeout(reportsSearchTimeout);
		reportsSearchTimeout = setTimeout(() => {
			reportsSearch.value = newVal;
			reportsPage.value = 1;
		}, 500);
	});

	watch(activeTab, () => {
		reportsCategoryFilter.value = 'all';
	});

	watch(
		[
			activeTab,
			reportsStatusFilter,
			reportsCategoryFilter,
			reportsSedeFilter,
			reportsPriorityFilter,
			reportsImpactFilter,
			reportsStartDateFilter,
			reportsEndDateFilter,
		],
		() => {
			reportsPage.value = 1;
		},
	);

	const hasActiveReportsFilters = computed(() => {
		return (
			reportsStatusFilter.value !== 'all' ||
			reportsCategoryFilter.value !== 'all' ||
			reportsSedeFilter.value !== 'all' ||
			reportsPriorityFilter.value !== 'all' ||
			reportsImpactFilter.value !== 'all' ||
			reportsStartDateFilter.value !== '' ||
			reportsEndDateFilter.value !== ''
		);
	});

	function clearAllReportsFilters() {
		reportsStatusFilter.value = 'all';
		reportsCategoryFilter.value = 'all';
		reportsSedeFilter.value = 'all';
		reportsPriorityFilter.value = 'all';
		reportsImpactFilter.value = 'all';
		reportsStartDateFilter.value = '';
		reportsEndDateFilter.value = '';
	}

	const {
		data: reportsResponse,
		pending: reportsPending,
		error: reportsError,
	} = await useAsyncData<any>(
		`user-reports-${props.userId}`,
		() =>
			$api('/reports/list', {
				query: {
					createdById: props.userId,
					page: reportsPage.value,
					search: reportsSearch.value || undefined,
					type: activeTab.value,
					status:
						reportsStatusFilter.value === 'all' ? undefined : reportsStatusFilter.value,
					category:
						reportsCategoryFilter.value === 'all'
							? undefined
							: reportsCategoryFilter.value,
					sede: reportsSedeFilter.value === 'all' ? undefined : reportsSedeFilter.value,
					priority:
						reportsPriorityFilter.value === 'all'
							? undefined
							: reportsPriorityFilter.value,
					impact:
						reportsImpactFilter.value === 'all' ? undefined : reportsImpactFilter.value,
					startDate: reportsStartDateFilter.value || undefined,
					endDate: reportsEndDateFilter.value || undefined,
				},
			}),
		{
			watch: [
				reportsPage,
				reportsSearch,
				activeTab,
				reportsStatusFilter,
				reportsCategoryFilter,
				reportsSedeFilter,
				reportsPriorityFilter,
				reportsImpactFilter,
				reportsStartDateFilter,
				reportsEndDateFilter,
			],
		},
	);

	const reports = computed(() => reportsResponse.value?.data ?? []);
	const reportsMeta = computed(() => reportsResponse.value?.meta);

	const faultCategoryConfig = FAULT_CATEGORY_CONFIG;
	const serviceCategoryConfig = SERVICE_CATEGORY_CONFIG;
	const activeReportsCategoryConfig = computed(() =>
		getCategoryConfig(reportsCategoryFilter.value),
	);
	const statusConfig = STATUS_CONFIG;

	const priorityLoading = ref(false);
	async function updateReportPriority(reportId: string, priority: string) {
		if (priorityLoading.value) return;
		priorityLoading.value = true;
		try {
			await $api(`/reports/${reportId}/priority`, {
				method: 'PATCH',
				body: { priority },
			});
		} catch (e) {
			console.error('Error al actualizar la prioridad:', e);
		} finally {
			priorityLoading.value = false;
		}
	}

	const getReportRoute = (reportId: string) => {
		return viewerRole.value === Role.MANAGER
			? `/manager/reports/${reportId}`
			: `/head/reports/${reportId}`;
	};
</script>

<template>
	<div class="space-y-8 pb-12">
		<header
			class="shadow-medium relative overflow-hidden rounded-3xl border border-outline/20 bg-surface-container p-6 transition-all sm:p-8"
		>
			<!-- Top Gradient Accent Line -->
			<div
				class="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary to-brutalist-purple"
			></div>

			<!-- Breadcrumb -->
			<div
				class="mb-5 flex items-center justify-between border-b border-outline-variant/20 pb-3"
			>
				<span class="text-sm font-medium text-on-surface-variant">
					<template v-if="viewerRole === Role.MANAGER">
						<NuxtLink
							to="/manager/users"
							@click.prevent="handleBack"
							class="underline hover:text-on-surface cursor-pointer"
						>Usuarios</NuxtLink>
						/ {{ user?.name || 'Usuario' }}
					</template>
					<template v-else>
						<NuxtLink
							to="/head/users"
							@click.prevent="handleBack"
							class="underline hover:text-on-surface cursor-pointer"
						>Usuarios</NuxtLink>
						/ {{ user?.name || 'Usuario' }}
					</template>
				</span>
			</div>

			<!-- Main Header Info -->
			<div class="flex flex-col gap-6 sm:flex-row sm:items-center">
				<!-- Avatar Display -->
				<div class="relative shrink-0 self-center sm:self-start">
					<UserAvatar :avatar="user?.avatar" :photo-url="user?.avatarPhotoUrl" size="2xl" />
				</div>

				<!-- User Info -->
				<div class="flex flex-1 flex-col gap-3 text-center sm:text-left">
					<div>
						<h1
							class="font-super text-2xl leading-tight font-black text-on-surface md:text-3xl"
						>
							{{ user?.name || 'Usuario' }}
						</h1>
						<p class="text-sm font-medium text-on-surface-variant">{{ user?.email }}</p>
					</div>

					<div class="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
						<Chip
							v-if="roleConfig"
							:icon="roleConfig.icon"
							:label="roleConfig.label"
							:bg-color="roleConfig.color"
							:text-color="roleConfig.textColor"
						/>
						<span v-else class="text-sm text-on-surface-variant italic">Sin rol</span>
						<Chip
							v-if="userStatusConfig"
							:icon="userStatusConfig.icon"
							:label="userStatusConfig.label"
							:bg-color="userStatusConfig.color"
							:text-color="userStatusConfig.textColor"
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
							<NuxtLink
								v-if="viewerRole === Role.MANAGER && user?.department?.name"
								:to="`/manager/departments/${user?.department?.id}`"
								class="font-medium underline hover:text-primary"
							>
								{{ user?.department?.name }}
							</NuxtLink>
							<span v-else>{{ user?.department?.name || 'Sin área' }}</span>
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

		<!-- Area 1: Account Info -->
		<section class="brutalist-section">
			<div class="mb-6 flex justify-end">
				<button
					v-if="!isEditingAccount"
					class="btn btn--compact uppercase"
					@click="startEditingAccount"
				>
					<Icon icon="ion:pencil" width="20" />
					Editar
				</button>
			</div>
			<div class="mb-6 flex items-center gap-2">
				<Icon icon="ion:person-outline" class="text-2xl text-on-surface" />
				<h2 class="text-xl font-bold">Información de la Cuenta</h2>
			</div>

			<div v-if="!isEditingAccount" class="grid grid-cols-1 gap-6 text-sm md:grid-cols-2">
				<div class="flex flex-col gap-1">
					<span class="font-bold text-on-surface-variant">Nombre Completo</span>
					<span class="text-base font-medium">{{ user?.name }}</span>
				</div>
				<div class="flex flex-col gap-1">
					<span class="font-bold text-on-surface-variant">Correo Electrónico</span>
					<span class="text-base font-medium">{{ user?.email }}</span>
				</div>
				<div class="flex flex-col gap-1">
					<span class="font-bold text-on-surface-variant">Estado de la Cuenta</span>
					<span class="text-base font-medium">{{
						user?.isActive ? 'Activo' : 'Inactivo'
					}}</span>
				</div>
				<div class="flex flex-col gap-1">
					<span class="font-bold text-on-surface-variant">Contraseña</span>
					<span class="text-base font-medium">••••••••</span>
				</div>
			</div>

			<form v-else class="space-y-4" novalidate @submit.prevent="saveAccount">
				<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
					<div class="input-group mb-0">
						<label for="user-name" class="input-label">Nombre Completo</label>
						<div class="input-box" :class="{ 'input-box--error': accountErrors.name }">
							<span class="input-icon"
								><Icon icon="ion:person-outline" width="24"
							/></span>
							<input
								id="user-name"
								v-model="name"
								v-bind="nameProps"
								type="text"
								class="input-field"
								placeholder="Nombre"
							/>
						</div>
						<span v-if="accountErrors.name" role="alert" class="input-error">{{
							accountErrors.name
						}}</span>
					</div>
					<div class="input-group mb-0">
						<label for="user-email" class="input-label">Correo Electrónico</label>
						<div class="input-box" :class="{ 'input-box--error': accountErrors.email }">
							<span class="input-icon"
								><Icon icon="ion:mail-outline" width="24"
							/></span>
							<input
								id="user-email"
								v-model="email"
								v-bind="emailProps"
								type="email"
								class="input-field"
								placeholder="Correo"
							/>
						</div>
						<span v-if="accountErrors.email" role="alert" class="input-error">{{
							accountErrors.email
						}}</span>
					</div>
					<div class="input-group mb-0">
						<label for="user-is-active" class="input-label">Estado de la Cuenta</label>
						<select
							id="user-is-active"
							v-model="isActive"
							v-bind="isActiveProps"
							class="select w-full"
						>
							<option :value="true">Activo</option>
							<option :value="false">Inactivo</option>
						</select>
					</div>
				</div>

				<hr class="my-6 border-t-2 border-dashed border-outline-variant" />
				<h3 class="mb-4 text-lg font-bold">Actualizar Contraseña</h3>

				<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
					<div class="input-group mb-0">
						<label for="user-password" class="input-label">Nueva Contraseña</label>
						<div
							class="input-box"
							:class="{ 'input-box--error': accountErrors.password }"
						>
							<span class="input-icon"
								><Icon icon="ion:key-outline" width="24"
							/></span>
							<input
								id="user-password"
								v-model="passwordValue"
								v-bind="passwordProps"
								:type="showPassword ? 'text' : 'password'"
								class="input-field"
								placeholder="Opcional"
							/>
							<button
								type="button"
								class="input-toggle"
								:aria-label="
									showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
								"
								@click="showPassword = !showPassword"
							>
								<Icon
									:icon="showPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'"
									width="24"
								/>
							</button>
						</div>
						<span v-if="accountErrors.password" role="alert" class="input-error">{{
							accountErrors.password
						}}</span>
					</div>
					<div class="input-group mb-0">
						<label for="user-confirm-password" class="input-label"
							>Confirmar Contraseña</label
						>
						<div
							class="input-box"
							:class="{ 'input-box--error': accountErrors.confirmPassword }"
						>
							<span class="input-icon"
								><Icon icon="ion:shield-checkmark-outline" width="24"
							/></span>
							<input
								id="user-confirm-password"
								v-model="confirmPasswordValue"
								v-bind="confirmPasswordProps"
								:type="showConfirmPassword ? 'text' : 'password'"
								class="input-field"
								placeholder="Opcional"
							/>
							<button
								type="button"
								class="input-toggle"
								:aria-label="
									showConfirmPassword
										? 'Ocultar confirmación de contraseña'
										: 'Mostrar confirmación de contraseña'
								"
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
						<span
							v-if="accountErrors.confirmPassword"
							role="alert"
							class="input-error"
							>{{ accountErrors.confirmPassword }}</span
						>
					</div>
				</div>

				<p
					v-if="accountErrorMsg"
					role="alert"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
				>
					{{ accountErrorMsg }}
				</p>

				<div class="mt-6 flex justify-end gap-2 pt-4">
					<button
						type="button"
						class="btn btn--nothing uppercase"
						:disabled="isSavingAccount"
						@click="cancelEditingAccount"
					>
						Cancelar
					</button>
					<button
						type="submit"
						class="btn btn--primary uppercase"
						:disabled="isSavingAccount"
					>
						<Icon icon="ion:save" width="24" />
						{{ isSavingAccount ? 'Guardando...' : 'Guardar' }}
					</button>
				</div>
			</form>
		</section>

		<!-- Area 2: Role Info (Manager only) -->
		<section
			v-if="viewerRole === Role.MANAGER"
			class="brutalist-section border-b-brutalist-purple"
		>
			<div class="mb-6 flex justify-end">
				<button
					v-if="!isEditingRole"
					class="btn btn--compact uppercase"
					@click="startEditingRole"
				>
					<Icon icon="ion:pencil" width="20" />
					Editar
				</button>
			</div>
			<div class="mb-6 flex items-center gap-2">
				<Icon icon="ion:shield-outline" class="text-2xl text-brutalist-purple" />
				<h2 class="text-xl font-bold">Rol y Permisos</h2>
			</div>

			<div v-if="!isEditingRole" class="flex flex-col gap-2 text-sm">
				<div>
					<span class="font-bold text-on-surface-variant">Rol Actual</span>
					<p class="text-base font-medium">{{ ROLE_LABELS[user?.role as Role] }}</p>
				</div>
				<div v-if="user?.role === Role.TECHNICIAN && user?.specialties?.length">
					<span class="font-bold text-on-surface-variant">Especialidad</span>
					<div class="mt-1 flex flex-wrap gap-1.5">
						<Chip
							v-for="spec in user.specialties"
							:key="spec"
							:icon="TECHNICIAN_SPECIALTY_CONFIG[spec]?.icon"
							:label="SPECIALTY_LABELS[spec] || spec"
							:bg-color="TECHNICIAN_SPECIALTY_CONFIG[spec]?.color"
							:text-color="TECHNICIAN_SPECIALTY_CONFIG[spec]?.textColor"
							icon-only
						/>
					</div>
				</div>
			</div>

			<form v-else class="space-y-4" @submit.prevent="saveRole">
				<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
					<div class="input-group mb-0 max-w-sm">
						<label class="input-label">Seleccionar Rol</label>
						<select id="role" v-model="role" v-bind="roleProps" class="select w-full">
							<option :value="Role.MEMBER">{{ ROLE_LABELS.MEMBER }}</option>
							<option :value="Role.DEPARTMENT_HEAD">
								{{ ROLE_LABELS.DEPARTMENT_HEAD }}
							</option>
							<option :value="Role.TECHNICIAN">{{ ROLE_LABELS.TECHNICIAN }}</option>
							<option :value="Role.MANAGER">{{ ROLE_LABELS.MANAGER }}</option>
						</select>
					</div>

					<div v-if="role === Role.TECHNICIAN" class="input-group mb-0">
						<label class="input-label">Especialidades del Técnico<span>*</span></label>
						<div class="flex flex-wrap gap-2">
							<button
								v-for="spec in allSpecialties"
								:key="spec"
								type="button"
								class="tag p-2 transition-all active:shadow-none"
								:class="{ 'text-on-surface-variant': !specialties?.includes(spec) }"
								:style="
									specialties?.includes(spec)
										? {
												backgroundColor:
													TECHNICIAN_SPECIALTY_CONFIG[spec].color,
												color: TECHNICIAN_SPECIALTY_CONFIG[spec].textColor,
											}
										: {}
								"
								@click="toggleSpecialty(spec)"
							>
								<Icon
									:icon="TECHNICIAN_SPECIALTY_CONFIG[spec].icon"
									class="shrink-0 text-sm"
								/>
								{{ TECHNICIAN_SPECIALTY_CONFIG[spec].label }}
							</button>
						</div>
						<span v-if="roleErrors.specialties" class="input-error">
							{{ roleErrors.specialties }}
						</span>
					</div>
				</div>

				<!-- Disclaimers -->
				<div
					v-if="showDeptHeadLeavingDisclaimer"
					class="mt-4 flex gap-3 rounded-xl border-2 border-amber-500 bg-amber-500/10 p-4 text-amber-600 dark:text-amber-400"
				>
					<Icon icon="ion:warning-outline" class="shrink-0 text-3xl" />
					<div>
						<h4 class="font-bold">Aviso sobre cambio de rol</h4>
						<p class="text-sm font-medium">
							Al cambiar el rol de este usuario fuera de
							<strong>Jefe de Área</strong>, el área que encabeza quedará sin jefe
							asignado.
						</p>
					</div>
				</div>

				<div
					v-if="showTechnicianLeavingDisclaimer"
					class="mt-4 flex gap-3 rounded-xl border-2 border-amber-500 bg-amber-500/10 p-4 text-amber-600 dark:text-amber-400"
				>
					<Icon icon="ion:warning-outline" class="shrink-0 text-3xl" />
					<div>
						<h4 class="font-bold">Aviso sobre desasignación de reportes</h4>
						<p class="text-sm font-medium">
							Al retirar el rol de <strong>Técnico</strong>, se desasignarán todos los
							reportes activos del usuario (pasando a estado Aprobado para
							reasignación) y se limpiará su especialidad.
						</p>
					</div>
				</div>

				<div
					v-if="showDeptHeadNoDeptError"
					class="mt-4 flex gap-3 rounded-xl border-2 border-danger bg-danger/10 p-4 text-danger"
				>
					<Icon icon="ion:alert-circle-outline" class="shrink-0 text-3xl" />
					<div>
						<h4 class="font-bold">Requisito de Área</h4>
						<p class="text-sm font-medium">
							El usuario debe pertenecer a un área para ser asignado como
							<strong>Jefe de Área</strong>. Asigna primero un área abajo antes de
							guardar este rol.
						</p>
					</div>
				</div>

				<p
					v-if="roleErrorMsg"
					role="alert"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
				>
					{{ roleErrorMsg }}
				</p>

				<div class="mt-6 flex justify-end gap-2 pt-4">
					<button
						type="button"
						class="btn btn--nothing uppercase"
						@click="cancelEditingRole"
					>
						Cancelar
					</button>
					<button type="submit" class="btn btn--primary uppercase">
						<Icon icon="ion:save" width="24" />
						Guardar
					</button>
				</div>
			</form>
		</section>

		<!-- Area 3: Department Info (Manager only) -->
		<section
			v-if="viewerRole === Role.MANAGER"
			class="brutalist-section border-b-brutalist-cyan"
		>
			<div class="mb-6 flex justify-end">
				<button
					v-if="!isEditingDepartment"
					class="btn btn--compact uppercase"
					@click="startEditingDepartment"
				>
					<Icon icon="ion:pencil" width="20" />
					Editar
				</button>
			</div>
			<div class="mb-6 flex items-center gap-2">
				<Icon icon="ion:business-outline" class="text-2xl text-brutalist-cyan" />
				<h2 class="text-xl font-bold">Asignación de Área</h2>
			</div>

			<div v-if="!isEditingDepartment" class="space-y-4 text-sm">
				<div class="flex flex-col gap-1">
					<span class="font-bold text-on-surface-variant">Área de Pertenencia</span>
					<span class="text-base font-medium">{{
						user?.department?.name || 'Sin área asignada'
					}}</span>
				</div>

				<div v-if="user?.headedDepartments?.length" class="flex flex-col gap-2">
					<span class="font-bold text-on-surface-variant">Áreas que Coordina</span>
					<div class="flex flex-wrap gap-2">
						<NuxtLink
							v-for="dept in user.headedDepartments"
							:key="dept.id"
							:to="`/manager/departments/${dept.id}`"
							class="pill inline-flex items-center gap-1.5 hover:text-primary"
						>
							<Icon icon="ion:shield-checkmark-outline" :width="14" />
							<span>{{ dept.name }}</span>
						</NuxtLink>
					</div>
				</div>
			</div>

			<form v-else class="space-y-4" @submit.prevent="saveDepartment">
				<div class="input-group mb-0 max-w-sm">
					<label class="input-label">Área</label>

					<div
						class="flex items-center justify-between gap-3 rounded-xl border-2 border-outline bg-surface-container-high p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)]"
					>
						<div class="min-w-0">
							<p class="font-bold text-on-surface">
								{{ selectedDepartmentName || 'Sin área' }}
							</p>
							<p class="text-caption text-on-surface-variant">Área seleccionada</p>
						</div>

						<button
							type="button"
							class="btn btn--square"
							@click="isDepartmentModalOpen = true"
						>
							<Icon icon="ion:swap-horizontal-outline" :width="20" :height="20" />
							<span class="sr-only">Seleccionar Área</span>
						</button>
					</div>
				</div>

				<DepartmentSelectModal
					v-model="isDepartmentModalOpen"
					:selected-department-id="departmentId"
					show-allow-none
					title="Seleccionar Área"
					description="Selecciona un área para asignar al usuario."
					@select="onSelectDepartmentFromModal"
				/>

				<p
					v-if="departmentErrorMsg"
					role="alert"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
				>
					{{ departmentErrorMsg }}
				</p>

				<div class="mt-6 flex justify-end gap-2 pt-4">
					<button
						type="button"
						class="btn btn--nothing uppercase"
						@click="cancelEditingDepartment"
					>
						Cancelar
					</button>
					<button type="submit" class="btn btn--primary uppercase">
						<Icon icon="ion:save" width="24" />
						Guardar
					</button>
				</div>
			</form>
		</section>

		<!-- Section 4: Reports -->
		<section class="section">
			<div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
				<div class="flex items-center gap-4">
					<div class="flex items-center gap-2">
						<Icon icon="ion:document-text-outline" class="text-2xl text-on-surface" />
						<h2 class="text-xl font-bold">Reportes creados por el usuario</h2>
					</div>
					<!-- switcher -->
					<div
						class="flex gap-2 rounded-4xl border border-outline/10 bg-zinc-50 p-2 dark:bg-zinc-900"
					>
						<button
							type="button"
							class="pill border-outline px-4 py-1.5 text-xs font-bold uppercase"
							:class="
								activeTab === ReportType.FAULT
									? 'bg-primary text-white'
									: 'text-on-surface-variant hover:text-on-surface'
							"
							@click="activeTab = ReportType.FAULT"
						>
							Fallas
						</button>
						<button
							type="button"
							class="pill border-outline px-4 py-1.5 text-xs font-bold uppercase"
							:class="
								activeTab === ReportType.SERVICE_REQUEST
									? 'bg-primary text-white'
									: 'text-on-surface-variant hover:text-on-surface'
							"
							@click="activeTab = ReportType.SERVICE_REQUEST"
						>
							Servicios
						</button>
					</div>
				</div>

				<div class="input-group mb-0 w-full max-w-sm">
					<div class="input-box">
						<span class="input-icon">
							<Icon icon="ion:search-outline" :width="24" :height="24" />
						</span>
						<input
							v-model="reportsSearchInput"
							type="text"
							class="input-field"
							placeholder="Buscar por asunto..."
						/>
					</div>
				</div>
			</div>

			<!-- Active filters query builder/summary -->
			<div
				v-if="hasActiveReportsFilters"
				class="mb-4 flex w-fit flex-wrap items-center gap-1 rounded-2xl bg-zinc-50 font-display text-sm dark:bg-zinc-900"
			>
				<span class="font-bold text-on-surface-variant">Filtros:</span>
				<span>Mostrando</span>

				<!-- Category Filter -->
				<template v-if="reportsCategoryFilter !== 'all' && activeReportsCategoryConfig">
					<span>{{
						activeTab === ReportType.FAULT
							? 'fallas de la categoría'
							: 'solicitudes de la categoría'
					}}</span>
					<span
						class="tag"
						:style="{
							backgroundColor: activeReportsCategoryConfig.color,
							color: activeReportsCategoryConfig.textColor,
						}"
					>
						<Icon :icon="activeReportsCategoryConfig.icon" class="shrink-0 text-sm" />
						{{ activeReportsCategoryConfig.label }}
						<button
							@click="reportsCategoryFilter = 'all'"
							class="ml-1 flex items-center"
						>
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Sede description -->
				<template v-if="reportsSedeFilter !== 'all'">
					<span>en la sede</span>
					<span class="tag">
						{{ CAMPUS_LABELS[reportsSedeFilter as Campus] || reportsSedeFilter }}
						<button @click="reportsSedeFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Status description -->
				<template v-if="reportsStatusFilter !== 'all'">
					<span>con estado</span>
					<span
						class="report-status-badge text-sm font-semibold"
						:class="statusConfig[reportsStatusFilter as ReportStatus]?.class"
					>
						{{
							statusConfig[reportsStatusFilter as ReportStatus]?.label ||
							reportsStatusFilter
						}}
						<button @click="reportsStatusFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Priority description -->
				<template
					v-if="
						viewerRole === Role.MANAGER &&
						activeTab === ReportType.FAULT &&
						reportsPriorityFilter !== 'all'
					"
				>
					<span>y prioridad</span>
					<span class="tag">
						{{
							PRIORITY_LABELS[reportsPriorityFilter as Priority] ||
							reportsPriorityFilter
						}}
						<button
							@click="reportsPriorityFilter = 'all'"
							class="ml-1 flex items-center"
						>
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Impact description -->
				<template v-if="activeTab === ReportType.FAULT && reportsImpactFilter !== 'all'">
					<span>con impacto</span>
					<span
						class="tag"
						:class="{
							'bg-brutalist-green text-zinc-900':
								reportsImpactFilter === ImpactLevel.LOW,
							'bg-brutalist-yellow text-zinc-900':
								reportsImpactFilter === ImpactLevel.MEDIUM,
							'bg-danger text-white': reportsImpactFilter === ImpactLevel.HIGH,
						}"
					>
						{{
							IMPACT_LABELS[reportsImpactFilter as ImpactLevel] || reportsImpactFilter
						}}
						<button @click="reportsImpactFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Date Filter -->
				<template v-if="reportsStartDateFilter">
					<span>desde el</span>
					<span class="tag">
						{{ formatDateShort(reportsStartDateFilter) }}
						<button @click="reportsStartDateFilter = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>
				<template v-if="reportsEndDateFilter">
					<span>hasta el</span>
					<span class="tag">
						{{ formatDateShort(reportsEndDateFilter) }}
						<button @click="reportsEndDateFilter = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>
			</div>

			<!-- Clear Filters Button -->
			<button
				v-if="hasActiveReportsFilters"
				@click="clearAllReportsFilters"
				class="btn mb-4 px-3 py-1 text-sm"
			>
				<Icon icon="ion:close-circle" />
				Limpiar
			</button>

			<div class="table-wrapper">
				<!-- FALLAS TABLE -->
				<table v-if="activeTab === ReportType.FAULT" class="table">
					<thead>
						<tr>
							<th>
								<TableColumnFilter
									label="Categoría"
									v-model="reportsCategoryFilter"
									:options="faultCategoryConfig"
								>
									<template #option="{ option }">
										<Chip
											:icon="option.icon"
											:label="option.label"
											:bg-color="option.color"
											:text-color="option.textColor"
										/>
									</template>
								</TableColumnFilter>
							</th>
							<th>¿Qué salió mal?</th>
							<th>
								<TableColumnFilter
									label="Sede"
									v-model="reportsSedeFilter"
									:options="CAMPUS_LABELS"
								/>
							</th>
							<th>¿Dónde?</th>
							<th>
								<TableColumnFilter
									label="Estado"
									v-model="reportsStatusFilter"
									:options="statusConfig"
								>
									<template #option="{ option }">
										<span
											class="report-status-badge font-normal"
											:class="option.class"
										>
											{{ option.label }}
										</span>
									</template>
								</TableColumnFilter>
							</th>
							<th v-if="viewerRole === Role.MANAGER">
								<TableColumnFilter
									label="Prioridad"
									v-model="reportsPriorityFilter"
									:options="PRIORITY_LABELS"
								/>
							</th>
							<th>
								<TableColumnFilter
									label="Impacto"
									v-model="reportsImpactFilter"
									:options="IMPACT_LABELS"
								>
									<template #option="{ option, optionKey }">
										<Chip
											:label="option"
											:bg-color="
												optionKey === ImpactLevel.LOW
													? 'bg-brutalist-green'
													: optionKey === ImpactLevel.MEDIUM
														? 'bg-brutalist-yellow'
														: 'bg-danger'
											"
											:text-color="
												optionKey === ImpactLevel.HIGH
													? 'text-white'
													: 'text-zinc-900'
											"
										/>
									</template>
								</TableColumnFilter>
							</th>
							<th v-if="viewerRole === Role.MANAGER">Asignado a</th>
							<th>
								<TableColumnDateFilter
									label="Fecha"
									v-model:startDate="reportsStartDateFilter"
									v-model:endDate="reportsEndDateFilter"
								/>
							</th>
							<th>Acciones</th>
						</tr>
					</thead>
					<tbody :class="{ 'pointer-events-none opacity-50': reportsPending }">
						<tr v-if="reportsPending && reports.length === 0">
							<td
								:colspan="viewerRole === Role.MANAGER ? 10 : 8"
								class="py-8 text-center text-on-surface-variant"
							>
								Cargando fallas...
							</td>
						</tr>
						<tr v-else-if="reportsError">
							<td
								:colspan="viewerRole === Role.MANAGER ? 10 : 8"
								class="py-8 text-center text-danger"
							>
								No se pudo cargar la lista de fallas.
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !reportsPending">
							<td
								:colspan="viewerRole === Role.MANAGER ? 10 : 8"
								class="py-8 text-center text-on-surface-variant"
							>
								No hay fallas reportadas por este usuario.
							</td>
						</tr>
						<tr
							v-for="reporte in reports"
							:key="reporte.id"
							class="cursor-pointer"
							@click="navigateTo(getReportRoute(reporte.id))"
						>
							<td>
								<Chip
									v-if="faultCategoryConfig[reporte.category as FaultCategory]"
									:icon="
										faultCategoryConfig[reporte.category as FaultCategory].icon
									"
									:label="
										faultCategoryConfig[reporte.category as FaultCategory].label
									"
									:bg-color="
										faultCategoryConfig[reporte.category as FaultCategory].color
									"
									:text-color="
										faultCategoryConfig[reporte.category as FaultCategory]
											.textColor
									"
								/>
								<span v-else>—</span>
							</td>
							<td>{{ reporte.subject }}</td>
							<td>{{ CAMPUS_LABELS[reporte.sede as Campus] || reporte.sede }}</td>
							<td>{{ reporte.location }}</td>
							<td>
								<span
									class="report-status-badge"
									:class="statusConfig[reporte.status as ReportStatus]?.class"
								>
									{{
										statusConfig[reporte.status as ReportStatus]?.label ||
										reporte.status
									}}
								</span>
							</td>
							<td v-if="viewerRole === Role.MANAGER" @click.stop>
								<select
									v-model="reporte.priority"
									@change="updateReportPriority(reporte.id, reporte.priority)"
									:disabled="priorityLoading"
									name="priority"
									id="priority"
									class="select py-2 text-sm font-bold"
								>
									<option
										v-for="(label, key) in PRIORITY_LABELS"
										:key="key"
										:value="key"
										:selected="reporte.priority === key"
									>
										{{ label }}
									</option>
								</select>
							</td>
							<td>
								<Chip
									v-if="
										reporte.impact &&
										IMPACT_CONFIG[reporte.impact as ImpactLevel]
									"
									:label="
										IMPACT_LABELS[reporte.impact as ImpactLevel] ||
										reporte.impact
									"
									:bg-color="IMPACT_CONFIG[reporte.impact as ImpactLevel].bgColor"
									:text-color="
										IMPACT_CONFIG[reporte.impact as ImpactLevel].textColor
									"
								/>
							</td>
							<td v-if="viewerRole === Role.MANAGER">
								<NuxtLink
									v-if="reporte.assignedTo?.id"
									:to="`/manager/users/${reporte.assignedTo.id}`"
									class="underline"
									@click.stop
								>
									{{ reporte.assignedTo.name }}
								</NuxtLink>
								<span v-else-if="reporte.assignedTo?.name">{{
									reporte.assignedTo.name
								}}</span>
								<span v-else class="text-on-surface-variant italic"
									>Sin asignar</span
								>
							</td>
							<td>{{ formatDateShort(reporte.createdAt) }}</td>
							<td @click.stop>
								<button
									class="btn btn--square mr-2"
									@click="navigateTo(getReportRoute(reporte.id))"
									title="Ver detalles de la falla"
								>
									<Icon icon="ion:eye" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td :colspan="viewerRole === Role.MANAGER ? 9 : 7">Total</td>
							<td>{{ reportsMeta?.total }}</td>
						</tr>
					</tfoot>
				</table>

				<!-- SERVICIOS TABLE -->
				<table v-else class="table">
					<thead>
						<tr>
							<th>
								<TableColumnFilter
									label="Categoría"
									v-model="reportsCategoryFilter"
									:options="serviceCategoryConfig"
								>
									<template #option="{ option }">
										<Chip
											:icon="option.icon"
											:label="option.label"
											:bg-color="option.color"
											:text-color="option.textColor"
										/>
									</template>
								</TableColumnFilter>
							</th>
							<th>Se solicita</th>
							<th>
								<TableColumnFilter
									label="Sede"
									v-model="reportsSedeFilter"
									:options="CAMPUS_LABELS"
								/>
							</th>
							<th>¿Dónde?</th>
							<th>
								<TableColumnFilter
									label="Estado"
									v-model="reportsStatusFilter"
									:options="statusConfig"
								>
									<template #option="{ option }">
										<span
											class="report-status-badge font-normal"
											:class="option.class"
										>
											{{ option.label }}
										</span>
									</template>
								</TableColumnFilter>
							</th>
							<th v-if="viewerRole === Role.MANAGER">Asignado a</th>
							<th>
								<TableColumnDateFilter
									label="Fecha"
									v-model:startDate="reportsStartDateFilter"
									v-model:endDate="reportsEndDateFilter"
								/>
							</th>
							<th>Acciones</th>
						</tr>
					</thead>
					<tbody :class="{ 'pointer-events-none opacity-50': reportsPending }">
						<tr v-if="reportsPending && reports.length === 0">
							<td
								:colspan="viewerRole === Role.MANAGER ? 8 : 7"
								class="py-8 text-center text-on-surface-variant"
							>
								Cargando servicios...
							</td>
						</tr>
						<tr v-else-if="reportsError">
							<td
								:colspan="viewerRole === Role.MANAGER ? 8 : 7"
								class="py-8 text-center text-danger"
							>
								No se pudo cargar la lista de servicios.
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !reportsPending">
							<td
								:colspan="viewerRole === Role.MANAGER ? 8 : 7"
								class="py-8 text-center text-on-surface-variant"
							>
								No hay servicios reportados por este usuario.
							</td>
						</tr>
						<tr
							v-for="reporte in reports"
							:key="reporte.id"
							class="cursor-pointer"
							@click="navigateTo(getReportRoute(reporte.id))"
						>
							<td>
								<Chip
									v-if="
										serviceCategoryConfig[reporte.category as ServiceCategory]
									"
									:icon="
										serviceCategoryConfig[reporte.category as ServiceCategory]
											.icon
									"
									:label="
										serviceCategoryConfig[reporte.category as ServiceCategory]
											.label
									"
									:bg-color="
										serviceCategoryConfig[reporte.category as ServiceCategory]
											.color
									"
									:text-color="
										serviceCategoryConfig[reporte.category as ServiceCategory]
											.textColor
									"
								/>
								<span v-else>—</span>
							</td>
							<td>{{ reporte.subject }}</td>
							<td>{{ CAMPUS_LABELS[reporte.sede as Campus] || reporte.sede }}</td>
							<td>{{ reporte.location }}</td>
							<td>
								<span
									class="report-status-badge text-xs font-semibold"
									:class="statusConfig[reporte.status as ReportStatus]?.class"
								>
									{{
										statusConfig[reporte.status as ReportStatus]?.label ||
										reporte.status
									}}
								</span>
							</td>
							<td v-if="viewerRole === Role.MANAGER">
								<NuxtLink
									v-if="reporte.assignedTo?.id"
									:to="`/manager/users/${reporte.assignedTo.id}`"
									class="underline"
									@click.stop
								>
									{{ reporte.assignedTo.name }}
								</NuxtLink>
								<span v-else-if="reporte.assignedTo?.name">{{
									reporte.assignedTo.name
								}}</span>
								<span v-else class="text-on-surface-variant italic"
									>Sin asignar</span
								>
							</td>
							<td>{{ formatDateShort(reporte.createdAt) }}</td>
							<td @click.stop>
								<button
									class="btn btn--square mr-2"
									@click="navigateTo(getReportRoute(reporte.id))"
									title="Ver detalles de la solicitud de servicio"
								>
									<Icon icon="ion:eye" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td :colspan="viewerRole === Role.MANAGER ? 7 : 6">Total</td>
							<td>{{ reportsMeta?.total }}</td>
						</tr>
					</tfoot>
				</table>
			</div>

			<Pagination
				v-model="reportsPage"
				:has-next-page="reportsMeta?.hasNextPage"
				:has-previous-page="reportsMeta?.hasPreviousPage"
				:last-page="reportsMeta?.lastPage"
				:pending="reportsPending"
			/>
		</section>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.section {
		@apply rounded-3xl bg-surface-container p-4 shadow-sm;
	}
	.btn--compact {
		@apply px-4 py-1.5 text-sm;
	}
</style>
