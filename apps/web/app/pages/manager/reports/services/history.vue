<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { formatDateShort } from '~/lib/utils';
	import type { ApiReport, ApiReportsResponse } from '~/types/api';
	import { Campus, ReportStatus, ReportType, ServiceCategory } from '~/types/domain.types';
	import {
		CAMPUS_LABELS,
		SERVICE_CATEGORY_CONFIG,
		STATUS_CONFIG,
	} from '~/utils/labels';

	definePageMeta({
		layout: 'manager',
	});
	useHead({ title: 'Historial de Servicios' });

	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();

	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const statusFilter = ref((route.query.status as string) || 'all');
	const categoryFilter = ref((route.query.category as string) || 'all');
	const sedeFilter = ref((route.query.sede as string) || 'all');
	const startDateFilter = ref((route.query.startDate as string) || '');
	const endDateFilter = ref((route.query.endDate as string) || '');

	// Restricted status config for History page filter dropdown
	const statusConfig = {
		[ReportStatus.CLOSED]: STATUS_CONFIG[ReportStatus.CLOSED],
		[ReportStatus.CANCELLED]: STATUS_CONFIG[ReportStatus.CANCELLED],
		[ReportStatus.REJECTED]: STATUS_CONFIG[ReportStatus.REJECTED],
	};

	let searchTimeout: any;
	watch(searchInput, (newVal) => {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search.value = newVal;
			page.value = 1;
		}, 500);
	});

	watch([statusFilter, categoryFilter, sedeFilter, startDateFilter, endDateFilter], () => {
		page.value = 1;
	});

	watch(
		[page, search, statusFilter, categoryFilter, sedeFilter, startDateFilter, endDateFilter],
		() => {
			const query: Record<string, string | number | undefined> = {};
			if (page.value > 1) query.page = page.value;
			if (search.value) query.search = search.value;
			if (statusFilter.value !== 'all') query.status = statusFilter.value;
			if (categoryFilter.value !== 'all') query.category = categoryFilter.value;
			if (sedeFilter.value !== 'all') query.sede = sedeFilter.value;
			if (startDateFilter.value) query.startDate = startDateFilter.value;
			if (endDateFilter.value) query.endDate = endDateFilter.value;

			const current = route.query;
			const isSame =
				(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
				(query.search ?? '') === (current.search ?? '') &&
				(query.status ?? 'all') === (current.status ?? 'all') &&
				(query.category ?? 'all') === (current.category ?? 'all') &&
				(query.sede ?? 'all') === (current.sede ?? 'all') &&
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
		'manager-services-history',
		() =>
			$api('/reports/list', {
				query: {
					page: page.value,
					search: search.value || undefined,
					type: ReportType.SERVICE_REQUEST,
					// ponytail: queries all historical statuses by default, or specific selected historical status
					status:
						statusFilter.value === 'all'
							? 'CLOSED,CANCELLED,REJECTED'
							: statusFilter.value,
					category: categoryFilter.value === 'all' ? undefined : categoryFilter.value,
					sede: sedeFilter.value === 'all' ? undefined : sedeFilter.value,
					startDate: startDateFilter.value || undefined,
					endDate: endDateFilter.value || undefined,
				},
			}),
		{
			watch: [
				page,
				search,
				statusFilter,
				categoryFilter,
				sedeFilter,
				startDateFilter,
				endDateFilter,
			],
		},
	);

	const reports = computed(() => reportsResponse.value?.data ?? []);
	const meta = computed(() => reportsResponse.value?.meta);
	const categoryConfig = SERVICE_CATEGORY_CONFIG;

	const hasActiveFilters = computed(() => {
		return (
			searchInput.value.trim() !== '' ||
			statusFilter.value !== 'all' ||
			categoryFilter.value !== 'all' ||
			sedeFilter.value !== 'all' ||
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
		startDateFilter.value = '';
		endDateFilter.value = '';
	}

	const confirmingId = ref<string | null>(null);
	const deletingReport = ref<ApiReport | null>(null);
	const toastVisible = ref(false);

	const isExportModalOpen = ref(false);

	const visibleReports = computed(() =>
		reports.value.filter((reporte) => reporte.id !== deletingReport.value?.id),
	);

	function handleDeleteClick(reporte: ApiReport) {
		if (deletingReport.value) return;
		if (confirmingId.value === reporte.id) {
			confirmingId.value = null;
			deletingReport.value = reporte;
			toastVisible.value = true;
		} else {
			confirmingId.value = reporte.id;
		}
	}

	function undoDelete() {
		deletingReport.value = null;
		confirmingId.value = null;
	}

	async function executeDelete() {
		const reporte = deletingReport.value;
		if (!reporte) return;
		try {
			await $api(`/reports/${reporte.id}/remove`, { method: 'DELETE' });
		} catch (e) {
			console.error(e);
		} finally {
			deletingReport.value = null;
			confirmingId.value = null;
			await refresh();
		}
	}
</script>

<template>
	<div class="space-y-4">
		<header>
			<!-- Navigation -->
			<div class="flex items-center gap-2 px-1">
				<NuxtLink
					to="/manager/reports/services"
					class="text-sm font-medium text-on-surface-variant underline hover:text-on-surface"
				>
					Solicitudes de Servicio
				</NuxtLink>
				<span class="text-sm text-on-surface-variant">/</span>
				<span class="text-sm font-medium text-on-surface-variant">Historial</span>
			</div>
			<h1>Historial de Solicitudes de Servicio</h1>
			<p class="text-label font-bold text-on-surface-variant">
				Historial completo de fallas cerradas, rechazadas o canceladas.
			</p>
		</header>

		<!-- filters & table -->
		<section class="reports">
			<div class="input-group mb-6 w-full max-w-sm">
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
						:class="STATUS_CONFIG[statusFilter as ReportStatus]?.class"
					>
						{{ STATUS_CONFIG[statusFilter as ReportStatus]?.label || statusFilter }}
						<button @click="statusFilter = 'all'" class="ml-1 flex items-center">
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
							: 'Sin registros archivados'
					"
					:description="
						hasActiveFilters
							? 'Prueba modificando o eliminando los filtros seleccionados.'
							: 'Las solicitudes resueltas, canceladas o rechazadas aparecerán en esta sección.'
					"
					:icon="'ion:archive-outline'"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
					@action="clearAllFilters"
				/>
				<ReportCard
					v-for="reporte in visibleReports"
					:key="reporte.id"
					:reporte="reporte"
				/>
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
										<span
											class="tag text-[10px]"
											:style="{
												backgroundColor: option.color,
												color: option.textColor,
												borderColor: '#000000',
											}"
										>
											<Icon :icon="option.icon" class="shrink-0 text-xs" />
											{{ option.label }}
										</span>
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
								Cargando historial...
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
											: 'Sin registros archivados'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: 'Las solicitudes resueltas, canceladas o rechazadas aparecerán en esta sección.'
									"
									:icon="'ion:archive-outline'"
									:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
									@action="clearAllFilters"
								/>
							</td>
						</tr>
						<tr
							v-for="reporte in visibleReports"
							:key="reporte.id"
							class="cursor-pointer"
							@click="navigateTo(`/manager/reports/${reporte.id}`)"
						>
							<td>
								<span
									v-if="categoryConfig[reporte.category as ServiceCategory]"
									class="tag"
									:style="{
										backgroundColor:
											categoryConfig[reporte.category as ServiceCategory]
												.color,
										color: categoryConfig[reporte.category as ServiceCategory]
											.textColor,
									}"
								>
									<Icon
										:icon="
											categoryConfig[reporte.category as ServiceCategory].icon
										"
										class="shrink-0 text-sm"
									/>
									{{ categoryConfig[reporte.category as ServiceCategory].label }}
								</span>
								<span v-else>—</span>
							</td>
							<td class="font-bold">{{ reporte.subject }}</td>
							<td>{{ CAMPUS_LABELS[reporte.sede] || reporte.sede }}</td>
							<td>{{ reporte.location }}</td>
							<td>
								<span
									class="report-status-badge"
									:class="STATUS_CONFIG[reporte.status]?.class"
								>
									{{ STATUS_CONFIG[reporte.status]?.label || reporte.status }}
								</span>
							</td>
							<td>
								<NuxtLink
									v-if="reporte.createdBy?.id"
									:to="`/manager/users/${reporte.createdBy?.id}`"
									class="underline"
									@click.stop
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
									@click.stop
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
									@click.stop
								>
									{{ reporte.assignedTo?.name }}
								</NuxtLink>
								<span v-else class="text-on-surface-variant italic"
									>Sin asignar</span
								>
							</td>
							<td>{{ formatDateShort(reporte.createdAt) }}</td>
							<td @click.stop class="space-y-2 space-x-2">
								<button
									class="btn btn--square"
									title="Ver información del reporte"
									@click="navigateTo(`/manager/reports/${reporte.id}`)"
								>
									<Icon icon="ion:eye" />
								</button>
								<button
									class="btn btn--square"
									:class="
										confirmingId === reporte.id
											? 'bg-brutalist-green text-zinc-900'
											: 'btn--danger'
									"
									:title="
										confirmingId === reporte.id
											? 'Confirmar eliminación'
											: 'Eliminar Reporte'
									"
									@click="handleDeleteClick(reporte)"
								>
									<Icon
										:icon="
											confirmingId === reporte.id
												? 'ion:checkmark'
												: 'ion:close-circle'
										"
									/>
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
	</div>

	<!-- Undo Toast -->
	<Toast
		v-model="toastVisible"
		message="Solicitud eliminada"
		action-label="Deshacer"
		@action="undoDelete"
		@close="executeDelete"
	/>

	<ReportExportModal
		v-model="isExportModalOpen"
		title="Exportar Historial de Solicitudes"
		:type="ReportType.SERVICE_REQUEST"
		:search="search"
		:status="statusFilter === 'all' ? 'CLOSED,CANCELLED,REJECTED' : statusFilter"
		:category="categoryFilter === 'all' ? '' : categoryFilter"
		:sede="sedeFilter === 'all' ? '' : sedeFilter"
		:start-date="startDateFilter"
		:end-date="endDateFilter"
	/>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	/* --- Reports Block --- */
	.reports {
		@apply flex flex-col gap-4 rounded-3xl bg-surface-container p-4 shadow-sm;
	}
</style>
