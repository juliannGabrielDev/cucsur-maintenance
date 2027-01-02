<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { formatDateShort } from '~/lib/utils';
	import { useAuthStore } from '~/stores/auth';
	import type { ApiManagerReportStats, ApiReportsResponse } from '~/types/api';
	import { Campus, ReportStatus, ReportType } from '~/types/domain.types';
	import { CAMPUS_LABELS, getCategoryConfig, STATUS_CONFIG } from '~/utils/labels';
	import {
		buildManagerQueueLink,
		combineManagerStats,
		formatResolutionTime,
		type ManagerPeriod,
		type ManagerScope,
		PERIOD_OPTIONS,
		selectAttentionReports,
	} from '~/utils/manager-dashboard';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Inicio' });

	const authStore = useAuthStore();
	const { $api } = useNuxtApp();

	const scopeFilter = ref<ManagerScope>('ALL');
	const sedeFilter = ref<string>('');
	const periodFilter = ref<ManagerPeriod>('');

	const scopeOptions: Array<{ value: ManagerScope; label: string }> = [
		{ value: 'ALL', label: 'Todos' },
		{ value: ReportType.FAULT, label: 'Fallas' },
		{ value: ReportType.SERVICE_REQUEST, label: 'Servicios' },
	];

	const nowMs = useState<number>('manager-dashboard-now', () => Date.now());

	const activeQueryParams = computed(() => ({
		sede: sedeFilter.value || undefined,
		period: periodFilter.value || undefined,
	}));

	const hasActiveFilters = computed(
		() => Boolean(sedeFilter.value) || Boolean(periodFilter.value),
	);

	function clearFilters() {
		sedeFilter.value = '';
		periodFilter.value = '';
	}

	const {
		data: statsSummary,
		pending: statsPending,
		error: statsError,
		refresh: refreshStats,
	} = await useAsyncData(
		'manager-dashboard-stats',
		async () => {
			const query = activeQueryParams.value;
			if (scopeFilter.value === ReportType.FAULT) {
				const faults = await $api<ApiManagerReportStats>('/reports/faults/stats', {
					query,
				});
				return combineManagerStats(faults, null);
			}
			if (scopeFilter.value === ReportType.SERVICE_REQUEST) {
				const services = await $api<ApiManagerReportStats>('/reports/services/stats', {
					query,
				});
				return combineManagerStats(null, services);
			}
			const [faults, services] = await Promise.all([
				$api<ApiManagerReportStats>('/reports/faults/stats', { query }),
				$api<ApiManagerReportStats>('/reports/services/stats', { query }),
			]);
			return combineManagerStats(faults, services);
		},
		{ watch: [scopeFilter, sedeFilter, periodFilter] },
	);

	const {
		data: attentionResponse,
		pending: attentionPending,
		error: attentionError,
		refresh: refreshAttention,
	} = await useAsyncData<ApiReportsResponse>(
		'manager-dashboard-attention',
		() =>
			$api('/reports/list', {
				query: {
					page: 1,
					limit: 20,
					type: scopeFilter.value === 'ALL' ? undefined : scopeFilter.value,
					status: `${ReportStatus.APPROVED},${ReportStatus.RESOLVED}`,
					sede: sedeFilter.value || undefined,
					period: periodFilter.value || undefined,
				},
			}),
		{ watch: [scopeFilter, sedeFilter, periodFilter] },
	);

	const attentionReports = computed(() =>
		selectAttentionReports(attentionResponse.value?.data ?? [], nowMs.value, 5),
	);

	const formattedAvgResolution = computed(() =>
		formatResolutionTime(statsSummary.value?.avgResolutionTime),
	);

	const kpiLinks = computed(() => {
		const summary = statsSummary.value;
		const common = {
			scope: scopeFilter.value,
			sede: sedeFilter.value || undefined,
			period: periodFilter.value || undefined,
		};

		return {
			porAsignar: buildManagerQueueLink({
				...common,
				status: ReportStatus.APPROVED,
				preferServices:
					(summary?.faultsCountByKpi.porAsignar ?? 0) === 0 &&
					(summary?.servicesCountByKpi.porAsignar ?? 0) > 0,
			}),
			enAtencion: buildManagerQueueLink({
				...common,
				status: `${ReportStatus.ASSIGNED},${ReportStatus.IN_PROGRESS}`,
				preferServices:
					(summary?.faultsCountByKpi.enAtencion ?? 0) === 0 &&
					(summary?.servicesCountByKpi.enAtencion ?? 0) > 0,
			}),
			porVerificar: buildManagerQueueLink({
				...common,
				status: ReportStatus.RESOLVED,
				preferServices:
					(summary?.faultsCountByKpi.porVerificar ?? 0) === 0 &&
					(summary?.servicesCountByKpi.porVerificar ?? 0) > 0,
			}),
			pendientesDeJefe: buildManagerQueueLink({
				...common,
				status: ReportStatus.PENDING_APPROVAL,
				preferServices: false,
			}),
		};
	});

	const firstName = computed(() => authStore.user?.name?.split(' ')[0] || 'Usuario');

	function isOverdue(slaDeadline?: string | null) {
		if (!slaDeadline) return false;
		return new Date(slaDeadline).getTime() < nowMs.value;
	}

	function retryAll() {
		nowMs.value = Date.now();
		return Promise.allSettled([refreshStats(), refreshAttention()]);
	}

	onUnmounted(() => {
		clearNuxtData('manager-dashboard-stats');
		clearNuxtData('manager-dashboard-attention');
	});
</script>

<template>
	<div class="page">
		<!-- Greeting & quick actions -->
		<header class="page__header">
			<NuxtLink
				to="/manager/profile"
				aria-label="Ir a mi perfil"
				class="mx-auto block w-fit rounded-full transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
			>
				<UserAvatar :avatar="authStore.user?.avatar" :photo-url="authStore.user?.avatarPhotoUrl" size="lg" />
			</NuxtLink>
			<h1 class="page__title">Hola, {{ firstName }}</h1>
			<p class="page__subtitle text-label-bold">
				Aquí está el resumen operativo del CUCSur.
			</p>
		</header>

		<!-- Scope switcher (Soft Neo-Brutalist) -->
		<section aria-label="Tipo de reporte" class="filters-bar">
			<div role="group" aria-label="Tipo de reporte" class="scope-switcher">
				<button
					v-for="option in scopeOptions"
					:key="option.value"
					type="button"
					class="pill border-outline px-4 py-1.5 font-bold uppercase"
					:class="
						scopeFilter === option.value
							? 'bg-primary text-white'
							: 'text-on-surface-variant hover:text-on-surface'
					"
					:aria-pressed="scopeFilter === option.value"
					@click="scopeFilter = option.value"
				>
					{{ option.label }}
				</button>
			</div>
		</section>

		<!-- Primary & secondary KPIs -->
		<section class="stats" aria-labelledby="manager-stats-heading">
			<div class="section-heading">
				<h2 id="manager-stats-heading">Estadísticas</h2>
				<span class="text-caption text-on-surface-variant">
					Haz clic en una tarjeta para abrir la cola filtrada
				</span>
			</div>

			<div v-if="statsError" class="soft-panel">
				<ErrorState
					title="No se pudieron cargar las estadísticas"
					message="No pudimos obtener los conteos actuales del panel. Intenta nuevamente."
					@retry="retryAll"
				/>
			</div>

			<template v-else>
				<div class="stats__grid" data-testid="manager-primary-kpis">
					<StatCard
						label="Por asignar"
						:value="statsSummary?.porAsignar ?? 0"
						:pending="statsPending"
						:to="kpiLinks.porAsignar"
						icon="ion:person-add"
						icon-class="bg-primary"
						data-testid="kpi-por-asignar"
					/>
					<StatCard
						label="En atención"
						:value="statsSummary?.enAtencion ?? 0"
						:pending="statsPending"
						:to="kpiLinks.enAtencion"
						icon="ion:play-circle"
						icon-class="bg-brutalist-purple"
						data-testid="kpi-en-atencion"
					/>
					<StatCard
						label="Por verificar"
						:value="statsSummary?.porVerificar ?? 0"
						:pending="statsPending"
						:to="kpiLinks.porVerificar"
						icon="ion:checkmark-done"
						icon-class="bg-brutalist-green"
						data-testid="kpi-por-verificar"
					/>
					<StatCard
						label="Pendientes de jefe"
						:value="statsSummary?.pendientesDeJefe ?? 0"
						:pending="statsPending"
						:to="kpiLinks.pendientesDeJefe"
						icon="ion:hourglass"
						icon-class="bg-brutalist-orange"
						data-testid="kpi-pendientes-jefe"
					/>
				</div>

				<div class="stats__secondary-grid" data-testid="manager-secondary-kpis">
					<StatCard
						label="Escalados por SLA"
						:value="statsSummary?.escalados ?? 0"
						:pending="statsPending"
						icon="ion:warning"
						icon-class="bg-danger"
						caption="Reportes activos con plazo de 24h vencido"
						data-testid="kpi-escalados"
					/>
					<StatCard
						label="Tiempo promedio de resolución"
						:value="formattedAvgResolution"
						:pending="statsPending"
						icon="ion:timer"
						icon-class="bg-brutalist-yellow text-zinc-950!"
						:caption="
							periodFilter ? 'En el periodo seleccionado' : 'Últimos 30 días'
						"
						data-testid="kpi-tiempo-resolucion"
					/>
				</div>
			</template>
		</section>

		<!-- Attention queue (top 5) -->
		<section class="soft-panel attention" aria-labelledby="manager-attention-heading">
			<div class="attention__header">
				<div>
					<h2 id="manager-attention-heading">Requiere tu atención</h2>
					<p class="text-caption mt-0.5 text-on-surface-variant">
						Reportes aprobados sin técnico o resueltos listos para verificación.
					</p>
				</div>
				<NuxtLink
					:to="
						scopeFilter === ReportType.SERVICE_REQUEST
							? '/manager/reports/services'
							: '/manager/reports/faults'
					"
					class="text-label text-on-surface underline hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
				>
					Ver cola completa
				</NuxtLink>
			</div>

			<div
				v-if="attentionPending && attentionReports.length === 0"
				class="attention__skeletons"
				aria-busy="true"
			>
				<div v-for="i in 3" :key="i" class="attention__skeleton-row">
					<div class="space-y-2">
						<Skeleton rounded="rounded-lg" class="h-5 w-52" />
						<Skeleton rounded="rounded-lg" class="h-4 w-72" />
					</div>
					<Skeleton rounded="rounded-lg" class="h-6 w-24" />
				</div>
			</div>

			<ErrorState
				v-else-if="attentionError"
				title="No se pudo cargar la lista de atención"
				message="No pudimos obtener los reportes pendientes de tu acción. Intenta nuevamente."
				@retry="retryAll"
			/>

			<EmptyState
				v-else-if="attentionReports.length === 0"
				:title="
					hasActiveFilters
						? 'Sin pendientes para estos filtros'
						: 'Todo al día por ahora'
				"
				:description="
					hasActiveFilters
						? 'No hay reportes aprobados sin asignar ni resueltos por verificar con los filtros actuales.'
						: 'No tienes reportes pendientes de asignar o verificar en este momento.'
				"
				:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
				@action="clearFilters"
			/>

			<ul v-else class="attention__list" data-testid="manager-attention-list">
				<li v-for="report in attentionReports" :key="report.id">
					<NuxtLink :to="`/manager/reports/${report.id}`" class="attention__item group">
						<div class="attention__item-main">
							<div class="attention__item-top">
								<Chip
									v-if="getCategoryConfig(report.category)"
									:icon="getCategoryConfig(report.category)!.icon"
									:label="getCategoryConfig(report.category)!.label"
									:bg-color="getCategoryConfig(report.category)!.color"
									:text-color="getCategoryConfig(report.category)!.textColor"
								/>
								<span
									v-if="isOverdue(report.slaDeadline)"
									class="tag bg-danger text-white"
								>
									<Icon icon="ion:warning" class="size-3.5" aria-hidden="true" />
									SLA vencido
								</span>
							</div>

							<p class="attention__item-subject">{{ report.subject }}</p>

							<p class="attention__item-meta">
								<span>{{
									report.type === ReportType.FAULT ? 'Falla' : 'Servicio'
								}}</span>
								<span aria-hidden="true">·</span>
								<span>{{ CAMPUS_LABELS[report.sede as Campus] || report.sede }}</span>
								<span aria-hidden="true">·</span>
								<span>{{ report.location }}</span>
								<span aria-hidden="true">·</span>
								<span>{{ formatDateShort(report.createdAt) }}</span>
							</p>
						</div>

						<div class="attention__item-side">
							<span
								class="report-status-badge text-xs font-semibold"
								:class="STATUS_CONFIG[report.status as ReportStatus]?.class"
							>
								{{
									report.status === ReportStatus.APPROVED
										? 'Por asignar'
										: 'Por verificar'
								}}
							</span>
							<Icon
								icon="ion:chevron-forward"
								class="size-5 text-on-surface-variant transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-on-surface"
								aria-hidden="true"
							/>
						</div>
					</NuxtLink>
				</li>
			</ul>
		</section>

		<!-- Floating filter dock (Soft Neo-Brutalist) -->
		<div role="region" aria-label="Filtros del panel" class="controls shadow-medium">
			<label for="manager-sede-filter" class="sr-only">Sede</label>
			<select
				id="manager-sede-filter"
				v-model="sedeFilter"
				class="select controls__select"
			>
				<option value="">Todas las sedes</option>
				<option v-for="(label, key) in CAMPUS_LABELS" :key="key" :value="key">
					{{ label }}
				</option>
			</select>

			<label for="manager-period-filter" class="sr-only">Periodo</label>
			<select
				id="manager-period-filter"
				v-model="periodFilter"
				class="select controls__select"
			>
				<option
					v-for="option in PERIOD_OPTIONS"
					:key="option.value || 'all'"
					:value="option.value"
				>
					{{ option.label }}
				</option>
			</select>

			<button
				v-if="hasActiveFilters"
				type="button"
				class="btn px-3 py-1.5 text-sm"
				@click="clearFilters"
			>
				<Icon icon="ion:close-circle" aria-hidden="true" />
				Limpiar
			</button>
		</div>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.page {
		@apply space-y-6;
	}

	.page__header {
		@apply flex flex-col items-center gap-0.5 text-center;
	}
	.page__title {
		@apply mt-1.5 text-center text-4xl leading-[1.08] sm:text-6xl sm:font-black;
	}
	.page__subtitle {
		@apply text-on-surface-variant;
	}

	.filters-bar {
		@apply flex flex-col items-center gap-4 px-2;
	}

	.scope-switcher {
		@apply mx-auto flex w-fit flex-wrap justify-center gap-2 rounded-4xl bg-surface-container p-3 shadow-md;
	}

	.controls {
		@apply fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-3xl bg-surface-container p-3;
	}
	.controls__select {
		@apply py-1.5 text-sm;
	}

	.section-heading {
		@apply flex flex-wrap items-baseline justify-between gap-2;
	}

	.stats {
		@apply flex flex-col gap-4 px-2;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4;
	}
	.stats__secondary-grid {
		@apply grid grid-cols-2 gap-4;
	}

	.soft-panel {
		@apply rounded-3xl bg-surface-container p-4 shadow-sm sm:p-6;
	}

	.attention {
		@apply mx-2 flex flex-col gap-4;
	}
	.attention__header {
		@apply flex flex-wrap items-start justify-between gap-3;
	}

	.attention__skeletons {
		@apply divide-y divide-on-surface/10;
	}
	.attention__skeleton-row {
		@apply flex items-center justify-between gap-4 py-4;
	}

	.attention__list {
		@apply divide-y divide-on-surface/10;
	}
	.attention__item {
		@apply -mx-2 flex flex-col justify-between gap-3 rounded-2xl px-3 py-4 transition-colors hover:bg-sch-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-row sm:items-center;
	}
	.attention__item-main {
		@apply flex min-w-0 flex-col gap-1.5;
	}
	.attention__item-top {
		@apply flex flex-wrap items-center gap-2;
	}
	.attention__item-subject {
		@apply truncate text-base font-bold text-on-surface;
	}
	.attention__item-meta {
		@apply flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant;
	}
	.attention__item-side {
		@apply flex shrink-0 items-center justify-between gap-3 sm:justify-end;
	}
</style>
