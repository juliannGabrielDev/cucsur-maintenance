<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { onClickOutside, useEventListener } from '@vueuse/core';
	import { useRoute, useRouter } from 'vue-router';
	import { formatDateShort } from '~/lib/utils';
	import { useAuthStore } from '~/stores/auth';
	import type { ApiReport } from '~/types/api';
	import {
		ImpactLevel,
		ReportStatus,
		ReportType,
		Role,
		TechnicianSpecialty,
	} from '~/types/domain.types';
	import {
		CAMPUS_LABELS,
		getCategoryConfig,
		IMPACT_LABELS,
		PRIORITY_LABELS,
		STATUS_LABELS,
	} from '~/utils/labels';
	import { getLatestReopenEntry } from '~/utils/reopen';
	import { getReportGuidance, type ReportGuidanceTone } from '~/utils/report-guidance';

	useHead({ title: 'Detalles del Reporte' });

	const route = useRoute();
	const { id } = route.params;
	const { $api } = useNuxtApp();
	const authStore = useAuthStore();

	const {
		data: report,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiReport>(`report-detail-${id}`, () => $api(`/reports/${id}/view`));

	const activeNavbarHrefOverride = useState<string | null>(
		'active-navbar-href-override',
		() => null,
	);
	activeNavbarHrefOverride.value = null;

	watch(
		() => report.value,
		(newReport) => {
			if (newReport && route.path.startsWith('/manager')) {
				activeNavbarHrefOverride.value =
					newReport.type === ReportType.FAULT
						? '/manager/reports/faults'
						: '/manager/reports/services';
			}
		},
		{ immediate: true },
	);

	onUnmounted(() => {
		if (route.path.startsWith('/manager')) {
			activeNavbarHrefOverride.value = null;
		}
	});

	const router = useRouter();

	const parentRoute = computed(() => {
		if (route.path.startsWith('/manager')) {
			if (!report.value) {
				return { label: 'Reportes', path: '/manager' };
			}
			return report.value.type === ReportType.FAULT
				? { label: 'Fallas', path: '/manager/reports/faults' }
				: { label: 'Servicios', path: '/manager/reports/services' };
		}
		if (route.path.startsWith('/head')) return { label: 'Reportes', path: '/head' };
		if (route.path.startsWith('/technician')) return { label: 'Tareas', path: '/technician' };
		return { label: 'Mis Reportes', path: '/member' };
	});

	const errorStatusCode = computed(() => {
		const err = error.value as {
			statusCode?: number;
			status?: number;
			response?: { status?: number };
		} | null;
		return err?.statusCode ?? err?.status ?? err?.response?.status ?? null;
	});

	const isForbiddenError = computed(() => errorStatusCode.value === 403);
	const isNotFoundError = computed(() => errorStatusCode.value === 404);

	const reportGuidance = computed(() => {
		if (!report.value) return null;
		return getReportGuidance(report.value, authStore.user?.role, authStore.user?.id);
	});

	const guidanceBadgeClasses: Record<ReportGuidanceTone, string> = {
		warning: 'bg-brutalist-yellow text-zinc-950',
		info: 'bg-primary text-white',
		success: 'bg-brutalist-green text-zinc-950',
		danger: 'bg-danger text-white',
		neutral: 'bg-zinc-500 text-white',
	};

	const rejectionReason = computed(() => {
		const history = report.value?.statusHistory;
		if (!history || report.value?.status !== ReportStatus.REJECTED) return null;
		const rejectedEntries = history
			.filter((entry) => entry.status === ReportStatus.REJECTED && entry.comment?.trim())
			.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
		return rejectedEntries[0] ?? null;
	});

	const reopenReason = computed(() => {
		if (report.value?.status !== ReportStatus.IN_PROGRESS) return null;
		const entry = getLatestReopenEntry(report.value?.statusHistory);
		return entry?.comment?.trim() ? entry : null;
	});

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.state?.back) {
			router.back();
		} else {
			navigateTo(parentRoute.value.path);
		}
	}

	const formattedDate = (dateStr: string) => {
		const date = new Date(dateStr);
		return new Intl.DateTimeFormat('es-ES', {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		}).format(date);
	};

	const imageErrors = ref<Record<string, boolean>>({});
	const evidenceImages = ref<Record<string, string>>({});
	const previewUrl = ref<string | null>(null);
	const previewCloseBtnRef = ref<HTMLButtonElement | null>(null);
	const lastFocusedThumbnail = ref<HTMLButtonElement | null>(null);

	const openPreview = (url: string | undefined, event?: Event) => {
		if (!url) return;
		const blobUrl = evidenceImages.value[url];
		if (!blobUrl) return;
		lastFocusedThumbnail.value = (event?.currentTarget as HTMLButtonElement | null) ?? null;
		previewUrl.value = blobUrl;
		nextTick(() => {
			previewCloseBtnRef.value?.focus();
		});
	};

	const closePreview = () => {
		const opener = lastFocusedThumbnail.value;
		previewUrl.value = null;
		lastFocusedThumbnail.value = null;
		if (opener) {
			nextTick(() => {
				opener.focus();
			});
		}
	};

	if (import.meta.client) {
		useEventListener('keydown', (e: KeyboardEvent) => {
			if (!previewUrl.value) return;
			if (e.key === 'Escape') {
				e.preventDefault();
				closePreview();
			} else if (e.key === 'Tab') {
				e.preventDefault();
				previewCloseBtnRef.value?.focus();
			}
		});
	}

	const hasImageError = (url: string | undefined) => {
		return !!(url && imageErrors.value[url]);
	};

	const setImageError = (url: string | undefined) => {
		if (url) {
			imageErrors.value[url] = true;
		}
	};

	if (import.meta.client) {
		watch(
			[() => report.value?.evidenceUrls, () => authStore.token],
			([paths, token], _previous, onCleanup) => {
				const controller = new AbortController();
				const objectUrls: string[] = [];
				evidenceImages.value = {};
				imageErrors.value = {};
				closePreview();
				onCleanup(() => {
					controller.abort();
					for (const url of objectUrls) URL.revokeObjectURL(url);
				});
				if (!token) return;

				for (const path of paths ?? []) {
					if (!/^\/upload\/evidence\/[a-z0-9-]+\/[a-f0-9-]{36}$/.test(path)) {
						setImageError(path);
						continue;
					}
					void $api<Blob>(path, {
						responseType: 'blob',
						redirect: 'error',
						cache: 'no-store',
						signal: controller.signal,
					}).then((blob) => {
						if (controller.signal.aborted) return;
						const url = URL.createObjectURL(blob);
						objectUrls.push(url);
						evidenceImages.value[path] = url;
					}).catch(() => {
						if (!controller.signal.aborted) setImageError(path);
					});
				}
			},
			{ immediate: true },
		);
	}

	const statusBorderClass = computed(() => {
		if (!report.value) return '';
		switch (report.value.status) {
			case ReportStatus.PENDING_APPROVAL:
				return 'border-b-brutalist-yellow';
			case ReportStatus.APPROVED:
			case ReportStatus.RESOLVED:
				return 'border-b-brutalist-green';
			case ReportStatus.REJECTED:
			case ReportStatus.CANCELLED:
				return 'border-b-zinc-500';
			case ReportStatus.ASSIGNED:
				return 'border-b-brutalist-purple';
			case ReportStatus.IN_PROGRESS:
				return 'border-b-blue-600';
			case ReportStatus.CLOSED:
			default:
				return 'border-b-zinc-500';
		}
	});

	const statusConfig: Record<ReportStatus, { label: string; class: string; bgClass: string }> = {
		[ReportStatus.PENDING_APPROVAL]: {
			label: STATUS_LABELS[ReportStatus.PENDING_APPROVAL],
			class: 'bg-brutalist-yellow text-zinc-950',
			bgClass: 'bg-brutalist-yellow/10 border-brutalist-yellow text-brutalist-yellow',
		},
		[ReportStatus.APPROVED]: {
			label: STATUS_LABELS[ReportStatus.APPROVED],
			class: 'bg-brutalist-green text-zinc-950',
			bgClass: 'bg-brutalist-green/10 border-brutalist-green text-brutalist-green',
		},
		[ReportStatus.REJECTED]: {
			label: STATUS_LABELS[ReportStatus.REJECTED],
			class: 'bg-danger text-white',
			bgClass: 'bg-danger/10 border-danger text-danger',
		},
		[ReportStatus.ASSIGNED]: {
			label: STATUS_LABELS[ReportStatus.ASSIGNED],
			class: 'bg-brutalist-purple text-white',
			bgClass: 'bg-brutalist-purple/10 border-brutalist-purple text-brutalist-purple',
		},
		[ReportStatus.IN_PROGRESS]: {
			label: STATUS_LABELS[ReportStatus.IN_PROGRESS],
			class: 'bg-blue-600 text-white',
			bgClass: 'bg-blue-600/10 border-blue-600 text-blue-600',
		},
		[ReportStatus.RESOLVED]: {
			label: STATUS_LABELS[ReportStatus.RESOLVED],
			class: 'bg-brutalist-green text-zinc-950',
			bgClass: 'bg-brutalist-green/10 border-brutalist-green text-brutalist-green',
		},
		[ReportStatus.CLOSED]: {
			label: STATUS_LABELS[ReportStatus.CLOSED],
			class: 'bg-zinc-500 text-white',
			bgClass: 'bg-zinc-500/10 border-zinc-500 text-zinc-500',
		},
		[ReportStatus.CANCELLED]: {
			label: STATUS_LABELS[ReportStatus.CANCELLED],
			class: 'btn--nothing',
			bgClass: 'bg-zinc-500/10 border-zinc-500 text-zinc-500',
		},
	};

	// --- Status transition compute & state ---
	const canStart = computed(() => {
		if (!report.value) return false;
		const isAssigned = report.value.status === ReportStatus.ASSIGNED;
		const isTechnician = authStore.user?.role === Role.TECHNICIAN;
		const isManager = authStore.user?.role === Role.MANAGER;

		if (!isAssigned) return false;
		if (isManager) return true;
		if (isTechnician && report.value.assignedToId === authStore.user?.id) return true;
		return false;
	});

	const canResolve = computed(() => {
		if (!report.value) return false;
		const isInProgress = report.value.status === ReportStatus.IN_PROGRESS;
		const isTechnician = authStore.user?.role === Role.TECHNICIAN;
		const isManager = authStore.user?.role === Role.MANAGER;

		if (!isInProgress) return false;
		if (isManager) return true;
		if (isTechnician && report.value.assignedToId === authStore.user?.id) return true;
		return false;
	});

	const canClose = computed(() => {
		if (!report.value) return false;
		const isResolved = report.value.status === ReportStatus.RESOLVED;
		const isManager = authStore.user?.role === Role.MANAGER;
		return isResolved && isManager;
	});

	const canReopen = computed(() => {
		if (!report.value) return false;
		return (
			report.value.status === ReportStatus.RESOLVED &&
			authStore.user?.role === Role.MANAGER
		);
	});

	const canCancel = computed(() => {
		if (!report.value) return false;
		const status = report.value.status;
		const role = authStore.user?.role;
		const isCreator = report.value.createdById === authStore.user?.id;

		if (role === Role.MANAGER) {
			return status === ReportStatus.PENDING_APPROVAL || status === ReportStatus.APPROVED;
		}
		if (role === Role.MEMBER || isCreator) {
			return status === ReportStatus.PENDING_APPROVAL;
		}
		return false;
	});

	const canAssign = computed(() => {
		if (!report.value) return false;
		const isApproved = report.value.status === ReportStatus.APPROVED;
		const isManager = authStore.user?.role === Role.MANAGER;
		return isApproved && isManager && !report.value.assignedToId;
	});

	const canReassign = computed(() => {
		if (!report.value) return false;
		const status = report.value.status;
		const isManager = authStore.user?.role === Role.MANAGER;
		const isValidStatus =
			status === ReportStatus.APPROVED ||
			status === ReportStatus.ASSIGNED ||
			status === ReportStatus.IN_PROGRESS;
		return isManager && isValidStatus && !!report.value.assignedToId;
	});

	const { showToast } = useToast();

	// Transitions state
	type TransitionAction = 'START' | 'RESOLVE' | 'CLOSE' | 'REOPEN' | 'CANCEL';
	const isTransitionModalOpen = ref(false);
	const transitionAction = ref<TransitionAction | null>(null);
	const transitionComment = ref('');
	const transitionCommentError = ref('');
	const transitionError = ref('');
	const transitionLoading = ref(false);

	const isTransitionCommentRequired = computed(() => transitionAction.value === 'REOPEN');

	const isTerminalStatus = computed(() =>
		[ReportStatus.CLOSED, ReportStatus.CANCELLED, ReportStatus.REJECTED].includes(
			report.value?.status as ReportStatus,
		),
	);

	function validateTransitionComment(): string {
		const trimmed = transitionComment.value.trim();
		if (isTransitionCommentRequired.value && !trimmed) {
			return 'El motivo de la reapertura es obligatorio.';
		}
		if (trimmed && (trimmed.length < 5 || trimmed.length > 500)) {
			return isTransitionCommentRequired.value
				? 'El motivo debe tener entre 5 y 500 caracteres.'
				: 'El comentario debe tener entre 5 y 500 caracteres.';
		}
		return '';
	}

	watch(transitionComment, () => {
		if (transitionCommentError.value) transitionCommentError.value = '';
	});

	function resetTransitionModalState() {
		transitionComment.value = '';
		transitionCommentError.value = '';
		transitionError.value = '';
	}

	const transitionModalTitle = computed(() => {
		switch (transitionAction.value) {
			case 'START':
				return 'Iniciar Trabajo';
			case 'RESOLVE':
				return 'Marcar como Resuelto';
			case 'CLOSE':
				return 'Cerrar Reporte';
			case 'REOPEN':
				return 'Reabrir Reporte';
			case 'CANCEL':
				return 'Cancelar Reporte';
			default:
				return 'Confirmar Acción';
		}
	});

	const transitionModalDescription = computed(() => {
		switch (transitionAction.value) {
			case 'START':
				return '¿Estás seguro de que deseas iniciar el trabajo en este reporte? El estado cambiará a En Progreso.';
			case 'RESOLVE':
				return '¿Estás seguro de que la falla o servicio ha sido resuelto?';
			case 'CLOSE':
				return '¿Estás seguro de que deseas cerrar este reporte? Esta acción es definitiva.';
			case 'REOPEN':
				return 'El reporte volverá a estado En Progreso para que el técnico atienda las observaciones. Indica el motivo de la reapertura.';
			case 'CANCEL':
				return '¿Estás seguro de que deseas cancelar este reporte?';
			default:
				return '';
		}
	});

	function openTransitionModal(action: TransitionAction) {
		transitionAction.value = action;
		resetTransitionModalState();
		isTransitionModalOpen.value = true;
	}

	function closeTransitionModal() {
		isTransitionModalOpen.value = false;
		resetTransitionModalState();
	}

	const TRANSITION_SUCCESS_MESSAGES: Record<TransitionAction, string> = {
		START: 'Trabajo iniciado correctamente.',
		RESOLVE: 'Reporte marcado como resuelto.',
		CLOSE: 'Reporte cerrado correctamente.',
		REOPEN: 'Reporte reabierto correctamente.',
		CANCEL: 'Reporte cancelado correctamente.',
	};

	async function handleTransition() {
		if (!transitionAction.value || transitionLoading.value) return;

		const validationMessage = validateTransitionComment();
		if (validationMessage) {
			transitionCommentError.value = validationMessage;
			return;
		}

		const trimmed = transitionComment.value.trim();
		const action = transitionAction.value;

		transitionLoading.value = true;
		transitionError.value = '';
		transitionCommentError.value = '';

		let endpoint = '';
		switch (action) {
			case 'START':
				endpoint = `/reports/${id}/start`;
				break;
			case 'RESOLVE':
				endpoint = `/reports/${id}/resolve`;
				break;
			case 'CLOSE':
				endpoint = `/reports/${id}/close`;
				break;
			case 'REOPEN':
				endpoint = `/reports/${id}/reopen`;
				break;
			case 'CANCEL':
				endpoint = `/reports/${id}/cancel`;
				break;
		}

		try {
			await $api(endpoint, {
				method: 'PATCH',
				body: { comment: trimmed || undefined },
			});
			await refreshNuxtData(`report-detail-${id}`);
			closeTransitionModal();
			showToast(TRANSITION_SUCCESS_MESSAGES[action]);
		} catch (err: any) {
			console.error(err);
			transitionError.value = err.data?.message || 'Error al procesar el cambio de estado.';
		} finally {
			transitionLoading.value = false;
		}
	}

	// --- Technician assignment state & fetch ---
	const isAssignModalOpen = ref(false);
	const assignSearchInput = ref('');
	const assignSearch = ref('');
	const assignPage = ref(1);
	const assignSpecialty = ref<string>(''); // Empty string represents 'All'
	const isSpecialtyMenuOpen = ref(false);
	const specialtyDropdownRef = ref<HTMLElement | null>(null);

	onClickOutside(specialtyDropdownRef, () => {
		isSpecialtyMenuOpen.value = false;
	});

	const selectedSpecialtyConfig = computed(() =>
		assignSpecialty.value
			? TECHNICIAN_SPECIALTY_CONFIG[assignSpecialty.value as TechnicianSpecialty]
			: null,
	);

	function selectAssignSpecialty(key: string) {
		assignSpecialty.value = key;
		assignPage.value = 1;
		isSpecialtyMenuOpen.value = false;
	}
	const assignComment = ref('');
	const assignCommentError = ref('');
	const assignError = ref('');
	const assignLoading = ref(false);

	watch(assignComment, () => {
		if (assignCommentError.value) assignCommentError.value = '';
	});

	function validateAssignComment(): string {
		const trimmed = assignComment.value.trim();
		if (trimmed && (trimmed.length < 5 || trimmed.length > 500)) {
			return 'El comentario debe tener entre 5 y 500 caracteres.';
		}
		return '';
	}

	const selectedTechnician = ref<any>(null);

	let assignSearchTimeout: any;
	watch(assignSearchInput, (newVal) => {
		clearTimeout(assignSearchTimeout);
		assignSearchTimeout = setTimeout(() => {
			assignSearch.value = newVal;
			assignPage.value = 1;
		}, 500);
	});

	const isManager = computed(() => authStore.user?.role === Role.MANAGER);
	const isReassignMode = computed(() => Boolean(report.value?.assignedToId));

	const {
		data: techniciansResponse,
		pending: techniciansPending,
		error: techniciansError,
		refresh: refreshTechnicians,
	} = await useAsyncData<any>(
		'technicians-list',
		() => {
			if (!isManager.value) return Promise.resolve(null);
			return $api('/users/technician/list', {
				query: {
					page: assignPage.value,
					search: assignSearch.value || undefined,
					specialty: assignSpecialty.value || undefined,
					limit: 10,
				},
			});
		},
		{
			immediate: isManager.value,
			watch: [isManager, assignPage, assignSearch, assignSpecialty],
		},
	);

	const technicians = computed(() =>
		(techniciansResponse.value?.data ?? []).filter((tech: any) => tech.isActive !== false),
	);
	const assignMeta = computed(() => techniciansResponse.value?.meta);

	function resetAssignModalState() {
		clearTimeout(assignSearchTimeout);
		selectedTechnician.value = null;
		assignComment.value = '';
		assignCommentError.value = '';
		assignError.value = '';
		assignSearchInput.value = '';
		assignSearch.value = '';
		assignPage.value = 1;
		assignSpecialty.value = '';
		isSpecialtyMenuOpen.value = false;
	}

	function isCurrentAssignee(tech: any) {
		return Boolean(report.value?.assignedToId && tech.id === report.value.assignedToId);
	}

	function selectTechnician(tech: any) {
		if (isCurrentAssignee(tech) || tech.isActive === false) return;
		selectedTechnician.value = tech;
	}

	function openAssignModal() {
		resetAssignModalState();
		isAssignModalOpen.value = true;
	}

	watch(isAssignModalOpen, (isOpen) => {
		if (!isOpen) resetAssignModalState();
	});

	async function handleAssign() {
		if (
			!selectedTechnician.value ||
			isCurrentAssignee(selectedTechnician.value) ||
			assignLoading.value
		) {
			return;
		}

		const validationMessage = validateAssignComment();
		if (validationMessage) {
			assignCommentError.value = validationMessage;
			return;
		}

		assignLoading.value = true;
		assignError.value = '';
		assignCommentError.value = '';

		const wasReassign = Boolean(report.value?.assignedToId);
		const endpoint = wasReassign
			? `/reports/${id}/reassign`
			: `/reports/${id}/assign`;

		try {
			await $api(endpoint, {
				method: 'PATCH',
				body: {
					assignedToId: selectedTechnician.value.id,
					comment: assignComment.value.trim() || undefined,
				},
			});
			await refreshNuxtData(`report-detail-${id}`);
			isAssignModalOpen.value = false;
			showToast(
				wasReassign
					? 'Técnico reasignado correctamente.'
					: 'Técnico asignado correctamente.',
			);
		} catch (err: any) {
			console.error(err);
			assignError.value = err.data?.message || 'Error al asignar el técnico.';
		} finally {
			assignLoading.value = false;
		}
	}

	const priorityLoading = ref(false);

	async function handlePriorityChange(newPriority: any) {
		if (priorityLoading.value || isTerminalStatus.value) return;
		priorityLoading.value = true;
		try {
			await $api(`/reports/${id}/priority`, {
				method: 'PATCH',
				body: { priority: newPriority },
			});
			await refreshNuxtData(`report-detail-${id}`);
			showToast('Prioridad actualizada correctamente.');
		} catch (err: any) {
			console.error(err);
			showToast(err.data?.message || 'Error al cambiar la prioridad.');
			await refreshNuxtData(`report-detail-${id}`);
		} finally {
			priorityLoading.value = false;
		}
	}

	const isManagerOrTechnician = computed(() => {
		const role = authStore.user?.role;
		return role === Role.MANAGER || role === Role.TECHNICIAN;
	});

	const activeTab = ref<'history' | 'worklogs'>('history');

	const canAddWorkLog = computed(() => {
		if (!report.value) return false;
		const isTechnician = authStore.user?.role === Role.TECHNICIAN;
		const isAssigned = report.value.assignedToId === authStore.user?.id;
		const isStatusValid =
			report.value.status === ReportStatus.ASSIGNED ||
			report.value.status === ReportStatus.IN_PROGRESS;
		return isTechnician && isAssigned && isStatusValid;
	});

	const isWorkLogModalOpen = ref(false);
	const workLogComment = ref('');
	const workLogCommentError = ref('');
	const workLogRequiresAttention = ref(false);
	const workLogError = ref('');
	const workLogLoading = ref(false);

	function validateWorkLogComment(): string {
		const trimmed = workLogComment.value.trim();
		if (!trimmed) {
			return 'La descripción del trabajo es obligatoria.';
		}
		if (trimmed.length > 500) {
			return 'El comentario es muy largo, máximo 500 caracteres.';
		}
		return '';
	}

	watch(workLogComment, () => {
		if (workLogCommentError.value) workLogCommentError.value = '';
		if (workLogError.value) workLogError.value = '';
	});

	function resetWorkLogModalState() {
		workLogComment.value = '';
		workLogCommentError.value = '';
		workLogRequiresAttention.value = false;
		workLogError.value = '';
	}

	function openWorkLogModal() {
		resetWorkLogModalState();
		isWorkLogModalOpen.value = true;
	}

	function closeWorkLogModal() {
		isWorkLogModalOpen.value = false;
		resetWorkLogModalState();
	}

	async function handleAddWorkLog() {
		if (workLogLoading.value) return;

		const validationMessage = validateWorkLogComment();
		if (validationMessage) {
			workLogCommentError.value = validationMessage;
			return;
		}

		const trimmed = workLogComment.value.trim();
		const requiresAttention = workLogRequiresAttention.value;

		workLogLoading.value = true;
		workLogError.value = '';
		workLogCommentError.value = '';

		try {
			await $api(`/reports/${id}/logs`, {
				method: 'POST',
				body: {
					comment: trimmed,
					requiresManagerAttention: requiresAttention,
				},
			});
			await refreshNuxtData(`report-detail-${id}`);
			closeWorkLogModal();
			showToast(
				requiresAttention
					? 'Registro guardado. Se notificó a Servicios Generales.'
					: 'Registro de trabajo guardado correctamente.',
			);
		} catch (err: any) {
			console.error(err);
			workLogError.value = err.data?.message || 'Error al registrar el trabajo.';
		} finally {
			workLogLoading.value = false;
		}
	}

	const reportCategoryConfig = computed(() => getCategoryConfig(report.value?.category));
</script>

<template>
	<div class="space-y-8 pb-12">
		<!-- Navigation -->
		<div class="flex items-center gap-2 px-1">
			<NuxtLink
				:to="parentRoute.path"
				@click.prevent="handleBack"
				class="cursor-pointer text-sm font-medium text-on-surface-variant underline hover:text-on-surface"
			>
				{{ parentRoute.label }}
			</NuxtLink>
			<span class="text-sm text-on-surface-variant">/</span>
			<span class="text-sm font-medium text-on-surface-variant"
				>Reporte #{{ id?.toString().slice(-8) }}</span
			>
		</div>

		<ReportDetailSkeleton v-if="pending" />

		<section
			v-else-if="isForbiddenError"
			role="alert"
			class="mx-auto flex max-w-xl flex-col items-center gap-4 p-8 text-center"
		>
			<img src="~/assets/images/emojis/hole_3d.png" alt="Sin acceso" class="h-24 w-24" />
			<span class="chispas">Acceso restringido</span>
			<h2>No tienes acceso a este reporte.</h2>
			<p class="error-description">
				Este reporte fue reasignado o ya no tienes acceso.
			</p>
			<NuxtLink
				:to="parentRoute.path"
				class="btn btn--primary mt-4 cursor-pointer uppercase"
			>
				<Icon icon="ion:arrow-back" />
				Volver a {{ parentRoute.label }}
			</NuxtLink>
		</section>

		<section
			v-else-if="isNotFoundError"
			role="alert"
			class="mx-auto flex max-w-xl flex-col items-center gap-4 p-8 text-center"
		>
			<img src="~/assets/images/emojis/hole_3d.png" alt="No encontrado" class="h-24 w-24" />
			<span class="chispas">404</span>
			<h2>Reporte no encontrado.</h2>
			<p class="error-description">
				No encontramos la información de este reporte o el enlace ya no es válido.
			</p>
			<NuxtLink
				:to="parentRoute.path"
				class="btn btn--primary mt-4 cursor-pointer uppercase"
			>
				<Icon icon="ion:arrow-back" aria-hidden="true" />
				Volver a {{ parentRoute.label }}
			</NuxtLink>
		</section>

		<section
			v-else-if="error"
			role="alert"
			class="mx-auto flex max-w-xl flex-col items-center gap-4 p-8 text-center"
		>
			<img src="~/assets/images/emojis/hole_3d.png" alt="Error" class="h-24 w-24" />
			<span class="chispas">¡Chispas!</span>
			<h2>Algo salió mal.</h2>
			<p class="error-description">
				No pudimos cargar la información de este reporte en este momento. Intenta de nuevo.
			</p>
			<div class="mt-4 flex flex-wrap justify-center gap-3">
				<button
					type="button"
					@click="refresh()"
					class="btn btn--danger cursor-pointer uppercase"
				>
					<Icon icon="ion:refresh-outline" aria-hidden="true" />
					Reintentar
				</button>
				<button
					type="button"
					@click="handleBack"
					class="btn btn--nothing cursor-pointer uppercase"
				>
					<Icon icon="ion:arrow-back" aria-hidden="true" />
					Volver a {{ parentRoute.label }}
				</button>
			</div>
		</section>

		<div v-else-if="report" class="space-y-8">
			<!-- Evidence Preview Stack -->
			<div
				v-if="
					!report.queuePreview &&
					(report.type === ReportType.FAULT ||
						(report.evidenceUrls && report.evidenceUrls.length > 0))
				"
				class="images"
			>
				<!-- No images state -->
				<div
					v-if="!report.evidenceUrls || report.evidenceUrls.length === 0"
					class="images__card images__card--nothing"
				>
					<Icon icon="ion:images-outline" class="images__icon" width="24" />
					<p class="text-caption">No se adjuntaron imágenes.</p>
				</div>

				<!-- Stacked images state (2 or more) -->
				<div v-else-if="report.evidenceUrls.length >= 2" class="relative h-32 w-45">
					<!-- First image -->
					<button
						v-if="!hasImageError(report.evidenceUrls[0])"
						type="button"
						class="images__card images__card--ok left-0 -rotate-[5deg]"
						:disabled="!evidenceImages[report.evidenceUrls[0]]"
						aria-label="Ver evidencia 1 en tamaño completo"
						@click="openPreview(report.evidenceUrls[0], $event)"
					>
						<img
							:src="evidenceImages[report.evidenceUrls[0]]"
							@error="setImageError(report.evidenceUrls[0])"
							alt="Evidencia 1"
							class="size-full object-cover"
						/>
					</button>
					<div v-else class="images__card images__card--error left-0 -rotate-[5deg]">
						<Icon icon="ion:images-outline" class="images__icon" width="24" />
						<p class="text-caption">No se pudo cargar.</p>
					</div>

					<!-- Second image -->
					<button
						v-if="!hasImageError(report.evidenceUrls[1])"
						type="button"
						class="images__card images__card--ok right-0 rotate-15"
						:disabled="!evidenceImages[report.evidenceUrls[1]]"
						aria-label="Ver evidencia 2 en tamaño completo"
						@click="openPreview(report.evidenceUrls[1], $event)"
					>
						<img
							:src="evidenceImages[report.evidenceUrls[1]]"
							@error="setImageError(report.evidenceUrls[1])"
							alt="Evidencia 2"
							class="size-full object-cover"
						/>
					</button>
					<div v-else class="images__card images__card--error right-0 rotate-15">
						<Icon icon="ion:images-outline" class="images__icon" width="24" />
						<p class="text-caption">No se pudo cargar.</p>
					</div>
				</div>

				<!-- Single image state -->
				<div v-else-if="report.evidenceUrls.length === 1" class="relative size-32">
					<button
						v-if="!hasImageError(report.evidenceUrls[0])"
						type="button"
						class="images__card images__card--ok inset-0"
						:disabled="!evidenceImages[report.evidenceUrls[0]]"
						aria-label="Ver evidencia en tamaño completo"
						@click="openPreview(report.evidenceUrls[0], $event)"
					>
						<img
							:src="evidenceImages[report.evidenceUrls[0]]"
							@error="setImageError(report.evidenceUrls[0])"
							alt="Evidencia"
							class="size-full object-cover"
						/>
					</button>
					<div v-else class="images__card images__card--error inset-0">
						<Icon icon="ion:images-outline" class="images__icon" width="24" />
						<p class="text-caption">No se pudo cargar la imagen.</p>
					</div>
				</div>
			</div>

			<!-- Header Block -->
			<div class="brutalist-section" :class="statusBorderClass">
				<div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
					<div class="space-y-3">
						<div class="flex items-center gap-2">
							<span
								class="rounded bg-zinc-950 px-2.5 py-0.5 text-xs font-black tracking-wider text-nowrap text-zinc-50 uppercase dark:bg-zinc-50 dark:text-zinc-950"
							>
								Reporte No.
							</span>
							<span
								class="truncate font-mono text-sm font-bold text-nowrap break-all text-on-surface-variant"
							>
								#{{ report.id }}
							</span>
						</div>
						<h2
							class="text-center font-super text-2xl font-bold tracking-tight md:text-left md:text-3xl"
						>
							{{ report.subject }}
						</h2>
						<div class="flex justify-center md:justify-start">
							<Chip
								:label="statusConfig[report.status]?.label"
								:bgColor="statusConfig[report.status]?.class"
							/>
						</div>
					</div>
					<div class="flex flex-wrap justify-center gap-2">
						<button
							v-if="canStart"
							class="btn uppercase"
							type="button"
							@click="openTransitionModal('START')"
						>
							Iniciar Trabajo
						</button>
						<button
							v-if="canResolve"
							class="btn uppercase"
							type="button"
							@click="openTransitionModal('RESOLVE')"
						>
							Resolver
						</button>
						<button
							v-if="canClose"
							class="btn uppercase"
							type="button"
							@click="openTransitionModal('CLOSE')"
						>
							Cerrar Reporte
						</button>
						<button
							v-if="canReopen"
							class="btn btn--danger uppercase"
							type="button"
							@click="openTransitionModal('REOPEN')"
						>
							Reabrir
						</button>
						<button
							v-if="canCancel"
							class="btn btn--nothing uppercase"
							type="button"
							@click="openTransitionModal('CANCEL')"
						>
							Cancelar
						</button>
						<slot name="actions" :report="report" />
					</div>
				</div>

				<div class="flex justify-end pt-6">
					<span
						class="text-right text-xs font-bold tracking-wider text-on-surface-variant uppercase"
					>
						Última actualización: {{ formatDateShort(report.updatedAt) }}
					</span>
				</div>
			</div>

			<!-- Owner & Next Action Guidance (Tier 1 soft container + Tier 3 .box accent) -->
			<section
				v-if="reportGuidance"
				role="region"
				aria-label="Propietario y siguiente acción"
				class="flex flex-col gap-4 rounded-3xl bg-surface-container p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6"
			>
				<div class="flex items-start gap-4">
					<div
						class="box flex shrink-0 items-center justify-center p-2.5 text-xl"
						:class="guidanceBadgeClasses[reportGuidance.tone]"
					>
						<Icon
							:icon="
								reportGuidance.tone === 'danger'
									? 'ion:alert-circle-outline'
									: reportGuidance.tone === 'success'
										? 'ion:checkmark-circle-outline'
										: reportGuidance.tone === 'warning'
											? 'ion:time-outline'
											: 'ion:compass-outline'
							"
							aria-hidden="true"
						/>
					</div>
					<div class="min-w-0 space-y-1">
						<p
							class="text-xs font-medium tracking-wider text-on-surface-variant uppercase"
						>
							Propietario actual
						</p>
						<p class="font-display text-base font-bold text-on-surface">
							{{ reportGuidance.owner }}
						</p>
						<p class="font-sans text-sm leading-relaxed text-on-surface-variant">
							<span class="font-semibold text-on-surface">Siguiente acción:</span>
							{{ reportGuidance.nextAction }}
						</p>
					</div>
				</div>
				<NuxtLink
					v-if="reportGuidance.recoveryCta"
					:to="reportGuidance.recoveryCta.to"
					class="btn btn--primary btn--compact shrink-0 self-start uppercase sm:self-center"
				>
					<Icon icon="ion:add-circle-outline" width="16" height="16" aria-hidden="true" />
					{{ reportGuidance.recoveryCta.label }}
				</NuxtLink>
			</section>

			<!-- Grid Details and History -->
			<section class="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
				<!-- Left Column: Status overview and basic info -->
				<div class="space-y-6 lg:col-span-1">
					<!-- Details & Categories -->
					<section class="space-y-4">
						<h3 class="flex items-center gap-2">
							<Icon icon="ion:information-circle-outline" width="24" />
							Detalles del Reporte
						</h3>

						<div
							class="space-y-4 rounded-2xl border-2 border-dashed border-outline/20 bg-surface-container-high p-6 text-sm"
						>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant">Tipo</span>
								<span class="font-medium">{{
									report.type === ReportType.FAULT ? 'Falla' : 'Servicio'
								}}</span>
							</div>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant">Categoría</span>

								<span
									v-if="reportCategoryConfig"
									class="tag"
									:style="{
										backgroundColor: reportCategoryConfig.color,
										color: reportCategoryConfig.textColor,
									}"
								>
									<Icon
										:icon="reportCategoryConfig.icon"
										class="shrink-0 text-sm"
									/>
									{{ reportCategoryConfig.label }}
								</span>
							</div>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant">Asunto</span>
								<span class="font-medium">{{ report.subject }}</span>
							</div>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant">Sede</span>
								<span class="font-medium">{{
									CAMPUS_LABELS[report.sede] || report.sede
								}}</span>
							</div>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant">¿Dónde?</span>
								<span class="font-medium">{{ report.location }}</span>
							</div>
							<div
								v-if="report.type === ReportType.FAULT"
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant"
									>Impacto considerado</span
								>
								<span
									class="tag"
									:class="{
										'bg-brutalist-green text-zinc-900':
											report.impact === ImpactLevel.LOW,
										'bg-brutalist-yellow text-zinc-900':
											report.impact === ImpactLevel.MEDIUM,
										'bg-danger text-white': report.impact === ImpactLevel.HIGH,
									}"
								>
									{{ IMPACT_LABELS[report.impact] }}
								</span>
							</div>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<label
									v-if="authStore.user?.role === Role.MANAGER && !isTerminalStatus"
									for="priority"
									class="font-bold text-on-surface-variant"
								>
									Prioridad
								</label>
								<span v-else class="font-bold text-on-surface-variant">
									Prioridad
								</span>
								<select
									v-if="authStore.user?.role === Role.MANAGER && !isTerminalStatus"
									v-model="report.priority"
									@change="handlePriorityChange(report.priority)"
									:disabled="priorityLoading"
									name="priority"
									id="priority"
									class="select py-2 text-sm font-bold"
								>
									<option
										v-for="(label, key) in PRIORITY_LABELS"
										:key="key"
										:value="key"
										:selected="report.priority === key"
									>
										{{ label }}
									</option>
								</select>
								<span v-else class="font-medium">
									{{ PRIORITY_LABELS[report.priority] || report.priority }}
								</span>
							</div>
							<div
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant"
									>Fecha de creación</span
								>
								<span class="text-xs font-medium">{{
									formattedDate(report.createdAt)
								}}</span>
							</div>
							<div
								v-if="report.slaDeadline"
								class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
							>
								<span class="font-bold text-on-surface-variant">Plazo SLA</span>
								<span class="text-xs font-medium text-danger">{{
									formattedDate(report.slaDeadline)
								}}</span>
							</div>
						</div>
					</section>
				</div>

				<!-- Right/Center Column: Description, History -->
				<div class="space-y-8 lg:col-span-2">
					<!-- Reopen Reason Callout -->
					<section
						v-if="report.status === ReportStatus.IN_PROGRESS && reopenReason"
						class="rounded-2xl border-2 border-secondary bg-secondary/10 p-5"
						role="note"
						aria-label="Motivo de la reapertura"
					>
						<h3
							class="mb-2 flex items-center gap-2 text-sm font-bold tracking-wider text-amber-800 uppercase dark:text-secondary"
						>
							<Icon
								icon="ion:refresh-circle-outline"
								width="20"
								height="20"
								aria-hidden="true"
							/>
							Motivo de la reapertura
						</h3>
						<p class="font-sans text-sm leading-relaxed text-on-surface">
							{{ reopenReason.comment }}
						</p>
						<p
							v-if="reopenReason.changedBy?.name"
							class="mt-2 text-xs text-on-surface-variant"
						>
							Reabierto por {{ reopenReason.changedBy.name }}
						</p>
					</section>

					<!-- Rejection Reason Callout -->
					<section
						v-if="report.status === ReportStatus.REJECTED && rejectionReason"
						class="rounded-2xl border-2 border-danger bg-danger/10 p-5"
						role="note"
						aria-label="Motivo del rechazo"
					>
						<h3
							class="mb-2 flex items-center gap-2 text-sm font-bold tracking-wider text-danger uppercase"
						>
							<Icon
								icon="ion:close-circle-outline"
								width="20"
								height="20"
								aria-hidden="true"
							/>
							Motivo del rechazo
						</h3>
						<p class="font-sans text-sm leading-relaxed text-on-surface">
							{{ rejectionReason.comment }}
						</p>
						<p
							v-if="rejectionReason.changedBy?.name"
							class="mt-2 text-xs text-on-surface-variant"
						>
							Rechazado por {{ rejectionReason.changedBy.name }}
						</p>
					</section>

					<!-- Description Section -->
					<p v-if="report.queuePreview" class="text-sm text-on-surface-variant">
						Vista previa de una falla disponible por especialidad.
					</p>
					<section v-else class="space-y-4">
						<h3 class="flex items-center gap-2">
							<Icon icon="ion:chatbox-ellipses-outline" width="24" />
							Descripción
						</h3>
						<div
							class="rounded-2xl border border-outline/10 bg-zinc-50 p-6 font-sans text-sm leading-relaxed whitespace-pre-line text-on-surface dark:bg-zinc-900"
						>
							{{ report.description || 'Sin descripción adicional.' }}
						</div>

						<div class="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
							<!-- Creado Por -->
							<div v-if="report.createdBy" class="flex flex-col gap-2">
								<span
									class="text-xs font-bold tracking-wider text-on-surface-variant uppercase"
								>
									Creado por
								</span>
								<div
									class="flex items-center gap-3 overflow-hidden rounded-2xl border border-outline/10 bg-surface-container-high"
								>
									<UserAvatar
										:avatar="report.createdBy.avatar"
										:photo-url="report.createdBy.avatarPhotoUrl"
										size="lg"
										class="rounded-none border-none shadow-none"
									/>
									<div class="flex flex-col leading-none">
										<NuxtLink
											v-if="authStore.user?.role === Role.MANAGER"
											:to="`/manager/users/${report.createdBy.id}`"
											class="text-sm font-bold text-on-surface underline"
										>
											{{ report.createdBy.name }}
										</NuxtLink>
										<NuxtLink
											v-else-if="
												authStore.user?.role === Role.DEPARTMENT_HEAD
											"
											:to="`/head/users/${report.createdBy.id}`"
											class="text-sm font-bold text-on-surface underline"
										>
											{{ report.createdBy.name }}
										</NuxtLink>
										<span v-else class="text-sm font-bold text-on-surface">
											{{ report.createdBy.name }}
										</span>
										<span class="mt-1 text-xs text-on-surface-variant">{{
											report.createdBy.email
										}}</span>
									</div>
								</div>
							</div>

							<!-- Asignado A -->
							<div class="flex flex-col gap-2">
								<span
									class="text-xs font-bold tracking-wider text-on-surface-variant uppercase"
								>
									Asignado a
								</span>
								<div
									v-if="report.assignedTo"
									class="flex items-center gap-3 overflow-hidden rounded-2xl border border-outline/10 bg-surface-container-high"
								>
									<UserAvatar
										:avatar="report.assignedTo.avatar"
										:photo-url="report.assignedTo.avatarPhotoUrl"
										size="lg"
										class="rounded-none border-none shadow-none"
									/>
									<div class="flex flex-1 justify-between gap-3 p-4">
										<div class="flex flex-col leading-none">
											<NuxtLink
												v-if="authStore.user?.role === Role.MANAGER"
												:to="`/manager/users/${report.assignedTo.id}`"
												class="text-sm font-bold text-on-surface underline"
											>
												{{ report.assignedTo.name }}
											</NuxtLink>
											<span
												v-else
												class="text-sm font-bold text-on-surface"
												>{{ report.assignedTo.name }}</span
											>
											<span class="mt-1 text-xs text-on-surface-variant">{{
												report.assignedTo.email
											}}</span>
										</div>
										<button
											v-if="canReassign"
											class="btn btn--square mr-1"
											title="Reasignar técnico"
											type="button"
											@click="openAssignModal"
										>
											<Icon icon="ion:swap-horizontal" width="20" />
										</button>
									</div>
								</div>
								<div
									v-else
									class="flex flex-col justify-center gap-3 rounded-2xl border border-dashed border-outline-variant bg-surface-container-high p-5 text-sm font-medium text-on-surface-variant"
								>
									<div class="flex gap-2">
										<Icon icon="ion:person-outline" class="text-lg" />
										<span>Sin personal asignado por el momento</span>
									</div>
									<button
										v-if="canAssign"
										class="btn"
										type="button"
										@click="openAssignModal"
									>
										Asignar Técnico
									</button>
								</div>
							</div>

							<!-- Desde -->
							<div class="flex flex-col gap-2">
								<span
									class="text-xs font-bold tracking-wider text-on-surface-variant uppercase"
								>
									Desde
								</span>
								<div
									v-if="report.department"
									class="flex items-center gap-2 rounded-2xl border border-outline/10 bg-surface-container-high p-4"
								>
									<Icon icon="ion:business-outline" />
									<NuxtLink
										v-if="authStore.user?.role === Role.MANAGER"
										:to="`/manager/departments/${report.department.id}`"
										class="text-sm font-bold text-on-surface underline"
									>
										{{ report.department.name }}
									</NuxtLink>
									<span v-else class="text-sm font-bold text-on-surface">{{
										report.department.name
									}}</span>
								</div>
								<div
									v-else
									class="flex items-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface-container-high p-4"
								>
									<Icon icon="ion:business-outline" />
									<span>Este reporte no pertenece a ningún departamento.</span>
								</div>
							</div>
						</div>
					</section>

					<!-- Tab switcher (only for managers and technicians) -->
					<div
						v-if="isManagerOrTechnician && !report.queuePreview"
						class="flex w-fit gap-2 rounded-3xl border border-outline/10 bg-surface-container p-2"
					>
						<button
							type="button"
							class="pill mb-0.5 px-4 py-1.5 text-xs font-bold uppercase"
							:class="
								activeTab === 'history'
									? 'bg-primary text-white'
									: 'text-on-surface-variant hover:text-on-surface'
							"
							@click="activeTab = 'history'"
						>
							<Icon
								icon="ion:git-branch-outline"
								class="mr-1 inline animate-none align-text-bottom text-base"
							/>
							Historial
						</button>
						<button
							type="button"
							class="pill mr-0.5 mb-0.5 px-4 py-1.5 text-xs font-bold uppercase"
							:class="
								activeTab === 'worklogs'
									? 'bg-primary text-white'
									: 'text-on-surface-variant hover:text-on-surface'
							"
							@click="activeTab = 'worklogs'"
						>
							<Icon
								icon="ion:journal-outline"
								class="mr-1 inline animate-none align-text-bottom text-base"
							/>
							Bitácora
						</button>
					</div>

					<!-- Status History / Timeline Section -->
					<section
						v-if="
							(!isManagerOrTechnician || activeTab === 'history') &&
							!report.queuePreview
						"
						class="space-y-6"
					>
						<h3 class="flex items-center gap-2">
							<Icon icon="ion:git-branch-outline" width="24" />
							Historial del Reporte
						</h3>

						<div
							v-if="report.statusHistory && report.statusHistory.length > 0"
							class="relative ml-4 space-y-4 border-l-2 border-dashed border-outline/20 py-2 pl-8"
						>
							<div
								v-for="history in report.statusHistory"
								:key="history.id"
								class="box mr-0.5 bg-surface-container-high"
							>
								<!-- Timeline Bullet -->
								<div
									class="absolute top-1.5 -left-3 flex h-5 w-5 items-center justify-center rounded-full border-2 border-outline shadow-[1px_1px_0px_0px_var(--color-shadow)]"
									:class="statusConfig[history.status]?.class"
								>
									<div class="h-1.5 w-1.5 rounded-full bg-zinc-950"></div>
								</div>

								<!-- Timeline Content -->
								<div class="flex flex-col gap-1.5">
									<div class="flex flex-wrap items-center gap-2.5">
										<span
											class="tag"
											:class="statusConfig[history.status]?.class"
										>
											{{ statusConfig[history.status]?.label }}
										</span>
										<span class="text-xs font-medium text-on-surface-variant">
											{{ formattedDate(history.createdAt) }}
										</span>
									</div>

									<p class="pl-0.5 text-sm font-medium text-on-surface">
										{{ history.comment || 'Sin comentarios.' }}
									</p>

									<div
										class="mt-1 flex items-center gap-2 pl-0.5 text-xs text-on-surface-variant"
									>
										<span>Cambio por</span>
										<template v-if="history.changedBy">
											<UserAvatar
												:avatar="history.changedBy.avatar"
												:photo-url="history.changedBy.avatarPhotoUrl"
												size="sm"
												class="border-none shadow-none"
											/>
											<NuxtLink
												v-if="authStore.user?.role === Role.MANAGER"
												:to="`/manager/users/${history.changedBy.id}`"
												class="font-bold text-on-surface underline"
											>
												{{ history.changedBy.name }}
											</NuxtLink>
											<span v-else class="font-bold text-on-surface">
												{{ history.changedBy.name }}
											</span>
										</template>
										<span
											v-else
											class="inline-flex items-center gap-1 font-bold text-on-surface"
										>
											<Icon icon="ion:time-outline" width="14" height="14" />
											Sistema / Escalación automática de SLA
										</span>
									</div>
								</div>
							</div>
						</div>
						<div
							v-else
							role="status"
							aria-live="polite"
							class="flex flex-col items-center justify-center gap-3 rounded-3xl bg-surface-container p-8 text-center text-sm font-medium text-on-surface-variant shadow-sm"
						>
							<Icon
								icon="ion:git-branch-outline"
								class="animate-none text-3xl text-on-surface-variant/50"
								aria-hidden="true"
							/>
							<span>No hay registros en el historial de este reporte.</span>
						</div>
					</section>

					<!-- Work Logs Section -->
					<section
						v-if="isManagerOrTechnician && activeTab === 'worklogs'"
						class="space-y-6"
					>
						<div class="flex items-center justify-between">
							<h3 class="flex items-center gap-2">
								<Icon icon="ion:journal-outline" width="24" />
								Bitácora de Trabajo
							</h3>
							<button
								v-if="canAddWorkLog"
								class="btn btn--compact"
								type="button"
								@click="openWorkLogModal"
							>
								<Icon icon="ion:add-circle-outline" width="16" />
								Agregar Registro
							</button>
						</div>

						<div
							v-if="report.workLogs && report.workLogs.length > 0"
							class="relative ml-4 space-y-4 border-l-2 border-dashed border-outline/20 py-2 pl-8"
						>
							<div
								v-for="log in report.workLogs"
								:key="log.id"
								class="box mr-0.5 bg-surface-container-high"
							>
								<!-- Timeline Bullet -->
								<div
									class="absolute top-1.5 -left-3 flex h-5 w-5 items-center justify-center rounded-full border-2 border-outline bg-primary shadow-[1px_1px_0px_0px_var(--color-shadow)]"
								>
									<Icon
										icon="ion:document-text-outline"
										class="text-xs text-white"
									/>
								</div>

								<!-- Timeline Content -->
								<div class="flex flex-col gap-1.5">
									<div class="flex flex-wrap items-center gap-2.5">
										<span
											v-if="log.requiresManagerAttention"
											class="tag bg-secondary text-xs font-bold text-zinc-950"
										>
											<Icon
												icon="ion:alert-circle-outline"
												class="shrink-0 text-sm"
												aria-hidden="true"
											/>
											Atención prioritaria
										</span>
										<span class="text-xs font-medium text-on-surface-variant">
											{{ formattedDate(log.createdAt) }}
										</span>
									</div>

									<p
										class="pl-0.5 text-sm font-medium whitespace-pre-line text-on-surface"
									>
										{{ log.comment }}
									</p>

									<div
										class="mt-1 flex items-center gap-2 pl-0.5 text-xs text-on-surface-variant"
									>
										<span>Comentario de</span>
										<UserAvatar
											:avatar="log.technician.avatar"
											:photo-url="log.technician.avatarPhotoUrl"
											size="sm"
											class="border-none shadow-none"
										/>
										<NuxtLink
											v-if="authStore.user?.role === Role.MANAGER"
											:to="`/manager/users/${log.technician.id}`"
											class="font-bold text-on-surface underline"
										>
											{{ log.technician.name }}
										</NuxtLink>
										<span v-else class="font-bold text-on-surface">
											{{ log.technician.name }}
										</span>
									</div>
								</div>
							</div>
						</div>
						<div
							v-else
							role="status"
							aria-live="polite"
							class="flex flex-col items-center justify-center gap-3 rounded-3xl bg-surface-container p-8 text-center text-sm font-medium text-on-surface-variant shadow-sm"
						>
							<Icon
								icon="ion:journal-outline"
								class="animate-none text-3xl text-on-surface-variant/50"
								aria-hidden="true"
							/>
							<span>No hay registros de trabajo en la bitácora de este reporte.</span>
						</div>
					</section>
				</div>
			</section>
		</div>
	</div>

	<!-- Modal de Transición de Estado -->
	<Modal
		v-model="isTransitionModalOpen"
		:title="transitionModalTitle"
		size="xl"
		@close="closeTransitionModal"
	>
		<p class="mb-6 text-on-surface-variant">
			{{ transitionModalDescription }}
		</p>

		<Transition
			enter-active-class="transition-all duration-200 ease-out"
			enter-from-class="opacity-0 -translate-y-1"
			leave-active-class="transition-all duration-150 ease-in"
			leave-to-class="opacity-0 -translate-y-1"
		>
			<div
				v-if="transitionError"
				role="alert"
				class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
			>
				<div class="flex items-center gap-2">
					<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
					<span>{{ transitionError }}</span>
				</div>
			</div>
		</Transition>

		<div class="input-group">
			<div class="flex items-center justify-between gap-2">
				<label for="transitionComment" class="input-label">
					{{
						isTransitionCommentRequired
							? 'Motivo de la reapertura (OBLIGATORIO)'
							: 'Comentario (OPCIONAL)'
					}}
				</label>
				<span class="text-xs text-on-surface-variant">
					{{ transitionComment.length }}/500
				</span>
			</div>
			<textarea
				v-model="transitionComment"
				name="transitionComment"
				id="transitionComment"
				maxlength="500"
				:aria-required="isTransitionCommentRequired || undefined"
				:aria-invalid="Boolean(transitionCommentError)"
				:aria-describedby="transitionCommentError ? 'transitionCommentError' : undefined"
				:class="['textarea', 'min-h-35', { 'textarea--error': transitionCommentError }]"
				:placeholder="
					isTransitionCommentRequired
						? 'Describe por qué se reabre el reporte (5 a 500 caracteres)...'
						: 'Escribe un comentario opcional sobre este cambio...'
				"
				@blur="transitionCommentError = validateTransitionComment()"
			></textarea>
			<span
				v-if="transitionCommentError"
				id="transitionCommentError"
				role="alert"
				class="input-error mt-1"
			>
				{{ transitionCommentError }}
			</span>
		</div>

		<template #footer>
			<button class="btn btn--nothing uppercase" @click="closeTransitionModal">
				Cancelar
			</button>
			<button
				class="btn uppercase"
				:class="{ 'btn--danger': isTransitionCommentRequired }"
				:disabled="transitionLoading"
				@click="handleTransition"
			>
				{{ transitionLoading ? 'Confirmando...' : 'Confirmar' }}
			</button>
		</template>
	</Modal>

	<!-- Modal de Asignación / Reasignación de Técnico -->
	<Modal
		v-model="isAssignModalOpen"
		:title="isReassignMode ? 'Reasignar Técnico' : 'Asignar Técnico'"
		size="xl"
	>
		<div class="space-y-4">
			<p class="text-sm text-on-surface-variant">
				{{
					isReassignMode
						? 'Selecciona al nuevo técnico activo que se encargará del reporte. El técnico asignado actualmente no puede volver a seleccionarse.'
						: 'Selecciona al técnico que se encargará de resolver el reporte. Puedes buscar por nombre o filtrar por especialidad.'
				}}
			</p>

			<!-- Search + Specialty filter (aligned single row, TableColumnFilter-style dropdown) -->
			<div class="flex flex-col gap-3 sm:flex-row sm:items-stretch">
				<div class="input-group mb-0 min-w-0 flex-1">
					<label for="assignSearchInput" class="sr-only">Buscar técnico</label>
					<div class="input-box h-full">
						<span class="input-icon">
							<Icon icon="ion:search-outline" :width="20" :height="20" />
						</span>
						<input
							id="assignSearchInput"
							v-model="assignSearchInput"
							type="text"
							class="input-field"
							placeholder="Buscar por nombre o correo..."
						/>
					</div>
				</div>

				<div ref="specialtyDropdownRef" class="relative shrink-0">
					<button
						type="button"
						aria-haspopup="listbox"
						:aria-expanded="isSpecialtyMenuOpen"
						aria-label="Filtrar por especialidad"
						class="inline-flex h-full min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-outline px-4 font-display text-sm font-bold shadow-[2px_2px_0px_0px_var(--color-shadow)] transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:w-auto"
						:class="
							selectedSpecialtyConfig
								? ''
								: 'bg-surface-container-high text-on-surface hover:bg-sch-hover'
						"
						:style="
							selectedSpecialtyConfig
								? {
										backgroundColor: selectedSpecialtyConfig.color,
										color: selectedSpecialtyConfig.textColor,
									}
								: undefined
						"
						@click="isSpecialtyMenuOpen = !isSpecialtyMenuOpen"
						@keydown.escape.stop="isSpecialtyMenuOpen = false"
					>
						<span class="inline-flex items-center gap-1.5">
							<Icon
								:icon="
									selectedSpecialtyConfig
										? selectedSpecialtyConfig.icon
										: 'ion:funnel-outline'
								"
								class="shrink-0 text-base"
								aria-hidden="true"
							/>
							<span>{{ selectedSpecialtyConfig?.label || 'Especialidad' }}</span>
						</span>
						<Icon
							icon="ion:chevron-down-outline"
							class="shrink-0 text-sm transition-transform"
							:class="{ 'rotate-180': isSpecialtyMenuOpen }"
							aria-hidden="true"
						/>
					</button>

					<Transition
						enter-active-class="transition duration-150 ease-out"
						enter-from-class="scale-95 -translate-y-1 opacity-0"
						leave-active-class="transition duration-100 ease-in"
						leave-to-class="scale-95 -translate-y-1 opacity-0"
					>
						<div
							v-if="isSpecialtyMenuOpen"
							role="listbox"
							aria-label="Especialidades"
							class="absolute right-0 z-50 mt-2 w-60 origin-top-right rounded-2xl bg-surface-container-high p-2.5 shadow-lg focus:outline-none"
							@keydown.escape.stop="isSpecialtyMenuOpen = false"
						>
							<div class="flex max-h-64 flex-col gap-1.5 overflow-y-auto pr-1">
								<button
									type="button"
									role="option"
									:aria-selected="!assignSpecialty"
									class="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold text-on-surface transition-colors hover:bg-surface"
									@click="selectAssignSpecialty('')"
								>
									<span>Todos (Mostrar todo)</span>
									<Icon
										v-if="!assignSpecialty"
										icon="ion:checkmark-circle"
										class="shrink-0 text-base text-on-surface"
										aria-hidden="true"
									/>
								</button>

								<hr class="my-0.5 border-outline/10" />

								<button
									v-for="(config, key) in TECHNICIAN_SPECIALTY_CONFIG"
									:key="key"
									type="button"
									role="option"
									:aria-selected="assignSpecialty === key"
									class="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface"
									@click="selectAssignSpecialty(key)"
								>
									<Chip
										:icon="config.icon"
										:label="config.label"
										:bg-color="config.color"
										:text-color="config.textColor"
									/>
									<Icon
										v-if="assignSpecialty === key"
										icon="ion:checkmark-circle"
										class="shrink-0 text-base text-on-surface"
										aria-hidden="true"
									/>
								</button>
							</div>
						</div>
					</Transition>
				</div>
			</div>

			<!-- List (Tier 1 Soft container, hairline dividers, zero nested boxes) -->
			<ErrorState
				v-if="techniciansError"
				title="No se pudieron cargar los técnicos"
				message="Ocurrió un problema al consultar el personal disponible. Intenta nuevamente."
				@retry="refreshTechnicians()"
			/>
			<div
				v-else-if="techniciansPending && technicians.length === 0"
				class="animate-pulse rounded-2xl bg-surface-container py-8 text-center text-sm font-medium text-on-surface-variant shadow-sm"
			>
				Cargando técnicos...
			</div>
			<div
				v-else-if="technicians.length === 0"
				class="rounded-2xl bg-surface-container py-8 text-center text-sm font-medium text-on-surface-variant shadow-sm"
			>
				No se encontraron técnicos con los filtros aplicados.
			</div>
			<div
				v-else
				class="max-h-72 divide-y divide-on-surface/10 overflow-x-hidden overflow-y-auto rounded-2xl bg-surface-container shadow-sm"
			>
				<button
					v-for="tech in technicians"
					:key="tech.id"
					type="button"
					:disabled="isCurrentAssignee(tech)"
					:aria-disabled="isCurrentAssignee(tech) || undefined"
					:aria-pressed="selectedTechnician?.id === tech.id"
					class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
					:class="{
						'cursor-pointer hover:bg-sc-hover':
							!isCurrentAssignee(tech) && selectedTechnician?.id !== tech.id,
						'cursor-not-allowed opacity-55': isCurrentAssignee(tech),
						'bg-primary/10 ring-1 ring-inset ring-primary/40':
							selectedTechnician?.id === tech.id,
					}"
					@click="selectTechnician(tech)"
				>
					<div class="flex min-w-0 items-center gap-3">
						<UserAvatar :avatar="tech.avatar" :photo-url="tech.avatarPhotoUrl" size="md" class="shrink-0 shadow-none" />
						<div class="min-w-0">
							<p class="truncate font-sans text-sm font-bold text-on-surface">
								{{ tech.name }}
							</p>
							<p class="truncate text-xs text-on-surface-variant">
								{{ tech.email || 'Sin correo registrado' }}
							</p>
						</div>
					</div>
					<div class="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
						<span
							v-if="isCurrentAssignee(tech)"
							class="tag bg-zinc-200 text-xs text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100"
						>
							Asignado actual
						</span>
						<Chip
							v-for="spec in tech.specialties"
							:key="spec"
							:icon="TECHNICIAN_SPECIALTY_CONFIG[spec as TechnicianSpecialty]?.icon"
							:label="
								TECHNICIAN_SPECIALTY_CONFIG[spec as TechnicianSpecialty]?.label ||
								spec
							"
							:bg-color="
								TECHNICIAN_SPECIALTY_CONFIG[spec as TechnicianSpecialty]?.color
							"
							:text-color="
								TECHNICIAN_SPECIALTY_CONFIG[spec as TechnicianSpecialty]?.textColor
							"
							icon-only
						/>
						<Icon
							v-if="selectedTechnician?.id === tech.id"
							icon="ion:checkmark-circle"
							class="ml-1 shrink-0 text-xl text-primary"
							aria-hidden="true"
						/>
					</div>
				</button>
			</div>

			<!-- Pagination -->
			<Pagination
				v-if="assignMeta && assignMeta.lastPage > 1"
				v-model="assignPage"
				:has-next-page="assignPage < assignMeta.lastPage"
				:has-previous-page="assignPage > 1"
				:last-page="assignMeta.lastPage"
				:pending="techniciansPending"
			/>

			<!-- Comment / Note -->
			<div class="input-group pt-2">
				<div class="flex items-center justify-between gap-2">
					<label for="assignComment" class="input-label">
						Nota o Comentario (OPCIONAL)
					</label>
					<span class="text-xs text-on-surface-variant">
						{{ assignComment.length }}/500
					</span>
				</div>
				<textarea
					v-model="assignComment"
					name="assignComment"
					id="assignComment"
					maxlength="500"
					:aria-invalid="Boolean(assignCommentError)"
					:aria-describedby="assignCommentError ? 'assignCommentError' : undefined"
					:class="['textarea', 'min-h-24', { 'textarea--error': assignCommentError }]"
					placeholder="EJ. Favor de dar prioridad alta..."
					@blur="assignCommentError = validateAssignComment()"
				></textarea>
				<span
					v-if="assignCommentError"
					id="assignCommentError"
					role="alert"
					class="input-error mt-1"
				>
					{{ assignCommentError }}
				</span>
			</div>

			<!-- Error Feedback -->
			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-1"
				leave-active-class="transition-all duration-150 ease-in"
				leave-to-class="opacity-0 -translate-y-1"
			>
				<div
					v-if="assignError"
					role="alert"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
				>
					<div class="flex items-center gap-2">
						<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
						<span>{{ assignError }}</span>
					</div>
				</div>
			</Transition>
		</div>

		<template #footer>
			<button class="btn btn--nothing uppercase" @click="isAssignModalOpen = false">
				Cancelar
			</button>
			<button
				class="btn uppercase"
				:disabled="
					!selectedTechnician ||
					isCurrentAssignee(selectedTechnician) ||
					assignLoading
				"
				@click="handleAssign"
			>
				{{
					assignLoading
						? isReassignMode
							? 'Reasignando...'
							: 'Asignando...'
						: isReassignMode
							? 'Reasignar'
							: 'Asignar'
				}}
			</button>
		</template>
	</Modal>

	<Modal
		v-model="isWorkLogModalOpen"
		title="Agregar Registro de Trabajo"
		size="xl"
		@close="closeWorkLogModal"
	>
		<div class="space-y-4">
			<p class="text-sm text-on-surface-variant">
				Describe el avance, trabajo realizado o pendiente en este reporte.
			</p>

			<!-- Comment -->
			<div class="input-group">
				<div class="flex items-center justify-between gap-2">
					<label for="workLogComment" class="input-label">
						Descripción<span class="text-danger">*</span>
					</label>
					<span class="text-xs text-on-surface-variant">
						{{ workLogComment.length }}/500
					</span>
				</div>
				<textarea
					v-model="workLogComment"
					name="workLogComment"
					id="workLogComment"
					maxlength="500"
					aria-required="true"
					:aria-invalid="Boolean(workLogCommentError)"
					:aria-describedby="workLogCommentError ? 'workLogCommentError' : undefined"
					:class="['textarea', 'min-h-35', { 'textarea--error': workLogCommentError }]"
					placeholder="EJ. En pausa a causa de..., se realizó lo siguiente..."
					@blur="workLogCommentError = validateWorkLogComment()"
				></textarea>
				<span
					v-if="workLogCommentError"
					id="workLogCommentError"
					role="alert"
					class="input-error mt-1"
				>
					{{ workLogCommentError }}
				</span>
			</div>

			<!-- Requires Attention Checkbox -->
			<div class="mb-2 flex items-center">
				<label
					for="workLogRequiresAttention"
					class="flex cursor-pointer items-center gap-2 select-none"
				>
					<div
						class="relative flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline shadow-[2px_2px_0_0_var(--color-shadow)] transition-all duration-100 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary active:translate-x-[0.5px] active:translate-y-[0.5px] active:shadow-none"
					>
						<input
							id="workLogRequiresAttention"
							type="checkbox"
							v-model="workLogRequiresAttention"
							class="sr-only"
						/>
						<Icon
							v-if="workLogRequiresAttention"
							icon="ion:checkmark-sharp"
							class="font-bold text-on-surface"
							:width="14"
							:height="14"
							aria-hidden="true"
						/>
					</div>
					<span class="text-sm font-semibold text-on-surface-variant"
						>Atención prioritaria para Servicios Generales.</span
					>
				</label>
			</div>

			<!-- Error Feedback -->
			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-1"
				leave-active-class="transition-all duration-150 ease-in"
				leave-to-class="opacity-0 -translate-y-1"
			>
				<div
					v-if="workLogError"
					role="alert"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
				>
					<div class="flex items-center gap-2">
						<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
						<span>{{ workLogError }}</span>
					</div>
				</div>
			</Transition>
		</div>

		<template #footer>
			<button class="btn btn--nothing uppercase" @click="closeWorkLogModal">
				Cancelar
			</button>
			<button
				class="btn uppercase"
				:disabled="workLogLoading"
				@click="handleAddWorkLog"
			>
				{{ workLogLoading ? 'Guardando...' : 'Guardar' }}
			</button>
		</template>
	</Modal>

	<Teleport to="body">
		<Transition name="fade">
			<div
				v-if="previewUrl"
				role="dialog"
				aria-modal="true"
				aria-label="Vista previa de evidencia"
				class="preview-overlay"
				@click.self="closePreview"
			>
				<button
					ref="previewCloseBtnRef"
					class="preview-close btn btn--nothing btn--square"
					type="button"
					aria-label="Cerrar vista previa"
					@click="closePreview"
				>
					<Icon icon="ion:close" width="20px" height="20px" aria-hidden="true" />
				</button>
				<img :src="previewUrl" alt="Vista previa de evidencia" class="preview-img" />
			</div>
		</Transition>
	</Teleport>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	/* images */
	.images {
		@apply flex flex-col items-center gap-8;
	}
	.images__card {
		@apply flex flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-surface-container;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}
	.images__card--nothing {
		@apply w-fit p-4;
	}
	.images__card--error {
		@apply absolute top-0 size-32 justify-center p-4 text-center;
	}
	.images__card--ok {
		@apply absolute top-0 size-32 appearance-none cursor-pointer overflow-hidden border-solid border-outline p-0 transition-transform duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70;

		&:first-child {
			@apply z-10;
		}

		&:hover:not(:disabled) {
			@apply scale-105;

			&:nth-of-type(2) {
				@apply z-15;
			}
		}
		&:active:not(:disabled) {
			@apply scale-100;
		}
	}

	/* preview modal */
	.preview-overlay {
		@apply fixed inset-0 z-300 flex items-center justify-center bg-surface-container-high/30 p-4 backdrop-blur-sm;
	}
	.preview-img {
		@apply max-h-full max-w-full rounded-xl border-2 border-outline object-contain shadow-[4px_4px_0px_0px_var(--color-shadow)];
		max-height: 90dvh;
	}
	.preview-close {
		@apply absolute top-4 right-4 text-on-surface;
	}

	.fade-enter-active,
	.fade-leave-active {
		transition: opacity 0.15s ease;
	}
	.fade-enter-from,
	.fade-leave-to {
		opacity: 0;
	}

	/* error */
	.chispas {
		@apply font-super text-7xl font-black text-on-surface-variant;
	}
	.error-description {
		@apply max-w-xs text-on-surface-variant;
	}
</style>
