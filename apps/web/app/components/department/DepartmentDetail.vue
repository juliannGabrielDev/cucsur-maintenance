<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { computed, ref, watch } from 'vue';
	import * as z from 'zod';
	import type { HeadCandidate } from '~/components/department/DepartmentHeadSelectModal.vue';
	import ReportCard from '~/components/reports/ReportCard.vue';
	import UserCard from '~/components/user/UserCard.vue';
	import { DEFAULT_BANNER_ID, getBannerById } from '~/constants/banners';
	import { formatDateShort } from '~/lib/utils';
	import { useAuthStore } from '~/stores/auth';
	import type {
		ApiDepartment,
		ApiResponse,
		ApiSuccessResponse,
		ApiUpdateDepartmentRequest,
		ApiUser,
	} from '~/types/api';
	import {
		Campus,
		FaultCategory,
		ImpactLevel,
		Priority,
		ReportStatus,
		ReportType,
		Role,
		ServiceCategory,
	} from '~/types/domain.types';
	import {
		CAMPUS_LABELS,
		DEPARTMENT_VISIBILITY_CONFIG,
		FAULT_CATEGORY_CONFIG,
		getCategoryConfig,
		IMPACT_CONFIG,
		IMPACT_LABELS,
		PRIORITY_LABELS,
		ROLE_CONFIG,
		SERVICE_CATEGORY_CONFIG,
		STATUS_CONFIG,
	} from '~/utils/labels';

	const props = defineProps({
		departmentId: {
			type: String,
			required: true,
		},
		hideHeadTitle: {
			type: Boolean,
			default: false,
		},
	});

	const authStore = useAuthStore();
	const role = computed(() => (authStore.user?.role as Role) || Role.MEMBER);
	const isManager = computed(() => role.value === Role.MANAGER);
	const router = useRouter();

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.state?.back) {
			router.back();
		} else if (role.value === Role.DEPARTMENT_HEAD) {
			navigateTo('/head/my-department');
		} else {
			navigateTo('/manager/departments');
		}
	}

	const validationSchema = z
		.object({
			name: z.string().trim().min(1, 'El nombre es requerido'),
			isPublic: z.boolean(),
			enrollmentCode: z.string().nullable().optional(),
			requiresApproval: z.boolean(),
		})
		.superRefine((data, ctx) => {
			if (!data.isPublic && !data.enrollmentCode?.trim()) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'El código de inscripción es requerido para áreas privadas',
					path: ['enrollmentCode'],
				});
			}
		});

	const { defineField, handleSubmit, errors, setValues, resetForm } = useForm({
		validationSchema: toTypedSchema(validationSchema),
	});

	const [name, nameProps] = defineField('name');
	const [isPublic, isPublicProps] = defineField('isPublic');
	const [enrollmentCode, enrollmentCodeProps] = defineField('enrollmentCode');
	const [requiresApproval] = defineField('requiresApproval');

	type ApiMembersResponse = ApiResponse<ApiUser>;

	function headToCandidate(head: NonNullable<ApiDepartment['head']>): HeadCandidate {
		return {
			id: head.id,
			name: head.name,
			email: head.email,
			role: head.role as Role,
			isActive: true,
			avatar: head.avatar,
			department: null,
		};
	}

	const { $api } = useNuxtApp();
	const {
		data: department,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiDepartment>(`dept-detail-${props.departmentId}`, () =>
		$api(`/departments/${props.departmentId}/view`),
	);

	// Members list pagination, search and filter state
	const membersPage = ref(1);
	const membersSearchInput = ref('');
	const membersSearch = ref('');
	const membersRole = ref('all');
	const membersStatusFilter = ref('all');

	const membersRoleOptions = {
		[Role.DEPARTMENT_HEAD]: 'Jefe',
		[Role.MEMBER]: 'Miembro',
	};

	const membersStatusOptions = {
		active: 'Activo',
		inactive: 'Inactivo',
	};

	const hasActiveMembersFilters = computed(() => {
		return membersRole.value !== 'all' || membersStatusFilter.value !== 'all';
	});

	function clearAllMembersFilters() {
		membersRole.value = 'all';
		membersStatusFilter.value = 'all';
	}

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

	const {
		data: reportsResponse,
		pending: reportsPending,
		error: reportsError,
	} = await useAsyncData<any>(
		`dept-reports-${props.departmentId}`,
		() => {
			if (!isManager.value) return Promise.resolve(null);
			return $api('/reports/list', {
				query: {
					departmentId: props.departmentId,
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
			});
		},
		{
			immediate: isManager.value,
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

	let membersSearchTimeout: any;
	watch(membersSearchInput, (newVal) => {
		clearTimeout(membersSearchTimeout);
		membersSearchTimeout = setTimeout(() => {
			membersSearch.value = newVal;
			membersPage.value = 1;
		}, 500);
	});

	watch([membersRole, membersStatusFilter], () => {
		membersPage.value = 1;
	});

	const {
		data: membersResponse,
		pending: membersPending,
		error: membersError,
		refresh: refreshMembers,
	} = await useAsyncData<ApiMembersResponse | null>(
		`dept-members-${props.departmentId}`,
		() => {
			if (!isManager.value) return Promise.resolve(null);
			return $api('/users/list', {
				query: {
					departmentId: props.departmentId,
					page: membersPage.value,
					search: membersSearch.value || undefined,
					role: membersRole.value === 'all' ? undefined : membersRole.value,
					isActive:
						membersStatusFilter.value === 'all'
							? undefined
							: membersStatusFilter.value === 'active',
				},
			});
		},
		{
			immediate: isManager.value,
			watch: [membersPage, membersSearch, membersRole, membersStatusFilter],
		},
	);

	const members = computed(() => membersResponse.value?.data ?? []);
	const membersMeta = computed(() => membersResponse.value?.meta);

	const isEditing = ref(false);
	const isSaving = ref(false);
	const saveErrorMsg = ref('');
	const bannerErrorMsg = ref('');
	const memberActionErrorMsg = ref('');
	const deactivateErrorMsg = ref('');
	const priorityErrorMsg = ref('');
	const initialData = ref<Partial<ApiDepartment>>({});

	const isSelectHeadModalOpen = ref(false);
	const selectedHead = ref<HeadCandidate | null>(null);

	watch(
		department,
		(val) => {
			if (val) {
				setValues({
					name: val.name,
					isPublic: val.isPublic,
					enrollmentCode: val.enrollmentCode,
					requiresApproval: val.requiresApproval,
				});
				if (Object.keys(initialData.value).length === 0) {
					initialData.value = { ...val };
					selectedHead.value = val.head ? headToCandidate(val.head) : null;
				}
			}
		},
		{ immediate: true },
	);

	const startEditing = () => {
		saveErrorMsg.value = '';
		isEditing.value = true;
	};

	const cancelEditing = () => {
		saveErrorMsg.value = '';
		isEditing.value = false;
		resetForm({
			values: {
				name: initialData.value.name,
				isPublic: initialData.value.isPublic,
				enrollmentCode: initialData.value.enrollmentCode,
				requiresApproval: initialData.value.requiresApproval,
			},
		});
		selectedHead.value = initialData.value.head
			? headToCandidate(initialData.value.head)
			: null;
	};

	function onSelectHead(head: HeadCandidate | null) {
		selectedHead.value = head;
	}

	const saveChanges = handleSubmit(async (values) => {
		if (!department.value || isSaving.value) return;
		saveErrorMsg.value = '';

		const payload: ApiUpdateDepartmentRequest = {};
		const normalizedEnrollmentCode = values.isPublic
			? undefined
			: values.enrollmentCode?.trim() || undefined;

		if (values.name !== initialData.value.name) payload.name = values.name;
		if (values.isPublic !== initialData.value.isPublic) payload.isPublic = values.isPublic;
		if (
			!values.isPublic &&
			normalizedEnrollmentCode !== (initialData.value.enrollmentCode ?? undefined)
		) {
			payload.enrollmentCode = normalizedEnrollmentCode;
		}
		if (values.requiresApproval !== initialData.value.requiresApproval)
			payload.requiresApproval = values.requiresApproval;

		const initialHeadId = initialData.value.head?.id ?? null;
		const currentHeadId = selectedHead.value?.id ?? null;
		if (currentHeadId !== initialHeadId) payload.headUserId = currentHeadId;

		if (Object.keys(payload).length === 0) {
			isEditing.value = false;
			return;
		}

		isSaving.value = true;
		try {
			await $api<ApiSuccessResponse>(`/departments/${props.departmentId}/edit`, {
				method: 'PATCH',
				body: payload,
			});

			isEditing.value = false;
			await refresh();
			initialData.value = { ...department.value };
			selectedHead.value = department.value?.head
				? headToCandidate(department.value.head)
				: null;
		} catch (err: any) {
			const msg = err?.data?.message;
			saveErrorMsg.value = Array.isArray(msg)
				? msg.join(' ')
				: msg || err?.message || 'No se pudo actualizar el área. Inténtalo de nuevo.';
		} finally {
			isSaving.value = false;
		}
	});

	const createdDate = computed(() => {
		if (!department.value?.createdAt) return 'Fecha desconocida';
		const date = new Date(department.value.createdAt);
		const formatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
		const formatted = formatter.format(date);
		return `Creado en ${formatted.charAt(0).toUpperCase() + formatted.slice(1)}`;
	});

	const bannerModalOpen = ref(false);
	const bannerSrc = computed(
		() => getBannerById(department.value?.bannerId ?? DEFAULT_BANNER_ID).src,
	);

	const visibilityConfig = computed(() =>
		department.value
			? DEPARTMENT_VISIBILITY_CONFIG[String(department.value.isPublic) as 'true' | 'false']
			: null,
	);

	async function saveBanner(bannerId: string | null) {
		bannerErrorMsg.value = '';
		try {
			await $api<ApiSuccessResponse>(`/departments/${props.departmentId}/edit`, {
				method: 'PATCH',
				body: { bannerId },
			});
			await refresh();
		} catch (err: any) {
			bannerErrorMsg.value =
				err?.data?.message ||
				err?.message ||
				'No se pudo actualizar el banner del área. Inténtalo de nuevo.';
		}
	}

	async function activateUser(userId: string) {
		memberActionErrorMsg.value = '';
		try {
			await $api(`/users/${userId}/activate`, { method: 'PATCH' });
			await refreshMembers();
			await refresh();
		} catch (err: any) {
			memberActionErrorMsg.value =
				err?.data?.message ||
				err?.message ||
				'No se pudo activar al usuario. Inténtalo de nuevo.';
		}
	}

	const isDeactivateModalOpen = ref(false);
	const memberToDeactivate = ref<ApiUser | null>(null);

	const isDeleteModalOpen = ref(false);
	const isDeleting = ref(false);
	const deleteErrorMsg = ref('');

	const reportsCount = computed(() => department.value?._count?.reports ?? 0);
	const hasAssociatedReports = computed(() => reportsCount.value > 0);

	function openDeleteModal() {
		if (!isManager.value || hasAssociatedReports.value) return;
		deleteErrorMsg.value = '';
		isDeleteModalOpen.value = true;
	}

	async function confirmDelete() {
		if (!isManager.value || isDeleting.value) return;
		deleteErrorMsg.value = '';
		isDeleting.value = true;
		try {
			await $api(`/departments/delete/${props.departmentId}`, { method: 'DELETE' });
			isDeleteModalOpen.value = false;
			await navigateTo('/manager/departments');
		} catch (err: any) {
			const msg = err?.data?.message;
			deleteErrorMsg.value = Array.isArray(msg)
				? msg.join(' ')
				: msg || 'No se pudo eliminar el área. Inténtalo de nuevo.';
		} finally {
			isDeleting.value = false;
		}
	}

	watch(isDeleteModalOpen, (open) => {
		if (!open) {
			deleteErrorMsg.value = '';
		}
	});

	function openDeactivateModal(member: ApiUser) {
		deactivateErrorMsg.value = '';
		memberToDeactivate.value = member;
		isDeactivateModalOpen.value = true;
	}

	async function confirmDeactivate() {
		if (!memberToDeactivate.value) return;
		deactivateErrorMsg.value = '';
		try {
			await $api(`/users/${memberToDeactivate.value.id}/deactivate`, { method: 'PATCH' });
			isDeactivateModalOpen.value = false;
			memberToDeactivate.value = null;
			await refreshMembers();
			await refresh();
		} catch (err: any) {
			deactivateErrorMsg.value =
				err?.data?.message ||
				err?.message ||
				'No se pudo desactivar al usuario. Inténtalo de nuevo.';
		}
	}

	const priorityLoading = ref(false);
	async function updateReportPriority(reportId: string, priority: string) {
		if (priorityLoading.value) return;
		priorityLoading.value = true;
		priorityErrorMsg.value = '';
		try {
			await $api(`/reports/${reportId}/priority`, {
				method: 'PATCH',
				body: { priority },
			});
		} catch (err: any) {
			priorityErrorMsg.value =
				err?.data?.message ||
				err?.message ||
				'No se pudo actualizar la prioridad del reporte.';
		} finally {
			priorityLoading.value = false;
		}
	}

	const getReportRoute = (reportId: string) => {
		return role.value === Role.MANAGER
			? `/manager/reports/${reportId}`
			: `/head/reports/${reportId}`;
	};
</script>

<template>
	<div class="space-y-8 pb-12">
		<header v-if="role === Role.DEPARTMENT_HEAD && !hideHeadTitle" class="px-2">
			<h1 class="text-h1--super">Mi Área</h1>
			<p class="text-label text-center font-bold text-on-surface-variant">
				Administra tu departamento.
			</p>
		</header>
		<header class="section shadow-low gap-4">
			<div class="flex items-end justify-between px-1 pb-4">
				<span
					v-if="role === Role.MANAGER"
					class="text-sm font-medium text-on-surface-variant"
				>
					<NuxtLink
						to="/manager/departments"
						@click.prevent="handleBack"
						class="underline hover:text-on-surface cursor-pointer"
					>Áreas</NuxtLink>
					/ {{ department?.name || 'Área' }}
				</span>
			</div>
			<div class="header__banner" :style="{ backgroundImage: `url(${bannerSrc})` }">
				<button
					type="button"
					class="btn btn--nothing btn--square absolute right-4 bottom-4"
					title="Cambiar banner"
					@click="bannerModalOpen = true"
				>
					<Icon icon="ion:camera-outline" class="text-lg text-on-surface" />
				</button>
			</div>
			<div class="flex w-full flex-col gap-2 p-4">
				<h1 class="text-center font-super text-2xl font-bold md:text-4xl md:font-extrabold">
					{{ department?.name || 'Área' }}
				</h1>
				<div class="flex w-full justify-center">
					<Chip
						v-if="visibilityConfig"
						:icon="visibilityConfig.icon"
						:label="visibilityConfig.label"
						:bg-color="visibilityConfig.color"
						:text-color="visibilityConfig.textColor"
					/>
				</div>
				<div class="mt-4 space-y-3 text-on-surface-variant">
					<div v-if="department?.head" class="flex items-center gap-3">
						<UserAvatar
							:avatar="department.head.avatar"
							:photo-url="department.head.avatarPhotoUrl"
							size="md"
							class="border shadow-none"
						/>
						<div class="flex flex-col">
							<NuxtLink
								v-if="role === Role.MANAGER"
								:to="`/manager/users/${department.head.id}`"
								class="font-bold underline"
								@click.stop
							>
								{{ department.head.name }}
							</NuxtLink>
							<span v-else class="font-bold">{{ department.head.name }}</span>
							<span class="text-sm text-on-surface-variant">{{
								department.head.email
							}}</span>
						</div>
					</div>
					<div v-else class="italic"><span>Sin Jefe</span></div>
					<div class="flex items-center gap-3">
						<Icon icon="ion:people-outline" width="24" />
						<span>{{ department?._count.members || 0 }} miembros</span>
					</div>
					<div class="flex items-center gap-3">
						<Icon icon="ion:clipboard-outline" width="24" />
						<span>{{ department?._count.reports || 0 }} reportes</span>
					</div>
					<div class="flex items-center gap-3">
						<Icon icon="ion:calendar-outline" width="24" />
						<span>{{ createdDate }}</span>
					</div>
				</div>
				<p
					v-if="bannerErrorMsg"
					role="alert"
					class="mx-4 mt-2 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
				>
					{{ bannerErrorMsg }}
				</p>
			</div>
		</header>

		<!-- Section 1: Department Info -->
		<section class="brutalist-section border-b-brutalist-cyan">
			<div v-if="department">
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
					<Icon icon="ion:business-outline" class="text-2xl text-on-surface" />
					<h2 class="text-xl font-bold">Información del Área</h2>
				</div>

				<div v-if="!isEditing" class="grid grid-cols-1 gap-6 text-sm md:grid-cols-2">
					<div class="flex flex-col gap-1">
						<span class="font-bold text-on-surface-variant">Nombre del Área</span>
						<span class="text-base font-medium">{{ department?.name }}</span>
					</div>
					<div class="flex flex-col gap-1">
						<span class="font-bold text-on-surface-variant">Visibilidad</span>
						<span class="text-base font-medium">{{
							department?.isPublic ? 'Público' : 'Privado'
						}}</span>
					</div>
					<div v-if="!department?.isPublic" class="flex flex-col gap-1">
						<span class="font-bold text-on-surface-variant">Código de Inscripción</span>
						<span class="text-base font-medium">{{
							department?.enrollmentCode || 'Sin código'
						}}</span>
					</div>
					<div class="flex flex-col gap-1">
						<span class="font-bold text-on-surface-variant"
							>Aprobación de Reportes</span
						>
						<span class="text-base font-medium">{{
							department?.requiresApproval ? 'Requerida' : 'Directa'
						}}</span>
					</div>
				</div>

				<form v-else class="space-y-4" novalidate @submit.prevent="saveChanges">
					<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
						<!-- Name -->
						<div class="input-group mb-0">
							<label for="dept-name" class="input-label">Nombre del Área</label>
							<div class="input-box" :class="{ 'input-box--error': errors.name }">
								<span class="input-icon">
									<Icon icon="ion:business-outline" width="24" />
								</span>
								<input
									id="dept-name"
									v-model="name"
									v-bind="nameProps"
									type="text"
									class="input-field"
									placeholder="Nombre del área"
								/>
							</div>
							<span v-if="errors.name" role="alert" class="input-error">{{
								errors.name
							}}</span>
						</div>

						<!-- isPublic -->
						<div class="input-group mb-0">
							<label for="dept-visibility" class="input-label">Visibilidad</label>
							<select
								id="dept-visibility"
								v-model="isPublic"
								v-bind="isPublicProps"
								class="select w-full"
							>
								<option :value="true">Público</option>
								<option :value="false">Privado</option>
							</select>
							<span v-if="errors.isPublic" role="alert" class="input-error">{{
								errors.isPublic
							}}</span>
						</div>

						<!-- Enrollment Code -->
						<div v-if="!isPublic" class="input-group mb-0">
							<label for="dept-enrollment-code" class="input-label"
								>Código de Inscripción</label
							>
							<div
								class="input-box"
								:class="{ 'input-box--error': errors.enrollmentCode }"
							>
								<span class="input-icon">
									<Icon icon="ion:key-outline" width="24" />
								</span>
								<input
									id="dept-enrollment-code"
									v-model="enrollmentCode"
									v-bind="enrollmentCodeProps"
									type="text"
									class="input-field"
									placeholder="Ej. DEPTO-2026"
									:aria-invalid="Boolean(errors.enrollmentCode)"
									:aria-describedby="
										errors.enrollmentCode ? 'dept-enrollment-code-error' : undefined
									"
								/>
							</div>
							<span
								v-if="errors.enrollmentCode"
								id="dept-enrollment-code-error"
								role="alert"
								class="input-error"
								>{{ errors.enrollmentCode }}</span
							>
							<p class="mt-1 text-xs text-on-surface-variant">
								Código obligatorio para áreas privadas cuando la cuenta se registra
								por sí misma (auto-registro).
							</p>
						</div>
					</div>

					<!-- requiresApproval -->
					<div class="input-group mb-0">
						<span class="input-label">Aprobación de Reportes</span>
						<div class="flex gap-2">
							<button
								type="button"
								class="tag p-2 transition-all active:shadow-none"
								:class="{ 'bg-brutalist-green text-black': requiresApproval }"
								:aria-pressed="requiresApproval === true"
								@click="requiresApproval = true"
							>
								<Icon icon="ion:checkmark-circle-outline" />
								Requerir aprobación
							</button>
							<button
								type="button"
								class="tag p-2 transition-all active:shadow-none"
								:class="{ 'bg-brutalist-purple text-white': !requiresApproval }"
								:aria-pressed="requiresApproval === false"
								@click="requiresApproval = false"
							>
								<Icon icon="ion:flash-outline" />
								Aprobación directa
							</button>
						</div>
						<p class="mt-1 text-xs text-on-surface-variant">
							Si está activa, las fallas deberán ser aprobadas por el Jefe del
							departamento antes de asignarse.
						</p>
						<span v-if="errors.requiresApproval" role="alert" class="input-error">{{
							errors.requiresApproval
						}}</span>
					</div>

					<!-- Head selection (manager only) -->
					<div v-if="role === Role.MANAGER" class="input-group mt-4 mb-0">
						<span class="input-label">Jefe de Área</span>

						<div
							v-if="selectedHead"
							class="flex w-fit items-center justify-between gap-3 rounded-xl border-2 border-outline bg-zinc-50 p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)] dark:bg-zinc-900"
						>
							<div class="flex min-w-0 items-center gap-3">
								<UserAvatar
									:avatar="selectedHead.avatar"
									:photo-url="selectedHead.avatarPhotoUrl"
									size="md"
									class="border shadow-none"
								/>
								<div class="min-w-0">
									<p class="truncate font-sans font-bold text-on-surface">
										{{ selectedHead.name }}
									</p>
									<p class="truncate text-xs text-on-surface-variant">
										{{ selectedHead.email }}
									</p>
								</div>
							</div>
							<div class="flex shrink-0 items-center gap-2">
								<button
									type="button"
									class="btn btn--square"
									@click="isSelectHeadModalOpen = true"
									title="Cambiar jefe"
								>
									<Icon icon="ion:swap-horizontal-outline" />
								</button>
								<button
									type="button"
									class="btn btn--square bg-danger!"
									@click="selectedHead = null"
									title="Quitar jefe"
								>
									<Icon icon="ion:trash-outline" />
								</button>
							</div>
						</div>

						<button
							v-else
							type="button"
							class="btn btn--secondary uppercase"
							@click="isSelectHeadModalOpen = true"
						>
							<Icon icon="ion:people" :width="24" :height="24" />
							Seleccionar
						</button>
					</div>

					<p
						v-if="saveErrorMsg"
						role="alert"
						class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
					>
						{{ saveErrorMsg }}
					</p>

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
			</div>
		</section>

		<!-- Section 2: Reports -->
		<section v-if="role === Role.MANAGER" class="section">
			<div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
				<div class="flex items-center gap-4">
					<div class="flex items-center gap-2">
						<Icon icon="ion:document-text-outline" class="text-2xl text-on-surface" />
						<h2 class="text-xl font-bold">Reportes</h2>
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
				<template v-if="activeTab === ReportType.FAULT && reportsPriorityFilter !== 'all'">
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

			<p
				v-if="priorityErrorMsg"
				role="alert"
				class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
			>
				{{ priorityErrorMsg }}
			</p>

			<!-- Mobile Reports Cards View -->
			<div
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': reportsPending }"
			>
				<div
					v-if="reportsPending && reports.length === 0"
					class="box bg-surface-container-high p-8 text-center text-on-surface-variant"
				>
					Cargando reportes...
				</div>
				<div
					v-else-if="reportsError"
					class="box bg-surface-container-high p-8 text-center font-bold text-on-surface-variant"
				>
					¡Algo salió mal!
				</div>
				<div
					v-else-if="reports.length === 0 && !reportsPending"
					class="box bg-surface-container-high p-8 text-center text-on-surface-variant"
				>
					No hay reportes en esta área.
				</div>
				<ReportCard v-for="reporte in reports" :key="reporte.id" :reporte="reporte" />
			</div>

			<div class="table-wrapper hidden sm:block">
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
							<th>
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
							<th>Reportado por</th>
							<th>Asignado a</th>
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
							<td colspan="11" class="py-8 text-center text-on-surface-variant">
								Cargando fallas...
							</td>
						</tr>
						<tr v-else-if="reportsError">
							<td colspan="11" class="py-8 text-center text-danger">
								No se pudo cargar la lista de fallas.
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !reportsPending">
							<td colspan="11" class="py-8 text-center text-on-surface-variant">
								No hay fallas reportadas en este área.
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
							<td class="font-bold">{{ reporte.subject }}</td>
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
							<td @click.stop>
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
							<td>
								<NuxtLink
									v-if="role === Role.MANAGER && reporte.createdBy?.id"
									:to="`/manager/users/${reporte.createdBy.id}`"
									class="underline"
									@click.stop
								>
									{{ reporte.createdBy.name }}
								</NuxtLink>
								<span v-else>{{ reporte.createdBy?.name || '—' }}</span>
							</td>
							<td>
								<NuxtLink
									v-if="role === Role.MANAGER && reporte.assignedTo?.id"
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
							<td colspan="10">Total</td>
							<td>{{ reportsResponse?.meta.total ?? 0 }}</td>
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
							<th>Reportado por</th>
							<th>Asignado a</th>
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
							<td colspan="9" class="py-8 text-center text-on-surface-variant">
								Cargando servicios...
							</td>
						</tr>
						<tr v-else-if="reportsError">
							<td colspan="9" class="py-8 text-center text-danger">
								No se pudo cargar la lista de servicios.
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !reportsPending">
							<td colspan="9" class="py-8 text-center text-on-surface-variant">
								No hay servicios reportados en esta área.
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
							<td class="font-bold">{{ reporte.subject }}</td>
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
							<td>
								<NuxtLink
									v-if="role === Role.MANAGER && reporte.createdBy?.id"
									:to="`/manager/users/${reporte.createdBy.id}`"
									class="underline"
									@click.stop
								>
									{{ reporte.createdBy.name }}
								</NuxtLink>
								<span v-else>{{ reporte.createdBy?.name || '—' }}</span>
							</td>
							<td>
								<NuxtLink
									v-if="role === Role.MANAGER && reporte.assignedTo?.id"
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
							<td colspan="8">Total</td>
							<td>{{ reportsResponse?.meta.total ?? 0 }}</td>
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

		<!-- Section 3: Members -->
		<section v-if="role === Role.MANAGER" class="section">
			<div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
				<div class="flex items-center gap-2">
					<Icon icon="ion:people-outline" class="text-2xl text-on-surface" />
					<h2 class="text-xl font-bold">Miembros</h2>
				</div>
				<div class="flex w-full flex-col gap-4 sm:flex-row sm:items-center lg:justify-end">
					<div class="input-group mb-0 w-full max-w-sm">
						<div class="input-box">
							<span class="input-icon">
								<Icon icon="ion:search-outline" :width="24" :height="24" />
							</span>
							<input
								v-model="membersSearchInput"
								type="text"
								class="input-field"
								placeholder="Buscar por nombre o correo..."
							/>
						</div>
					</div>
				</div>
			</div>

			<!-- Active filters query builder/summary -->
			<div
				v-if="hasActiveMembersFilters"
				class="mb-4 flex w-fit flex-wrap items-center gap-1 rounded-2xl bg-zinc-50 font-display text-sm dark:bg-zinc-900"
			>
				<span class="font-bold text-on-surface-variant">Filtros:</span>
				<span>Mostrando</span>

				<!-- Role Filter -->
				<template v-if="membersRole !== 'all'">
					<span>miembros con rol</span>
					<span
						v-if="ROLE_CONFIG[membersRole as Role]"
						class="tag"
						:style="{
							backgroundColor: ROLE_CONFIG[membersRole as Role].color,
							color: ROLE_CONFIG[membersRole as Role].textColor,
						}"
					>
						<Icon
							:icon="ROLE_CONFIG[membersRole as Role].icon"
							class="shrink-0 text-sm"
						/>
						{{ ROLE_CONFIG[membersRole as Role].label }}
						<button @click="membersRole = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Status Filter -->
				<template v-if="membersStatusFilter !== 'all'">
					<span>con estado</span>
					<span
						class="tag user-status-badge inline-flex items-center gap-1.5"
						:class="
							membersStatusFilter === 'active'
								? 'user-status-badge--active'
								: 'user-status-badge--inactive'
						"
					>
						{{ membersStatusFilter === 'active' ? 'Activo' : 'Inactivo' }}
						<button @click="membersStatusFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>
			</div>

			<!-- Clear Filters Button -->
			<button
				v-if="hasActiveMembersFilters"
				@click="clearAllMembersFilters"
				class="btn mb-4 px-3 py-1 text-sm"
			>
				<Icon icon="ion:close-circle" />
				Limpiar
			</button>

			<p
				v-if="memberActionErrorMsg"
				role="alert"
				class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
			>
				{{ memberActionErrorMsg }}
			</p>

			<!-- Mobile Members Cards View -->
			<div
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': membersPending }"
			>
				<div
					v-if="membersPending && members.length === 0"
					class="box bg-surface-container-high p-8 text-center text-on-surface-variant"
				>
					Cargando usuarios...
				</div>
				<div
					v-else-if="membersError"
					class="box bg-surface-container-high p-8 text-center font-bold text-on-surface-variant"
				>
					¡Algo salió mal!
				</div>
				<div
					v-else-if="members.length === 0 && !membersPending"
					class="box bg-surface-container-high p-8 text-center text-on-surface-variant"
				>
					No hay usuarios registrados en esta área.
				</div>
				<UserCard
					v-for="member in members"
					:key="member.id"
					:user="member"
					@deactivate="openDeactivateModal(member)"
					@activate="activateUser"
				/>
			</div>

			<div class="table-wrapper hidden sm:block">
				<table class="table">
					<thead>
						<tr>
							<th></th>
							<th>Nombre</th>
							<th>
								<TableColumnFilter
									label="Rol"
									v-model="membersRole"
									:options="membersRoleOptions"
								>
									<template #option="{ option, optionKey }">
										<Chip
											v-if="ROLE_CONFIG[optionKey as Role]"
											:icon="ROLE_CONFIG[optionKey as Role].icon"
											:label="option"
											:bg-color="ROLE_CONFIG[optionKey as Role].color"
											:text-color="ROLE_CONFIG[optionKey as Role].textColor"
										/>
										<span v-else>{{ option }}</span>
									</template>
								</TableColumnFilter>
							</th>
							<th>Correo</th>
							<th>
								<TableColumnFilter
									label="Estado"
									v-model="membersStatusFilter"
									:options="membersStatusOptions"
								>
									<template #option="{ option, optionKey }">
										<span
											class="user-status-badge font-normal"
											:class="
												optionKey === 'active'
													? 'user-status-badge--active'
													: 'user-status-badge--inactive'
											"
										>
											{{ option }}
										</span>
									</template>
								</TableColumnFilter>
							</th>
							<th>Acciones</th>
						</tr>
					</thead>
					<tbody :class="{ 'pointer-events-none opacity-50': membersPending }">
						<tr v-if="membersPending && members.length === 0">
							<td colspan="6" class="py-8 text-center text-on-surface-variant">
								Cargando usuarios...
							</td>
						</tr>
						<tr v-else-if="membersError">
							<td colspan="6" class="py-8 text-center text-danger">
								No se pudo cargar la lista de usuarios.
							</td>
						</tr>
						<tr v-else-if="members.length === 0 && !membersPending">
							<td colspan="6" class="py-8 text-center text-on-surface-variant">
								No hay usuarios registrados en esta área.
							</td>
						</tr>

						<tr
							v-for="member in members"
							:key="member.id"
							:class="{ 'cursor-pointer': role === Role.MANAGER }"
							@click="
								role === Role.MANAGER
									? navigateTo(`/manager/users/${member.id}`)
									: null
							"
						>
							<td>
								<UserAvatar :avatar="member.avatar" :photo-url="member.avatarPhotoUrl" class="shadow-none" />
							</td>
							<td class="font-bold">{{ member.name }}</td>
							<td>
								<Chip
									v-if="ROLE_CONFIG[member.role as Role]"
									:icon="ROLE_CONFIG[member.role as Role].icon"
									:label="ROLE_CONFIG[member.role as Role].label"
									:bg-color="ROLE_CONFIG[member.role as Role].color"
									:text-color="ROLE_CONFIG[member.role as Role].textColor"
								/>
								<span v-else>—</span>
							</td>
							<td>{{ member.email }}</td>
							<td>
								<span
									class="user-status-badge"
									:class="
										member.isActive
											? 'user-status-badge--active'
											: 'user-status-badge--inactive'
									"
								>
									{{ member.isActive ? 'Activo' : 'Inactivo' }}
								</span>
							</td>
							<td @click.stop class="space-y-2 space-x-2">
								<button
									v-if="role === Role.MANAGER"
									class="btn btn--square mr-2"
									@click="navigateTo(`/manager/users/${member.id}`)"
									title="Ver información del usuario"
								>
									<Icon icon="ion:eye" />
								</button>
								<button
									v-if="member.isActive"
									class="btn btn--square bg-danger"
									@click="openDeactivateModal(member)"
									title="Desactivar usuario"
								>
									<Icon icon="ion:close-circle" />
								</button>
								<button
									v-else
									class="btn btn--square bg-brutalist-green"
									@click="activateUser(member.id)"
									title="Activar usuario"
								>
									<Icon icon="ion:checkmark-circle" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td colspan="5">Total</td>
							<td>{{ membersMeta?.total ?? 0 }}</td>
						</tr>
					</tfoot>
				</table>
			</div>

			<Pagination
				v-model="membersPage"
				:has-next-page="membersMeta?.hasNextPage"
				:has-previous-page="membersMeta?.hasPreviousPage"
				:last-page="membersMeta?.lastPage"
				:pending="membersPending"
			/>
		</section>

		<!-- Section 4: Danger Zone (Manager only) -->
		<section
			v-if="isManager && department"
			class="section border-2 border-dashed border-danger/40"
			aria-labelledby="delete-department-heading"
		>
			<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div class="space-y-1">
					<h2
						id="delete-department-heading"
						class="flex items-center gap-2 text-xl font-bold text-danger"
					>
						<Icon icon="ion:warning-outline" class="text-2xl" />
						Eliminar área
					</h2>
					<p class="text-sm text-on-surface-variant">
						Esta acción elimina permanentemente el área. Solo es posible cuando no tiene
						reportes asociados.
					</p>
					<p
						v-if="hasAssociatedReports"
						class="text-sm font-semibold text-on-surface"
					>
						No se puede eliminar porque tiene {{ reportsCount }}
						{{ reportsCount === 1 ? 'reporte asociado' : 'reportes asociados' }}.
					</p>
				</div>

				<button
					type="button"
					class="btn btn--danger shrink-0 uppercase"
					:class="{ 'btn--disabled': hasAssociatedReports || isDeleting }"
					:disabled="hasAssociatedReports || isDeleting"
					@click="openDeleteModal"
				>
					<Icon icon="ion:trash-outline" width="20" height="20" />
					Eliminar área
				</button>
			</div>
		</section>
	</div>

	<!-- Delete Department Confirmation Modal -->
	<Modal v-model="isDeleteModalOpen" title="Eliminar área">
		<div class="space-y-3">
			<p class="font-sans text-on-surface-variant">
				¿Estás seguro de que deseas eliminar permanentemente
				<strong class="rounded bg-zinc-100 px-1 dark:bg-zinc-800">{{
					department?.name
				}}</strong
				>? Esta acción no se puede deshacer.
			</p>
			<p v-if="department?.head" class="text-sm text-on-surface-variant">
				Si <strong>{{ department.head.name }}</strong> no lidera otras áreas, volverá al
				rol de miembro.
			</p>
			<p class="text-xs text-on-surface-variant">
				Solo se pueden eliminar áreas sin reportes asociados.
			</p>
			<p
				v-if="deleteErrorMsg"
				role="alert"
				class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
			>
				{{ deleteErrorMsg }}
			</p>
		</div>
		<template #footer>
			<button
				type="button"
				class="btn btn--nothing uppercase"
				:class="{ 'btn--disabled': isDeleting }"
				:disabled="isDeleting"
				@click="isDeleteModalOpen = false"
			>
				Cancelar
			</button>
			<button
				type="button"
				class="btn btn--danger uppercase"
				:class="{ 'btn--disabled': isDeleting }"
				:disabled="isDeleting"
				@click="confirmDelete"
			>
				<Icon
					v-if="isDeleting"
					icon="ion:loader"
					class="animate-spin"
					width="18"
					height="18"
				/>
				<Icon v-else icon="ion:trash-outline" width="18" height="18" />
				{{ isDeleting ? 'Eliminando...' : 'Eliminar' }}
			</button>
		</template>
	</Modal>

	<!-- Deactivate Confirmation Modal -->
	<Modal v-model="isDeactivateModalOpen" title="Desactivar usuario">
		<p class="mb-6 font-sans text-on-surface-variant">
			¿Estás seguro de que deseas desactivar a
			<strong class="rounded bg-zinc-100 px-1 dark:bg-zinc-800">{{
				memberToDeactivate?.name
			}}</strong
			>? El usuario dejará de poder acceder al sistema hasta que sea reactivado.
		</p>
		<p
			v-if="deactivateErrorMsg"
			role="alert"
			class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
		>
			{{ deactivateErrorMsg }}
		</p>
		<template #footer>
			<button class="btn btn--nothing" @click="isDeactivateModalOpen = false">
				Cancelar
			</button>
			<button class="btn btn--danger" @click="confirmDeactivate">Desactivar</button>
		</template>
	</Modal>

	<BannerSelectorModal
		v-model="bannerModalOpen"
		:current-banner-id="department?.bannerId ?? DEFAULT_BANNER_ID"
		@save="saveBanner"
	/>

	<DepartmentHeadSelectModal
		v-if="isManager"
		v-model="isSelectHeadModalOpen"
		:selected-head="selectedHead"
		:current-head-id="department?.head?.id ?? null"
		title="Seleccionar Jefe de Área"
		description="Elige un usuario para liderar esta área."
		@select="onSelectHead"
	/>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.section {
		@apply rounded-3xl bg-surface-container p-4 shadow-sm;
	}
	.header__banner {
		@apply relative mb-2 h-40 w-full rounded-lg bg-zinc-100 bg-cover bg-center bg-no-repeat p-4;
	}
</style>
