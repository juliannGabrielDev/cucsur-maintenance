<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { formatDateShort } from '~/lib/utils';
	import type {
		ApiAccessCode,
		ApiAccessCodeResponse,
		ApiAccessCodeStats,
	} from '~/types/access-codes.types';
	import { Role } from '~/types/domain.types';
	import { ROLE_CONFIG } from '~/utils/labels';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Claves de Registro - Gestión' });

	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();

	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const role = ref((route.query.role as string) || 'all');

	// Date filters
	const startDate = ref((route.query.startDate as string) || '');
	const endDate = ref((route.query.endDate as string) || '');
	const expiryStartDate = ref((route.query.expiryStartDate as string) || '');
	const expiryEndDate = ref((route.query.expiryEndDate as string) || '');

	const roleOptions = {
		[Role.DEPARTMENT_HEAD]: 'Jefe',
		[Role.TECHNICIAN]: 'Técnico',
	};

	const hasActiveFilters = computed(() => {
		return (
			role.value !== 'all' ||
			search.value !== '' ||
			startDate.value !== '' ||
			endDate.value !== '' ||
			expiryStartDate.value !== '' ||
			expiryEndDate.value !== ''
		);
	});

	function clearAllFilters() {
		page.value = 1;
		role.value = 'all';
		search.value = '';
		searchInput.value = '';
		startDate.value = '';
		endDate.value = '';
		expiryStartDate.value = '';
		expiryEndDate.value = '';
	}

	let searchTimeout: any;
	watch(searchInput, (newVal) => {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search.value = newVal;
			page.value = 1;
		}, 500);
	});

	watch([role, startDate, endDate, expiryStartDate, expiryEndDate], () => {
		page.value = 1;
	});

	watch([page, search, role, startDate, endDate, expiryStartDate, expiryEndDate], () => {
		const query: Record<string, string | number | undefined> = {};
		if (page.value > 1) query.page = page.value;
		if (search.value) query.search = search.value;
		if (role.value !== 'all') query.role = role.value;
		if (startDate.value) query.startDate = startDate.value;
		if (endDate.value) query.endDate = endDate.value;
		if (expiryStartDate.value) query.expiryStartDate = expiryStartDate.value;
		if (expiryEndDate.value) query.expiryEndDate = expiryEndDate.value;

		const current = route.query;
		const isSame =
			(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
			(query.search ?? '') === (current.search ?? '') &&
			(query.role ?? 'all') === (current.role ?? 'all') &&
			(query.startDate ?? '') === (current.startDate ?? '') &&
			(query.endDate ?? '') === (current.endDate ?? '') &&
			(query.expiryStartDate ?? '') === (current.expiryStartDate ?? '') &&
			(query.expiryEndDate ?? '') === (current.expiryEndDate ?? '');

		if (!isSame) {
			router.replace({ query });
		}
	});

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

			const qRole = (newQuery.role as string) || 'all';
			if (role.value !== qRole) role.value = qRole;

			const qStart = (newQuery.startDate as string) || '';
			if (startDate.value !== qStart) startDate.value = qStart;

			const qEnd = (newQuery.endDate as string) || '';
			if (endDate.value !== qEnd) endDate.value = qEnd;

			const qExpStart = (newQuery.expiryStartDate as string) || '';
			if (expiryStartDate.value !== qExpStart) expiryStartDate.value = qExpStart;

			const qExpEnd = (newQuery.expiryEndDate as string) || '';
			if (expiryEndDate.value !== qExpEnd) expiryEndDate.value = qExpEnd;
		},
	);

	const {
		data: codesResponse,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiAccessCodeResponse>(
		'manager-access-codes',
		() =>
			$api('/access-codes/list', {
				query: {
					page: page.value,
					limit: 10,
					search: search.value || undefined,
					role: role.value === 'all' ? undefined : role.value,
					startDate: startDate.value || undefined,
					endDate: endDate.value || undefined,
					expiryStartDate: expiryStartDate.value || undefined,
					expiryEndDate: expiryEndDate.value || undefined,
				},
			}),
		{ watch: [page, search, role, startDate, endDate, expiryStartDate, expiryEndDate] },
	);

	const codes = computed(() => codesResponse.value?.data ?? []);
	const meta = computed(() => codesResponse.value?.meta);

	// Copy to clipboard helper
	const copiedId = ref<string | null>(null);
	const actionErrorMsg = ref('');
	async function copyCode(code: ApiAccessCode) {
		actionErrorMsg.value = '';
		try {
			await navigator.clipboard.writeText(code.code);
			copiedId.value = code.id;
			setTimeout(() => {
				if (copiedId.value === code.id) {
					copiedId.value = null;
				}
			}, 2000);
		} catch {
			actionErrorMsg.value =
				'No se pudo copiar la clave al portapapeles. Inténtalo de nuevo o cópiala manualmente.';
		}
	}

	const confirmingId = ref<string | null>(null);
	const deletingCode = ref<ApiAccessCode | null>(null);
	const toastVisible = ref(false);

	const visibleCodes = computed(() =>
		codes.value.filter((code) => code.id !== deletingCode.value?.id),
	);

	function handleDeleteClick(code: ApiAccessCode) {
		if (deletingCode.value) return;
		actionErrorMsg.value = '';
		if (confirmingId.value === code.id) {
			confirmingId.value = null;
			deletingCode.value = code;
			toastVisible.value = true;
		} else {
			confirmingId.value = code.id;
		}
	}

	function undoDelete() {
		deletingCode.value = null;
		confirmingId.value = null;
	}

	async function executeDelete() {
		const code = deletingCode.value;
		if (!code) return;
		actionErrorMsg.value = '';
		try {
			await $api(`/access-codes/delete/${code.id}`, { method: 'DELETE' });
			deletingCode.value = null;
			confirmingId.value = null;
			await Promise.allSettled([refresh(), refreshStats()]);
		} catch (err: any) {
			deletingCode.value = null;
			confirmingId.value = null;
			actionErrorMsg.value =
				err?.data?.message ||
				err?.message ||
				'No se pudo eliminar la clave de registro. Inténtalo de nuevo.';
		}
	}

	const {
		data: stats,
		pending: statsPending,
		refresh: refreshStats,
	} = await useAsyncData<ApiAccessCodeStats>('manager-access-codes-stats', () =>
		$api('/access-codes/stats'),
	);

	onUnmounted(() => {
		clearNuxtData('manager-access-codes');
		clearNuxtData('manager-access-codes-stats');
	});
</script>

<template>
	<div class="space-y-4">
		<header class="flex flex-wrap items-start justify-between gap-4 px-2">
			<div class="w-full md:w-auto">
				<h1 class="text-h1--super text-center leading-none md:text-left">Claves</h1>
				<p
					class="text-label mt-2 text-center font-bold text-on-surface-variant md:text-left"
				>
					Gestiona las claves de registro de nuevos
					<span class="italic">Jefes de Área</span> y
					<span class="italic">Personal de Mantenimiento</span>.
				</p>
			</div>
			<nuxt-link class="btn mx-auto uppercase md:mx-0" to="/manager/access-codes/new">
				<Icon icon="ion:add" width="24" />
				Nuevo
			</nuxt-link>
		</header>

		<section class="stats">
			<h2 class="stats__title">Resumen</h2>
			<div class="stats__grid">
				<StatCard
					label="Totales"
					:value="stats?.total"
					:pending="statsPending"
					icon="ion:key"
					icon-class="bg-primary"
				/>
				<StatCard
					label="Para Jefes de Área"
					:value="stats?.forDepartmentHeads"
					:pending="statsPending"
					icon="ion:briefcase"
					icon-class="bg-brutalist-purple"
				/>
				<StatCard
					label="Para Técnicos"
					:value="stats?.forTechnicians"
					:pending="statsPending"
					icon="ion:build"
					icon-class="bg-brutalist-orange"
				/>
				<StatCard
					label="Expirados"
					:value="stats?.expired"
					:pending="statsPending"
					icon="ion:alert-circle"
					icon-class="bg-danger"
				/>
			</div>
		</section>

		<div
			v-if="actionErrorMsg"
			role="alert"
			class="flex items-center justify-between gap-3 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
		>
			<span>{{ actionErrorMsg }}</span>
			<button
				type="button"
				aria-label="Cerrar error"
				class="btn btn--nothing btn--square h-7 w-7 p-1"
				@click="actionErrorMsg = ''"
			>
				<Icon icon="ion:close" class="h-4 w-4" aria-hidden="true" />
			</button>
		</div>

		<section class="rounded-3xl bg-surface-container p-4 shadow-sm">
			<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
							placeholder="Buscar por clave o área..."
						/>
					</div>
				</div>
			</div>

			<!-- Active filters query builder/summary -->
			<div
				v-if="hasActiveFilters"
				class="mb-4 flex w-fit flex-wrap items-center gap-1 rounded-2xl bg-zinc-50 font-display text-sm dark:bg-zinc-900"
			>
				<span class="font-bold text-on-surface-variant">Filtros:</span>
				<span>Mostrando</span>

				<!-- Search query -->
				<template v-if="search">
					<span>claves que contienen</span>
					<span class="tag">
						"{{ search }}"
						<button
							@click="
								searchInput = '';
								search = '';
							"
							class="ml-1 flex items-center"
						>
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Role Filter -->
				<template v-if="role !== 'all'">
					<span>con rol</span>
					<span
						v-if="ROLE_CONFIG[role as Role]"
						class="tag"
						:style="{
							backgroundColor: ROLE_CONFIG[role as Role].color,
							color: ROLE_CONFIG[role as Role].textColor,
						}"
					>
						<Icon :icon="ROLE_CONFIG[role as Role].icon" class="shrink-0 text-sm" />
						{{ ROLE_CONFIG[role as Role].label }}
						<button @click="role = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Created Date Filter -->
				<template v-if="startDate">
					<span>creado desde</span>
					<span class="tag">
						{{ formatDateShort(startDate) }}
						<button @click="startDate = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<template v-if="endDate">
					<span>creado hasta</span>
					<span class="tag">
						{{ formatDateShort(endDate) }}
						<button @click="endDate = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Expiry Date Filter -->
				<template v-if="expiryStartDate">
					<span>expira desde</span>
					<span class="tag">
						{{ formatDateShort(expiryStartDate) }}
						<button @click="expiryStartDate = ''" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<template v-if="expiryEndDate">
					<span>expira hasta</span>
					<span class="tag">
						{{ formatDateShort(expiryEndDate) }}
						<button @click="expiryEndDate = ''" class="ml-1 flex items-center">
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

			<!-- Mobile Access Code Cards View -->
			<div
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': pending }"
			>
				<div
					v-if="pending && codes.length === 0"
					class="box p-8 text-center text-on-surface-variant"
				>
					Cargando claves de acceso...
				</div>
				<ErrorState
					v-else-if="error"
					message="Ocurrió un problema de conexión con el servidor."
					@retry="refresh"
				/>
				<EmptyState
					v-else-if="codes.length === 0 && !pending"
					:title="
						hasActiveFilters
							? 'Sin resultados para estos filtros'
							: 'No hay claves de registro'
					"
					:description="
						hasActiveFilters
							? 'Prueba modificando o eliminando los filtros seleccionados.'
							: 'Aún no has creado ninguna clave de registro. Crea la primera para comenzar.'
					"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : 'Crear clave'"
					@action="
						hasActiveFilters
							? clearAllFilters()
							: navigateTo('/manager/access-codes/new')
					"
				/>
				<div
					v-for="code in visibleCodes"
					:key="code.id"
					class="box flex flex-col justify-between rounded-xl bg-surface-container p-4 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
				>
					<div class="space-y-3">
						<!-- Code & Role Tag -->
						<div class="flex items-start justify-between gap-2">
							<span class="font-mono text-base font-bold text-on-surface select-all">
								{{ code.code }}
							</span>
							<Chip
								v-if="ROLE_CONFIG[code.role]"
								:icon="ROLE_CONFIG[code.role].icon"
								:label="ROLE_CONFIG[code.role].label"
								:bg-color="ROLE_CONFIG[code.role].color"
								:text-color="ROLE_CONFIG[code.role].textColor"
								class="shrink-0"
							/>
						</div>

						<!-- Uses & Department Info -->
						<div
							class="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800"
						>
							<div class="text-xs">
								<span
									class="text-[10px] font-bold tracking-wider text-on-surface-variant uppercase"
									>Usos:
								</span>
								<span
									class="font-semibold"
									:class="{
										'text-danger': code.currentUses >= code.maxUses,
										'text-green-600 dark:text-brutalist-green':
											code.currentUses < code.maxUses,
									}"
								>
									{{ code.currentUses }} / {{ code.maxUses }}
								</span>
							</div>

							<div class="text-xs">
								<span
									class="text-[10px] font-bold tracking-wider text-on-surface-variant uppercase"
									>Área:
								</span>
								<NuxtLink
									v-if="code.department?.id"
									:to="`/manager/departments/${code.department?.id}`"
									class="font-semibold text-on-surface underline"
									@click.stop
								>
									{{ code.department?.name }}
								</NuxtLink>
								<span v-else class="text-on-surface-variant italic">No aplica</span>
							</div>
						</div>

						<!-- Dates Info -->
						<div
							class="grid grid-cols-2 gap-2 border-t border-zinc-200 pt-2 text-xs text-on-surface-variant dark:border-zinc-800"
						>
							<div>
								<span class="block text-[10px] font-bold tracking-wider uppercase"
									>Creado el</span
								>
								<span class="font-medium text-on-surface">{{
									formatDateShort(code.createdAt)
								}}</span>
							</div>
							<div>
								<span class="block text-[10px] font-bold tracking-wider uppercase"
									>Expira el</span
								>
								<span
									:class="{
										'font-semibold text-danger line-through':
											new Date(code.expiresAt) < new Date(),
										'font-medium text-on-surface':
											new Date(code.expiresAt) >= new Date(),
									}"
								>
									{{ formatDateShort(code.expiresAt) }}
								</span>
							</div>
						</div>
					</div>

					<!-- Card Actions -->
					<div
						class="mt-4 flex items-center justify-between border-t border-zinc-200 pt-3 dark:border-zinc-800"
					>
						<span class="text-xs font-semibold text-on-surface-variant">Acciones</span>
						<div class="flex gap-2">
							<button
								class="btn btn--nothing btn--square h-8 w-8 p-1.5 text-xs"
								@click="copyCode(code)"
								title="Copiar clave"
							>
								<Icon
									:icon="
										copiedId === code.id
											? 'ion:checkmark-outline'
											: 'ion:copy-outline'
									"
								/>
							</button>
							<button
								class="btn btn--square h-8 w-8 p-1.5 text-xs"
								:class="
									confirmingId === code.id
										? 'bg-brutalist-green text-zinc-900'
										: 'bg-danger'
								"
								:title="
									confirmingId === code.id
										? 'Confirmar eliminación'
										: 'Eliminar clave de acceso'
								"
								@click="handleDeleteClick(code)"
							>
								<Icon
									:icon="
										confirmingId === code.id
											? 'ion:checkmark'
											: 'ion:close-circle'
									"
								/>
							</button>
						</div>
					</div>
				</div>
			</div>

			<!-- Desktop Access Code Table View -->
			<div class="table-wrapper hidden sm:block">
				<table class="table">
					<thead>
						<tr>
							<th>Clave</th>
							<th>
								<TableColumnFilter
									label="Para"
									v-model="role"
									:options="roleOptions"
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
							<th>Usos</th>
							<th>Área</th>
							<th>
								<TableColumnDateFilter
									label="Creado el"
									v-model:startDate="startDate"
									v-model:endDate="endDate"
								/>
							</th>
							<th>
								<TableColumnDateFilter
									label="Expira el"
									v-model:startDate="expiryStartDate"
									v-model:endDate="expiryEndDate"
								/>
							</th>
							<th>Acciones</th>
						</tr>
					</thead>
					<tbody :class="{ 'pointer-events-none opacity-50': pending }">
						<tr v-if="pending && codes.length === 0">
							<td colspan="7" class="py-8 text-center text-on-surface-variant">
								Cargando claves de acceso...
							</td>
						</tr>
						<tr v-else-if="error">
							<td colspan="7">
								<ErrorState
									message="Ocurrió un problema de conexión con el servidor."
									@retry="refresh"
								/>
							</td>
						</tr>
						<tr v-else-if="codes.length === 0 && !pending">
							<td colspan="7">
								<EmptyState
									:title="
										hasActiveFilters
											? 'Sin resultados para estos filtros'
											: 'No hay claves de registro'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: 'Aún no has creado ninguna clave de registro. Crea la primera para comenzar.'
									"
									:action-label="
										hasActiveFilters ? 'Limpiar filtros' : 'Crear clave'
									"
									@action="
										hasActiveFilters
											? clearAllFilters()
											: navigateTo('/manager/access-codes/new')
									"
								/>
							</td>
						</tr>
						<tr v-for="code in visibleCodes" :key="code.id" class="cursor-pointer">
							<td class="font-mono font-bold select-all">
								<span>{{ code.code }}</span>
							</td>
							<td>
								<Chip
									v-if="ROLE_CONFIG[code.role]"
									:icon="ROLE_CONFIG[code.role].icon"
									:label="ROLE_CONFIG[code.role].label"
									:bg-color="ROLE_CONFIG[code.role].color"
									:text-color="ROLE_CONFIG[code.role].textColor"
								/>
							</td>
							<td>
								<span
									class="font-semibold"
									:class="{
										'text-danger': code.currentUses >= code.maxUses,
										'text-green-600 dark:text-brutalist-green':
											code.currentUses < code.maxUses,
									}"
								>
									{{ code.currentUses }} / {{ code.maxUses }}
								</span>
							</td>
							<td>
								<NuxtLink
									v-if="code.department?.id"
									:to="`/manager/departments/${code.department?.id}`"
									class="underline"
									@click.stop
								>
									{{ code.department?.name }}
								</NuxtLink>
								<span v-else class="text-on-surface-variant italic">No aplica</span>
							</td>
							<td>{{ formatDateShort(code.createdAt) }}</td>
							<td>
								<span
									:class="{
										'font-semibold text-danger line-through':
											new Date(code.expiresAt) < new Date(),
									}"
								>
									{{ formatDateShort(code.expiresAt) }}
								</span>
							</td>
							<td class="space-y-2 space-x-2">
								<button
									class="btn btn--nothing btn--square"
									@click="copyCode(code)"
									title="Copiar clave"
								>
									<Icon
										:icon="
											copiedId === code.id
												? 'ion:checkmark-outline'
												: 'ion:copy-outline'
										"
									/>
								</button>
								<button
									class="btn btn--square"
									:class="
										confirmingId === code.id
											? 'bg-brutalist-green text-zinc-900'
											: 'bg-danger'
									"
									:title="
										confirmingId === code.id
											? 'Confirmar eliminación'
											: 'Eliminar clave de acceso'
									"
									@click="handleDeleteClick(code)"
								>
									<Icon
										:icon="
											confirmingId === code.id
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

	<!-- Undo Toast -->
	<Toast
		v-model="toastVisible"
		message="Clave eliminada"
		action-label="Deshacer"
		@action="undoDelete"
		@close="executeDelete"
	/>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	/* --- Stats Block --- */
	.stats {
		@apply flex flex-col gap-4 px-2 sm:px-0;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 sm:grid-cols-4;
	}
</style>
