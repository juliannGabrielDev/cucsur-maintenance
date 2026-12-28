<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { formatDateShort } from '~/lib/utils';
	import type { ApiManagerReportStats, ApiReportsResponse } from '~/types/api';
	import { Campus, ReportStatus, ReportType, ServiceCategory } from '~/types/domain.types';
	import {
		CAMPUS_LABELS,
		SERVICE_CATEGORY_CONFIG,
		STATUS_CONFIG,
		STATUS_LABELS,
	} from '~/utils/labels';
	import { formatStatusFilterLabel, PERIOD_LABELS } from '~/utils/manager-dashboard';

	definePageMeta({
		layout: 'manager',
	});
	useHead({ title: 'Solicitudes de Servicio' });

	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();

	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const statusFilter = ref((route.query.status as string) || 'all');
	const categoryFilter = ref((route.query.category as string) || 'all');
	const sedeFilter = ref((route.query.sede as string) || 'all');
	const periodFilter = ref((route.query.period as string) || '');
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

	watch([startDateFilter, endDateFilter], ([start, end]) => {
		if ((start || end) && periodFilter.value) {
			periodFilter.value = '';
		}
	});

	watch(
		[statusFilter, categoryFilter, sedeFilter, periodFilter, startDateFilter, endDateFilter],
		() => {
			page.value = 1;
		},
	);

	watch(
		[
			page,
			search,
			statusFilter,
			categoryFilter,
			sedeFilter,
			periodFilter,
			startDateFilter,
			endDateFilter,
		],
		() => {
			const query: Record<string, string | number | undefined> = {};
			if (page.value > 1) query.page = page.value;
			if (search.value) query.search = search.value;
			if (statusFilter.value !== 'all') query.status = statusFilter.value;
			if (categoryFilter.value !== 'all') query.category = categoryFilter.value;
			if (sedeFilter.value !== 'all') query.sede = sedeFilter.value;
			if (periodFilter.value) query.period = periodFilter.value;
			if (startDateFilter.value) query.startDate = startDateFilter.value;
			if (endDateFilter.value) query.endDate = endDateFilter.value;

			const current = route.query;
			const isSame =
				(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
				(query.search ?? '') === (current.search ?? '') &&
				(query.status ?? 'all') === (current.status ?? 'all') &&
				(query.category ?? 'all') === (current.category ?? 'all') &&
				(query.sede ?? 'all') === (current.sede ?? 'all') &&
				(query.period ?? '') === (current.period ?? '') &&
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

			const qPeriod = (newQuery.period as string) || '';
			if (periodFilter.value !== qPeriod) periodFilter.value = qPeriod;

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
		'manager-services',
		() =>
			$api('/reports/list', {
				query: {
					page: page.value,
					search: search.value || undefined,
					type: ReportType.SERVICE_REQUEST,
					status:
						statusFilter.value === 'all'
							? 'PENDING_APPROVAL,APPROVED,ASSIGNED,IN_PROGRESS,RESOLVED'
							: statusFilter.value,
					category: categoryFilter.value === 'all' ? undefined : categoryFilter.value,
					sede: sedeFilter.value === 'all' ? undefined : sedeFilter.value,
					period: periodFilter.value || undefined,
					startDate: periodFilter.value ? undefined : startDateFilter.value || undefined,
					endDate: periodFilter.value ? undefined : endDateFilter.value || undefined,
				},
			}),
		{
			watch: [
				page,
				search,
				statusFilter,
				categoryFilter,
				sedeFilter,
				periodFilter,
				startDateFilter,
				endDateFilter,
			],
		},
	);

	const reports = computed(() => reportsResponse.value?.data ?? []);
	const meta = computed(() => reportsResponse.value?.meta);

	const statusConfig = STATUS_CONFIG;
	const categoryConfig = SERVICE_CATEGORY_CONFIG;

	const hasActiveFilters = computed(() => {
		return (
			searchInput.value.trim() !== '' ||
			statusFilter.value !== 'all' ||
			categoryFilter.value !== 'all' ||
			sedeFilter.value !== 'all' ||
			periodFilter.value !== '' ||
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
		periodFilter.value = '';
		startDateFilter.value = '';
		endDateFilter.value = '';
	}

	const {
		data: stats,
		pending: statsPending,
		error: statsError,
		refresh: refreshStats,
	} = await useAsyncData<ApiManagerReportStats>(
		'manager-services-stats',
		() => $api('/reports/services/stats'),
	);

	function formatResolutionTime(ms: number | undefined) {
		if (!ms) return 'N/A';
		const sec = ms / 1000;
		const min = sec / 60;
		if (min < 60) return `${Math.round(min)}m`;
		const hrs = min / 60;
		if (hrs < 24) return `${hrs.toFixed(1)}h`;
		const days = Math.floor(hrs / 24);
		const remainingHrs = Math.round(hrs % 24);
		return remainingHrs > 0 ? `${days}d ${remainingHrs}h` : `${days}d`;
	}

	const showCharts = ref(false);

	const isExportModalOpen = ref(false);

	onUnmounted(() => {
		clearNuxtData('manager-services');
		clearNuxtData('manager-services-stats');
	});
</script>

<template>
	<div class="space-y-4">
		<header class="header-section">
			<div class="flex w-full flex-col items-center md:w-auto md:items-start">
				<div class="flex items-start">
					<h1 class="text-h1--super text-center md:text-left">Servicios</h1>
					<img
						src="/decoration/highlight-01.svg"
						alt=""
						aria-hidden="true"
						class="pointer-events-none w-8 select-none dark:invert"
					/>
				</div>
				<p class="text-label text-center font-bold text-on-surface-variant md:text-left">
					Esto es lo que los usuarios solicitan en el CUCSur.
				</p>
			</div>
			<div class="flex w-full justify-center gap-2 md:w-auto md:justify-start">
				<nuxt-link
					class="btn bg-brutalist-purple uppercase"
					to="/manager/reports/services/history"
				>
					<Icon icon="ion:list" width="24" />
					Historial
				</nuxt-link>
				<nuxt-link class="btn uppercase" to="/manager/reports/services/new">
					<Icon icon="ion:add" width="24" />
					Nueva
				</nuxt-link>
			</div>
		</header>

		<!-- stats -->
		<section class="stats">
			<h2 class="stats__title">Resumen</h2>
			<ErrorState
				v-if="statsError"
				title="No se pudieron cargar las estadísticas"
				message="No pudimos obtener los conteos actuales. Intenta nuevamente."
				@retry="refreshStats()"
			/>
			<div v-else class="stats__grid">
				<StatCard
					label="Totales"
					:value="stats?.total"
					:pending="statsPending"
					icon="ion:document-text"
					icon-class="bg-primary"
				/>
				<StatCard
					label="En Atención"
					:value="stats?.inAttention"
					:pending="statsPending"
					icon="ion:play-circle"
					icon-class="bg-brutalist-purple"
				/>
				<StatCard
					label="Resueltos"
					:value="stats?.resolved"
					:pending="statsPending"
					icon="ion:checkmark-circle"
					icon-class="bg-brutalist-green"
				/>
			</div>
		</section>

		<!-- visual charts skeleton -->
		<ReportChartsSkeleton v-if="statsPending" type="service" />

		<!-- visual charts -->
		<div v-else-if="stats && stats.total > 0" class="relative">
			<div
				class="overflow-hidden transition-all duration-500 ease-in-out"
				:class="showCharts ? 'max-h-300' : 'max-h-30'"
			>
				<section class="grid grid-cols-1 gap-6 pb-4 md:grid-cols-3">
					<!-- Chart 1: Sede -->
					<div class="chart">
						<h3 class="chart__label">Por Sede</h3>
						<div class="space-y-3">
							<div
								v-for="(count, sede) in stats.bySede"
								:key="sede"
								class="space-y-1"
							>
								<div class="flex justify-between text-xs font-bold">
									<span class="truncate pr-2">{{
										CAMPUS_LABELS[sede as Campus] || sede
									}}</span>
									<span
										>{{ count }} ({{
											((count / stats.total) * 100).toFixed(0)
										}}%)</span
									>
								</div>
								<div
									class="h-4 w-full overflow-hidden rounded-md border-2 border-outline bg-zinc-100 dark:bg-zinc-800"
								>
									<div
										class="h-full border-r-2 border-outline bg-brutalist-cyan transition-all duration-500 ease-out"
										:style="{ width: `${(count / stats.total) * 100}%` }"
									></div>
								</div>
							</div>
						</div>
					</div>

					<!-- Chart 2: Status -->
					<div class="chart">
						<h3 class="chart__label">Por Estado</h3>
						<div class="space-y-3">
							<div
								v-for="(count, status) in stats.byStatus"
								:key="status"
								class="space-y-1"
							>
								<div class="flex justify-between text-xs font-bold">
									<span>{{
										STATUS_LABELS[status as ReportStatus] || status
									}}</span>
									<span
										>{{ count }} ({{
											((count / stats.total) * 100).toFixed(0)
										}}%)</span
									>
								</div>
								<div
									class="h-4 w-full overflow-hidden rounded-md border-2 border-outline bg-zinc-100 dark:bg-zinc-800"
								>
									<div
										class="h-full border-r-2 border-outline bg-brutalist-purple transition-all duration-500 ease-out"
										:style="{ width: `${(count / stats.total) * 100}%` }"
									></div>
								</div>
							</div>
						</div>
					</div>

					<!-- Chart 3: Resolution Time -->
					<div class="chart">
						<div>
							<h3 class="chart__label">Rendimiento</h3>
							<p class="chart__subtitle">
								Tiempo promedio de resolución de solicitudes.
							</p>
						</div>
						<div class="my-auto flex flex-col items-center justify-center py-4">
							<div class="flex items-center gap-3">
								<Icon
									icon="ion:timer-outline"
									class="text-4xl text-brutalist-green"
								/>
								<span class="font-display text-4xl font-black text-on-surface">
									{{ formatResolutionTime(stats.avgResolutionTime) }}
								</span>
							</div>
							<span class="mt-2 text-xs font-bold text-on-surface-variant uppercase"
								>Tiempo Promedio</span
							>
						</div>
					</div>
				</section>
			</div>

			<!-- Fading gradient overlay when collapsed -->
			<div
				v-if="!showCharts"
				class="charts-fade-gradient pointer-events-none absolute right-0 bottom-0 left-0 flex h-32 items-end justify-center pb-2"
			>
				<button
					class="btn pointer-events-auto px-4 py-1.5 text-xs uppercase"
					@click="showCharts = true"
				>
					<Icon icon="ion:chevron-down" />
					Ver estadísticas
				</button>
			</div>

			<!-- Collapse button when expanded -->
			<div v-if="showCharts" class="mt-4 flex justify-center">
				<button
					class="btn btn--nothing px-4 py-1.5 text-xs uppercase"
					@click="showCharts = false"
				>
					<Icon icon="ion:chevron-up" />
					Contraer
				</button>
			</div>
		</div>

		<!-- filters & table -->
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
					v-model:start-date="startDateFilter"
					v-model:end-date="endDateFilter"
					:status-options="statusConfig"
					:category-options="categoryConfig"
					:sede-options="CAMPUS_LABELS"
					show-dates
					@clear="clearAllFilters"
				/>
			</div>

			<!-- Active filters query builder/summary -->
			<div
				v-if="hasActiveFilters"
				class="flex w-fit flex-wrap items-center gap-1 rounded-2xl bg-zinc-50 font-display text-sm dark:bg-zinc-900"
			>
				<span class="font-bold text-on-surface-variant">Filtros:</span>
				<span>Mostrando</span>

				<!-- Category description -->
				<template v-if="categoryFilter !== 'all'">
					<span>solicitudes de la categoría</span>
					<span
						v-if="categoryConfig[categoryFilter as ServiceCategory]"
						class="tag"
						:style="{
							backgroundColor:
								categoryConfig[categoryFilter as ServiceCategory].color,
							color: categoryConfig[categoryFilter as ServiceCategory].textColor,
						}"
					>
						<Icon
							:icon="categoryConfig[categoryFilter as ServiceCategory].icon"
							class="shrink-0 text-sm"
						/>
						{{ categoryConfig[categoryFilter as ServiceCategory].label }}
						<button @click="categoryFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Search Filter -->
				<template v-if="searchInput.trim()">
					<span v-if="categoryFilter === 'all'"
						>solicitudes que coinciden con la búsqueda</span
					>
					<span v-else>que coinciden con la búsqueda</span>
					<span class="tag">
						{{ searchInput }}
						<button @click="searchInput = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>
				<span v-else-if="categoryFilter === 'all'"
					>todas las solicitudes de servicio</span
				>

				<!-- Sede description -->
				<template v-if="sedeFilter !== 'all'">
					<span>en la sede</span>
					<span class="tag">
						{{ CAMPUS_LABELS[sedeFilter as Campus] || sedeFilter }}
						<button @click="sedeFilter = 'all'" class="ml-1 flex items-center">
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
						{{ formatStatusFilterLabel(statusFilter) }}
						<button @click="statusFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Period filter description -->
				<template v-if="periodFilter">
					<span>del periodo</span>
					<span class="tag">
						{{ PERIOD_LABELS[periodFilter as keyof typeof PERIOD_LABELS] || periodFilter }}
						<button @click="periodFilter = ''" class="ml-1 flex items-center">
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
			<button v-if="hasActiveFilters" @click="clearAllFilters" class="btn px-3 py-1 text-sm">
				<Icon icon="ion:close-circle" />
				Limpiar
			</button>

			<!-- Mobile Service Requests Cards View -->
			<div
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': pending }"
			>
				<div
					v-if="pending && reports.length === 0"
					class="box p-8 text-center text-on-surface-variant"
				>
					Cargando solicitudes...
				</div>
				<ErrorState
					v-else-if="error"
					message="Ocurrió un problema de conexión con el servidor."
					@retry="refresh"
				/>
				<EmptyState
					v-else-if="reports.length === 0 && !pending"
					:title="
						hasActiveFilters
							? 'Sin resultados para estos filtros'
							: 'Sin solicitudes de servicio por ahora'
					"
					:description="
						hasActiveFilters
							? 'Prueba modificando o eliminando los filtros seleccionados.'
							: 'Aún no hay solicitudes de servicio registradas. Crea la primera para comenzar.'
					"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : 'Crear solicitud'"
					@action="
						hasActiveFilters
							? clearAllFilters()
							: navigateTo('/manager/reports/services/new')
					"
				/>
				<ReportCard v-for="reporte in reports" :key="reporte.id" :reporte="reporte" />
			</div>

			<div class="reports__table-wrapper table-wrapper hidden sm:block">
				<table class="reports__table table">
					<thead>
						<tr>
							<th>
								<TableColumnFilter
									label="Categoría"
									v-model="categoryFilter"
									:options="categoryConfig"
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
							<th>Reportado por</th>
							<th>Desde</th>
							<th>Asignado a</th>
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
							<td colspan="10" class="py-8 text-center text-on-surface-variant">
								Cargando servicios...
							</td>
						</tr>
						<tr v-else-if="error">
							<td colspan="10">
								<ErrorState
									message="Ocurrió un problema de conexión con el servidor."
									@retry="refresh"
								/>
							</td>
						</tr>
						<tr v-else-if="reports.length === 0 && !pending">
							<td colspan="10">
								<EmptyState
									:title="
										hasActiveFilters
											? 'Sin resultados para estos filtros'
											: 'Sin solicitudes de servicio por ahora'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: 'Aún no hay solicitudes de servicio registradas. Crea la primera para comenzar.'
									"
									:action-label="
										hasActiveFilters ? 'Limpiar filtros' : 'Crear solicitud'
									"
									@action="
										hasActiveFilters
											? clearAllFilters()
											: navigateTo('/manager/reports/services/new')
									"
								/>
							</td>
						</tr>
						<tr
							v-for="reporte in reports"
							:key="reporte.id"
							class="cursor-pointer"
							@click="navigateTo(`/manager/reports/${reporte.id}`)"
						>
							<td>
								<Chip
									v-if="categoryConfig[reporte.category as ServiceCategory]"
									:icon="categoryConfig[reporte.category as ServiceCategory].icon"
									:label="
										categoryConfig[reporte.category as ServiceCategory].label
									"
									:bg-color="
										categoryConfig[reporte.category as ServiceCategory].color
									"
									:text-color="
										categoryConfig[reporte.category as ServiceCategory]
											.textColor
									"
								/>
								<span v-else>—</span>
							</td>
							<td class="font-bold">{{ reporte.subject }}</td>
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
								<NuxtLink
									v-if="reporte.createdBy?.id"
									:to="`/manager/users/${reporte.createdBy?.id}`"
									class="underline"
								>
									{{ reporte.createdBy?.name }}
								</NuxtLink>
								<span v-else>—</span>
							</td>
							<td>
								<NuxtLink
									v-if="reporte.department?.id"
									:to="`/manager/departments/${reporte.department?.id}`"
									class="underline"
								>
									{{ reporte.department?.name }}
								</NuxtLink>
								<span v-else class="text-on-surface-variant italic">Sin área</span>
							</td>
							<td>
								<NuxtLink
									v-if="reporte.assignedTo?.id"
									:to="`/manager/users/${reporte.assignedTo?.id}`"
									class="underline"
								>
									{{ reporte.assignedTo?.name }}
								</NuxtLink>
								<span v-else class="text-on-surface-variant italic"
									>Sin asignar</span
								>
							</td>
							<td>{{ formatDateShort(reporte.createdAt) }}</td>
							<td @click.stop>
								<button
									class="btn btn--square"
									title="Ver información del reporte"
									@click="navigateTo(`/manager/reports/${reporte.id}`)"
								>
									<Icon icon="ion:eye" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td colspan="9">Total</td>
							<td>{{ meta?.total ?? 0 }}</td>
						</tr>
					</tfoot>
				</table>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3">
				<button
					class="btn btn--square bg-brutalist-green uppercase"
					type="button"
					@click="isExportModalOpen = true"
				>
					<Icon icon="ant-design:file-excel-filled" width="20" />
					<span class="sr-only">Exportar Excel</span>
				</button>
				<Pagination
					v-model="page"
					:has-next-page="meta?.hasNextPage"
					:has-previous-page="meta?.hasPreviousPage"
					:last-page="meta?.lastPage"
					:pending="pending"
				/>
			</div>
		</section>

		<ReportExportModal
			v-model="isExportModalOpen"
			title="Exportar Solicitudes a Excel"
			:type="ReportType.SERVICE_REQUEST"
			:search="search"
			:status="statusFilter === 'all' ? '' : statusFilter"
			:category="categoryFilter === 'all' ? '' : categoryFilter"
			:sede="sedeFilter === 'all' ? '' : sedeFilter"
			:start-date="startDateFilter"
			:end-date="endDateFilter"
		/>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.header-section {
		@apply flex flex-wrap items-start justify-between gap-4 px-2;
	}

	/* --- Reports Block --- */
	.reports {
		@apply flex flex-col gap-4 rounded-3xl bg-surface-container p-4 shadow-sm;
	}

	/* --- Stats Block --- */
	.stats {
		@apply flex flex-col gap-4 px-2;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 md:grid-cols-3;
	}

	.charts-fade-gradient {
		background: linear-gradient(
			to top,
			var(--color-surface-container-high) 30%,
			transparent 100%
		);
	}

	/* --- Charts Block --- */
	.chart {
		@apply flex flex-col gap-4 rounded-3xl bg-surface-container p-4 shadow-sm;
	}
	.chart__label {
		@apply text-sm font-medium tracking-wider text-on-surface-variant uppercase;
	}
	.chart__subtitle {
		@apply text-xs text-on-surface-variant;
	}
</style>
