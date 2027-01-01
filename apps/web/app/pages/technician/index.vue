<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { formatDateShort } from '~/lib/utils';
	import { useAuthStore } from '~/stores/auth';
	import type { ApiReportsResponse } from '~/types/api';
	import {
		Campus,
		FaultCategory,
		ImpactLevel,
		ReportStatus,
		ReportType,
		ServiceCategory,
	} from '~/types/domain.types';
	import type { ApiTechnicianReportStats } from '~/types/reports.types';
	import {
		CAMPUS_LABELS,
		FAULT_CATEGORY_CONFIG,
		getCategoryConfig,
		IMPACT_CONFIG,
		IMPACT_LABELS,
		SERVICE_CATEGORY_CONFIG,
		STATUS_CONFIG,
	} from '~/utils/labels';
	import { isReopenedReport } from '~/utils/reopen';

	definePageMeta({ layout: 'technician' });
	useHead({ title: 'Inicio' });

	const authStore = useAuthStore();
	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();

	const activeTab = ref<ReportType>(
		route.query.type === ReportType.SERVICE_REQUEST
			? ReportType.SERVICE_REQUEST
			: ReportType.FAULT,
	);

	// ponytail: fetch technician stats directly from the api, scoped by active tab
	const {
		data: stats,
		pending: statsPending,
		error: statsError,
		refresh: refreshStats,
	} = await useAsyncData<ApiTechnicianReportStats>(
		'technician-stats',
		() =>
			$api(
				activeTab.value === ReportType.SERVICE_REQUEST
					? '/reports/services/stats'
					: '/reports/faults/stats',
			),
		{ watch: [activeTab], dedupe: 'cancel' },
	);
	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const statusFilter = ref((route.query.status as string) || 'all');
	const categoryFilter = ref((route.query.category as string) || 'all');
	const sedeFilter = ref((route.query.sede as string) || 'all');
	const impactFilter = ref((route.query.impact as string) || 'all');
	const startDateFilter = ref((route.query.startDate as string) || '');
	const endDateFilter = ref((route.query.endDate as string) || '');

	let searchTimeout: any;
	watch(searchInput, (newVal) => {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search.value = newVal;
			page.value = 1;
		}, 500);
	});

	watch(activeTab, () => {
		clearAllFilters();
		page.value = 1;
	});

	watch(
		[
			statusFilter,
			categoryFilter,
			sedeFilter,
			impactFilter,
			startDateFilter,
			endDateFilter,
		],
		() => {
			page.value = 1;
		},
	);

	watch(
		[
			activeTab,
			page,
			search,
			statusFilter,
			categoryFilter,
			sedeFilter,
			impactFilter,
			startDateFilter,
			endDateFilter,
		],
		() => {
			const query: Record<string, string | number | undefined> = {};
			if (activeTab.value !== ReportType.FAULT) query.type = activeTab.value;
			if (page.value > 1) query.page = page.value;
			if (search.value) query.search = search.value;
			if (statusFilter.value !== 'all') query.status = statusFilter.value;
			if (categoryFilter.value !== 'all') query.category = categoryFilter.value;
			if (sedeFilter.value !== 'all') query.sede = sedeFilter.value;
			if (impactFilter.value !== 'all') query.impact = impactFilter.value;
			if (startDateFilter.value) query.startDate = startDateFilter.value;
			if (endDateFilter.value) query.endDate = endDateFilter.value;

			const current = route.query;
			const isSame =
				(query.type ?? ReportType.FAULT) === (current.type ?? ReportType.FAULT) &&
				(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
				(query.search ?? '') === (current.search ?? '') &&
				(query.status ?? 'all') === (current.status ?? 'all') &&
				(query.category ?? 'all') === (current.category ?? 'all') &&
				(query.sede ?? 'all') === (current.sede ?? 'all') &&
				(query.impact ?? 'all') === (current.impact ?? 'all') &&
				(query.startDate ?? '') === (current.startDate ?? '') &&
				(query.endDate ?? '') === (current.endDate ?? '');

			if (!isSame) {
				router.replace({ query });
			}
		},
	);

	watch(
		() => route.query,
		(newQuery) => {
			const qType =
				newQuery.type === ReportType.SERVICE_REQUEST
					? ReportType.SERVICE_REQUEST
					: ReportType.FAULT;
			if (activeTab.value !== qType) activeTab.value = qType;

			const qPage = Number(newQuery.page) || 1;
			if (page.value !== qPage) page.value = qPage;

			const qSearch = (newQuery.search as string) || '';
			if (search.value !== qSearch) {
				search.value = qSearch;
				searchInput.value = qSearch;
			}

			const qStatus = (newQuery.status as string) || 'all';
			if (statusFilter.value !== qStatus) statusFilter.value = qStatus;

			const qCategory = (newQuery.category as string) || 'all';
			if (categoryFilter.value !== qCategory) categoryFilter.value = qCategory;

			const qSede = (newQuery.sede as string) || 'all';
			if (sedeFilter.value !== qSede) sedeFilter.value = qSede;

			const qImpact = (newQuery.impact as string) || 'all';
			if (impactFilter.value !== qImpact) impactFilter.value = qImpact;

			const qStart = (newQuery.startDate as string) || '';
			if (startDateFilter.value !== qStart) startDateFilter.value = qStart;

			const qEnd = (newQuery.endDate as string) || '';
			if (endDateFilter.value !== qEnd) endDateFilter.value = qEnd;
		},
	);

	const {
		data: reportsResponse,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiReportsResponse>(
		'technician-reports',
		() =>
			$api('/reports/list', {
				query: {
					page: page.value,
					search: search.value || undefined,
					type: activeTab.value,

					status:
						statusFilter.value === 'all'
							? 'ASSIGNED,IN_PROGRESS,RESOLVED,APPROVED'
							: statusFilter.value,

					category: categoryFilter.value === 'all' ? undefined : categoryFilter.value,
					sede: sedeFilter.value === 'all' ? undefined : sedeFilter.value,
					impact: impactFilter.value === 'all' ? undefined : impactFilter.value,
					startDate: startDateFilter.value || undefined,
					endDate: endDateFilter.value || undefined,
				},
			}),
		{
			watch: [
				page,
				search,
				activeTab,
				statusFilter,
				categoryFilter,
				sedeFilter,
				impactFilter,
				startDateFilter,
				endDateFilter,
			],
		},
	);

	const reports = computed(() => reportsResponse.value?.data ?? []);
	const meta = computed(() => reportsResponse.value?.meta);

	function retryAll() {
		return Promise.allSettled([refresh(), refreshStats()]);
	}

	function isSpecialtyPreview(reporte: {
		queuePreview?: boolean;
		status?: ReportStatus;
		assignedToId?: string | null;
		createdById?: string | null;
	}) {
		return (
			Boolean(reporte.queuePreview) ||
			(reporte.status === ReportStatus.APPROVED &&
				!reporte.assignedToId &&
				reporte.createdById !== authStore.user?.id)
		);
	}

	const statusConfig = STATUS_CONFIG;
	const faultCategoryConfig = FAULT_CATEGORY_CONFIG;
	const serviceCategoryConfig = SERVICE_CATEGORY_CONFIG;
	const activeCategoryFilterConfig = computed(() => getCategoryConfig(categoryFilter.value));

	const hasActiveFilters = computed(() => {
		return (
			searchInput.value.trim() !== '' ||
			statusFilter.value !== 'all' ||
			categoryFilter.value !== 'all' ||
			sedeFilter.value !== 'all' ||
			impactFilter.value !== 'all' ||
			startDateFilter.value !== '' ||
			endDateFilter.value !== ''
		);
	});

	function clearAllFilters() {
		page.value = 1;
		searchInput.value = '';
		search.value = '';
		statusFilter.value = 'all';
		categoryFilter.value = 'all';
		sedeFilter.value = 'all';
		impactFilter.value = 'all';
		startDateFilter.value = '';
		endDateFilter.value = '';
	}
</script>

<template>
	<div class="page">
		<header class="page__header">
			<NuxtLink
				to="/technician/profile"
				aria-label="Ir a mi perfil"
				class="mx-auto block w-fit rounded-full transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
			>
				<UserAvatar :avatar="authStore.user?.avatar" :photo-url="authStore.user?.avatarPhotoUrl" size="lg" />
			</NuxtLink>
			<h1 class="page__title">Hola, {{ authStore.user?.name.split(' ')[0] || 'Usuario' }}</h1>
			<p class="page__subtitle text-label-bold">
				Aquí están tus tareas asignadas y vistas previas por especialidad.
			</p>
		</header>

		<!-- stats -->
		<section class="stats">
			<h2 class="stats__title">
				{{
					activeTab === ReportType.SERVICE_REQUEST
						? 'Estadísticas de servicios'
						: 'Estadísticas de fallas'
				}}
			</h2>
			<ErrorState
				v-if="statsError"
				title="No se pudieron cargar las estadísticas"
				message="No pudimos obtener los conteos actuales. Intenta nuevamente."
				@retry="retryAll"
			/>
			<div v-else class="stats__grid">
				<StatCard
					label="Totales"
					:value="stats?.total ?? 0"
					:pending="statsPending"
					icon="ion:bar-chart"
					icon-class="bg-primary"
				/>
				<StatCard
					label="Asignados"
					:value="stats?.assigned ?? 0"
					:pending="statsPending"
					orange
					icon="ion:person-add"
					icon-class="bg-brutalist-pink"
				/>
				<StatCard
					label="En atención"
					:value="stats?.inProgress ?? 0"
					:pending="statsPending"
					icon="ion:play-circle"
					icon-class="bg-brutalist-purple"
				/>
				<StatCard
					label="Resueltos"
					:value="stats?.resolved ?? 0"
					:pending="statsPending"
					icon="ion:checkmark-done"
					icon-class="bg-brutalist-green"
				/>
			</div>
		</section>

		<!-- switcher -->
		<div class="mx-auto flex w-fit gap-2 rounded-4xl bg-surface-container p-4 shadow-md">
			<button
				type="button"
				class="pill border-outline px-4 py-1.5 font-bold uppercase"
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
				class="pill border-outline px-4 py-1.5 font-bold uppercase"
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

		<!-- reports -->
		<section class="reports">
			<div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div class="input-group mb-0 w-full max-w-sm">
					<label for="search" class="input-label">Buscar</label>
					<div class="input-box">
						<span class="input-icon">
							<Icon icon="ion:search-outline" :width="24" :height="24" />
						</span>
						<input
							id="search"
							v-model="searchInput"
							type="text"
							class="input-field"
							placeholder="Buscar..."
						/>
					</div>
				</div>
				<ReportFiltersModal
					v-model:status="statusFilter"
					v-model:category="categoryFilter"
					v-model:sede="sedeFilter"
					v-model:impact="impactFilter"
					v-model:start-date="startDateFilter"
					v-model:end-date="endDateFilter"
					:status-options="statusConfig"
					:category-options="
						activeTab === ReportType.FAULT
							? faultCategoryConfig
							: serviceCategoryConfig
					"
					:sede-options="CAMPUS_LABELS"
					:impact-options="
						activeTab === ReportType.FAULT ? IMPACT_LABELS : undefined
					"
					show-dates
					@clear="clearAllFilters"
				/>
			</div>

			<!-- Active filters query builder/summary -->
			<div
				v-if="hasActiveFilters"
				class="mb-4 flex w-fit flex-wrap items-center gap-1 rounded-2xl bg-zinc-50 font-display text-sm dark:bg-zinc-900"
			>
				<span class="font-bold text-on-surface-variant">Filtros:</span>
				<span>Mostrando</span>

				<!-- Category description -->
				<span v-if="categoryFilter === 'all'">{{
					activeTab === ReportType.FAULT
						? 'todas las fallas'
						: 'todas las solicitudes de servicio'
				}}</span>
				<template v-else-if="activeCategoryFilterConfig">
					<span>{{
						activeTab === ReportType.FAULT
							? 'fallas de la categoría'
							: 'solicitudes de la categoría'
					}}</span>
					<span
						class="tag"
						:style="{
							backgroundColor: activeCategoryFilterConfig.color,
							color: activeCategoryFilterConfig.textColor,
						}"
					>
						<Icon :icon="activeCategoryFilterConfig.icon" class="shrink-0 text-sm" />
						{{ activeCategoryFilterConfig.label }}
						<button @click="categoryFilter = 'all'" class="flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Sede description -->
				<template v-if="sedeFilter !== 'all'">
					<span>en la sede</span>
					<span class="tag">
						{{ CAMPUS_LABELS[sedeFilter as Campus] || sedeFilter }}
						<button @click="sedeFilter = 'all'" class="flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Status description -->
				<template v-if="statusFilter !== 'all'">
					<span>con estado</span>
					<span
						class="report-status-badge text-sm font-semibold"
						:class="statusConfig[statusFilter as ReportStatus]?.class"
					>
						{{ statusConfig[statusFilter as ReportStatus]?.label || statusFilter }}
						<button @click="statusFilter = 'all'" class="flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Impact description (only in faults) -->
				<template v-if="activeTab === ReportType.FAULT && impactFilter !== 'all'">
					<span>con impacto</span>
					<span
						class="tag"
						:class="{
							'bg-brutalist-green text-zinc-900': impactFilter === ImpactLevel.LOW,
							'bg-brutalist-yellow text-zinc-900':
								impactFilter === ImpactLevel.MEDIUM,
							'bg-danger text-white': impactFilter === ImpactLevel.HIGH,
						}"
					>
						{{ IMPACT_LABELS[impactFilter as ImpactLevel] || impactFilter }}
						<button @click="impactFilter = 'all'" class="flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Date filters description -->
				<template v-if="startDateFilter">
					<span>desde el</span>
					<span class="tag">
						{{ formatDateShort(startDateFilter) }}
						<button @click="startDateFilter = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<template v-if="endDateFilter">
					<span>hasta el</span>
					<span class="tag">
						{{ formatDateShort(endDateFilter) }}
						<button @click="endDateFilter = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>
			</div>

			<!-- Clear Filters Button -->
			<button
				v-if="hasActiveFilters"
				@click="clearAllFilters"
				class="btn mb-4 px-3 py-1 text-sm"
			>
				<Icon icon="ion:close-circle" />
				Limpiar
			</button>

			<!-- Mobile Fault Reports Cards View -->
			<div
				v-if="activeTab === ReportType.FAULT"
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': pending }"
			>
				<div
					v-if="pending && reports.length === 0"
					class="flex items-center justify-center gap-2 py-12 text-center text-on-surface-variant"
				>
					<Icon icon="line-md:loading-loop" class="text-2xl" />
					<span class="font-display font-medium">Cargando fallas...</span>
				</div>
				<ErrorState
					v-else-if="error"
					message="Ocurrió un problema de conexión con el servidor."
					@retry="retryAll"
				/>
				<EmptyState
					v-else-if="reports.length === 0 && !pending"
					:title="
						hasActiveFilters
							? 'Sin resultados para estos filtros'
							: 'No tienes fallas asignadas'
					"
					:description="
						hasActiveFilters
							? 'Prueba modificando o eliminando los filtros seleccionados.'
							: '¡Buen trabajo! Estás al día con tus tareas asignadas.'
					"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
					@action="clearAllFilters"
				/>
				<ReportCard v-for="reporte in reports" :key="reporte.id" :reporte="reporte" />
			</div>

			<!-- Mobile Service Requests Cards View -->
			<div
				v-else
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': pending }"
			>
				<div
					v-if="pending && reports.length === 0"
					class="flex items-center justify-center gap-2 py-12 text-center text-on-surface-variant"
				>
					<Icon icon="line-md:loading-loop" class="text-2xl" />
					<span class="font-display font-medium">Cargando solicitudes...</span>
				</div>
				<ErrorState
					v-else-if="error"
					message="Ocurrió un problema de conexión con el servidor."
					@retry="retryAll"
				/>
				<EmptyState
					v-else-if="reports.length === 0 && !pending"
					:title="
						hasActiveFilters
							? 'Sin resultados para estos filtros'
							: 'No tienes solicitudes de servicio asignadas'
					"
					:description="
						hasActiveFilters
							? 'Prueba modificando o eliminando los filtros seleccionados.'
							: '¡Buen trabajo! Estás al día con tus tareas asignadas.'
					"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
					@action="clearAllFilters"
				/>
				<ReportCard v-for="reporte in reports" :key="reporte.id" :reporte="reporte" />
			</div>

			<div class="reports__table-wrapper table-wrapper hidden sm:block">
				<!-- faults table -->
				<table v-if="activeTab === ReportType.FAULT" class="reports__table table">
					<thead>
						<tr>
							<th>
								<TableColumnFilter
									label="Categoría"
									v-model="categoryFilter"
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
									v-model="sedeFilter"
									:options="CAMPUS_LABELS"
								/>
							</th>
							<th>¿Dónde?</th>
							<th>
								<TableColumnFilter
									label="Estado"
									v-model="statusFilter"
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
									label="Impacto"
									v-model="impactFilter"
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
							<th>
								<TableColumnDateFilter
									label="Fecha"
									v-model:startDate="startDateFilter"
									v-model:endDate="endDateFilter"
								/>
							</th>
							<th>Acciones</th>
						</tr>
					</thead>
					<tbody :class="{ 'pointer-events-none opacity-50': pending }">
						<tr v-if="pending && reports.length === 0">
							<td colspan="8" class="py-12 text-center text-on-surface-variant">
								<div class="flex items-center justify-center gap-2">
									<Icon icon="line-md:loading-loop" class="text-2xl" />
									<span class="font-display font-medium">Cargando fallas...</span>
								</div>
							</td>
						</tr>
						<tr v-else-if="error">
							<td colspan="8">
								<ErrorState
									message="Ocurrió un problema de conexión con el servidor."
									@retry="retryAll"
								/>
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !pending">
							<td colspan="8">
								<EmptyState
									:title="
										hasActiveFilters
											? 'Sin resultados para estos filtros'
											: 'No tienes fallas asignadas'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: '¡Buen trabajo! Estás al día con tus tareas asignadas.'
									"
									:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
									@action="clearAllFilters"
								/>
							</td>
						</tr>
						<tr
							v-for="reporte in reports"
							:key="reporte.id"
							class="cursor-pointer"
							:class="{
								'bg-brutalist-yellow/10 hover:bg-brutalist-yellow/20':
									isSpecialtyPreview(reporte),
							}"
							@click="navigateTo(`/technician/reports/${reporte.id}`)"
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
							<td class="font-bold">
								<div class="flex flex-wrap items-center gap-2">
									<span>{{ reporte.subject }}</span>
									<Chip
										v-if="isSpecialtyPreview(reporte)"
										icon="ion:eye-outline"
										label="Vista previa · Sin asignar"
										bg-color="bg-brutalist-yellow"
										text-color="text-zinc-900"
									/>
									<Chip
										v-if="isReopenedReport(reporte)"
										icon="ion:refresh-outline"
										label="Reabierto"
										bg-color="bg-secondary"
										text-color="text-zinc-950"
									/>
								</div>
							</td>
							<td>{{ CAMPUS_LABELS[reporte.sede] || reporte.sede }}</td>
							<td>{{ reporte.location }}</td>
							<td>
								<span
									class="report-status-badge"
									:class="statusConfig[reporte.status]?.class"
								>
									{{ statusConfig[reporte.status]?.label || reporte.status }}
								</span>
							</td>
							<td>
								<Chip
									v-if="IMPACT_CONFIG[reporte.impact]"
									:label="IMPACT_LABELS[reporte.impact] || reporte.impact"
									:bg-color="IMPACT_CONFIG[reporte.impact].bgColor"
									:text-color="IMPACT_CONFIG[reporte.impact].textColor"
								/>
							</td>
							<td>{{ formatDateShort(reporte.createdAt) }}</td>
							<td @click.stop>
								<button
									class="btn btn--square"
									title="Ver información del reporte"
									@click="navigateTo(`/technician/reports/${reporte.id}`)"
								>
									<Icon icon="ion:eye" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td colspan="7">Total</td>
							<td>{{ meta?.total }}</td>
						</tr>
					</tfoot>
				</table>

				<!-- services table -->
				<table v-else class="reports__table table">
					<thead>
						<tr>
							<th>Yo necesito</th>
							<th>
								<TableColumnFilter
									label="Sede"
									v-model="sedeFilter"
									:options="CAMPUS_LABELS"
								/>
							</th>
							<th>¿Dónde?</th>
							<th>
								<TableColumnFilter
									label="Estado"
									v-model="statusFilter"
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
									label="Categoría"
									v-model="categoryFilter"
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
							<th>
								<TableColumnDateFilter
									label="Fecha"
									v-model:startDate="startDateFilter"
									v-model:endDate="endDateFilter"
								/>
							</th>
							<th>Acciones</th>
						</tr>
					</thead>
					<tbody :class="{ 'pointer-events-none opacity-50': pending }">
						<tr v-if="pending && reports.length === 0">
							<td colspan="7" class="py-12 text-center text-on-surface-variant">
								<div class="flex items-center justify-center gap-2">
									<Icon icon="line-md:loading-loop" class="text-2xl" />
									<span class="font-display font-medium"
										>Cargando servicios...</span
									>
								</div>
							</td>
						</tr>
						<tr v-else-if="error">
							<td colspan="7">
								<ErrorState
									message="Ocurrió un problema de conexión con el servidor."
									@retry="retryAll"
								/>
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !pending">
							<td colspan="7">
								<EmptyState
									:title="
										hasActiveFilters
											? 'Sin resultados para estos filtros'
											: 'No tienes solicitudes de servicio asignadas'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: '¡Buen trabajo! Estás al día con tus tareas asignadas.'
									"
									:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
									@action="clearAllFilters"
								/>
							</td>
						</tr>
						<tr
							v-for="reporte in reports"
							:key="reporte.id"
							class="cursor-pointer"
							:class="{
								'bg-brutalist-yellow/10 hover:bg-brutalist-yellow/20':
									isSpecialtyPreview(reporte),
							}"
							@click="navigateTo(`/technician/reports/${reporte.id}`)"
						>
							<td>
								<div class="flex flex-wrap items-center gap-2">
									<span class="font-bold">{{ reporte.subject }}</span>
									<Chip
										v-if="isSpecialtyPreview(reporte)"
										icon="ion:eye-outline"
										label="Vista previa · Sin asignar"
										bg-color="bg-brutalist-yellow"
										text-color="text-zinc-900"
									/>
									<Chip
										v-if="isReopenedReport(reporte)"
										icon="ion:refresh-outline"
										label="Reabierto"
										bg-color="bg-secondary"
										text-color="text-zinc-950"
									/>
								</div>
							</td>
							<td>{{ CAMPUS_LABELS[reporte.sede] || reporte.sede }}</td>
							<td>{{ reporte.location }}</td>
							<td>
								<span
									class="report-status-badge"
									:class="statusConfig[reporte.status]?.class"
								>
									{{ statusConfig[reporte.status]?.label || reporte.status }}
								</span>
							</td>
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
							<td>{{ formatDateShort(reporte.createdAt) }}</td>
							<td @click.stop>
								<button
									class="btn btn--square"
									title="Ver información del reporte"
									@click="navigateTo(`/technician/reports/${reporte.id}`)"
								>
									<Icon icon="ion:eye" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td colspan="6">Total</td>
							<td>{{ meta?.total }}</td>
						</tr>
					</tfoot>
				</table>
			</div>

			<Pagination
				v-model="page"
				:has-next-page="meta?.hasNextPage"
				:has-previous-page="meta?.hasPreviousPage"
				:last-page="meta?.lastPage"
				:pending="pending"
			/>
		</section>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	/* --- Page Block --- */
	.page {
		@apply flex flex-col gap-8;
	}
	.page__header {
		@apply flex flex-col gap-0.5;
	}
	.page__title {
		@apply text-center text-4xl leading-[1.08] sm:text-7xl sm:font-black;
	}
	.page__subtitle {
		@apply text-center text-on-surface-variant;
	}

	/* --- Stats Block --- */
	.stats {
		@apply flex flex-col gap-4 px-2;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4;
	}

	/* --- Reports Block --- */
	.reports {
		@apply flex flex-col gap-4 rounded-3xl bg-surface-container p-4 shadow-sm;
	}
	.reports__empty-state {
		@apply flex flex-col items-center gap-2 py-14 text-center;
	}
</style>
