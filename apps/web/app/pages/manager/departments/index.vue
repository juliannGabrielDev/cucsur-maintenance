<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import type { ApiDepartmentsListResponse } from '~/types/departments.types';
	import type { ApiDepartmentsStats } from '~/types/stats.types';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Áreas - Gestión' });

	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();

	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const accessFilter = ref((route.query.access as string) || 'all');

	const accessOptions = {
		public: 'Público',
		private: 'Privado',
	};

	const hasActiveFilters = computed(() => {
		return accessFilter.value !== 'all' || search.value !== '';
	});

	function clearAllFilters() {
		page.value = 1;
		accessFilter.value = 'all';
		search.value = '';
		searchInput.value = '';
	}

	let searchTimeout: any;
	watch(searchInput, (newVal) => {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search.value = newVal;
			page.value = 1;
		}, 500);
	});

	watch([accessFilter], () => {
		page.value = 1;
	});

	watch(
		[page, search, accessFilter],
		() => {
			const query: Record<string, string | number | undefined> = {};
			if (page.value > 1) query.page = page.value;
			if (search.value) query.search = search.value;
			if (accessFilter.value !== 'all') query.access = accessFilter.value;

			const current = route.query;
			const isSame =
				(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
				(query.search ?? '') === (current.search ?? '') &&
				(query.access ?? 'all') === (current.access ?? 'all');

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

			const qAccess = (newQuery.access as string) || 'all';
			if (accessFilter.value !== qAccess) accessFilter.value = qAccess;
		},
	);

	const {
		data: departmentsResponse,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiDepartmentsListResponse>(
		'manager-departments',
		() =>
			$api('/departments/list', {
				query: {
					page: page.value,
					search: search.value || undefined,
					isPublic:
						accessFilter.value === 'all'
							? undefined
							: accessFilter.value === 'public'
								? true
								: false,
				},
			}),
		{ watch: [page, search, accessFilter] },
	);

	const departments = computed(() => departmentsResponse.value?.data ?? []);
	const meta = computed(() => departmentsResponse.value?.meta);

	const { data: stats, pending: statsPending } = await useAsyncData<ApiDepartmentsStats>(
		'manager-departments-stats',
		() => $api('/departments/stats'),
	);

	onUnmounted(() => {
		clearNuxtData('manager-departments');
		clearNuxtData('manager-departments-stats');
	});
</script>

<template>
	<div class="space-y-4">
		<header class="header-section">
			<div class="w-full md:w-auto">
				<h1 class="text-h1--super text-center leading-none md:text-left">Áreas</h1>
				<img
					src="/decoration/underline-05.svg"
					alt=""
					aria-hidden="true"
					class="pointer-events-none mx-auto w-52 select-none md:m-0 dark:invert"
				/>
				<p
					class="text-label mt-2 text-center font-bold text-on-surface-variant md:text-left"
				>
					Administra los lugares del CUCSur.
				</p>
			</div>
			<div class="flex w-full justify-center gap-2 md:w-auto md:justify-start">
				<nuxt-link class="btn uppercase" to="/manager/departments/new">
					<Icon icon="ion:add" width="24" />
					Nuevo
				</nuxt-link>
			</div>
		</header>

		<section class="stats">
			<h2 class="stats__title">Resumen</h2>
			<div class="stats__grid">
				<StatCard
					label="Totales"
					:value="stats?.total"
					:pending="statsPending"
					icon="ion:business"
					icon-class="bg-primary"
				/>
				<StatCard
					label="Públicos"
					:value="stats?.public"
					:pending="statsPending"
					icon="ion:earth"
					icon-class="bg-brutalist-green"
				/>
				<StatCard
					label="Privados"
					:value="stats?.private"
					:pending="statsPending"
					icon="ion:lock-closed"
					icon-class="bg-brutalist-purple"
				/>
				<StatCard
					label="Sin Jefe"
					:value="stats?.withoutHead"
					:pending="statsPending"
					icon="ion:sad"
					icon-class="bg-brutalist-orange"
				/>
			</div>
		</section>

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
							placeholder="Busca por nombre o encargado..."
						/>
					</div>
				</div>

				<!-- Quick Filter Bar -->
				<div class="flex gap-2">
					<button
						v-for="(label, key) in accessOptions"
						:key="key"
						class="tag p-2 transition-all active:shadow-none"
						:class="{
							'bg-brutalist-green text-black':
								accessFilter === key && key === 'public',
							'bg-brutalist-purple text-white':
								accessFilter === key && key === 'private',
							'bg-zinc-100 text-on-surface-variant dark:bg-zinc-800':
								accessFilter !== key,
						}"
						@click="accessFilter = accessFilter === key ? 'all' : key"
					>
						<Icon :icon="key === 'public' ? 'ion:earth' : 'ion:lock-closed'" />
						{{ label }}
					</button>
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
					<span>áreas que contienen</span>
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

				<!-- Access Filter -->
				<template v-if="accessFilter !== 'all'">
					<span>con acceso</span>
					<span
						class="tag"
						:class="
							accessFilter === 'public'
								? 'bg-brutalist-green text-black'
								: 'bg-brutalist-purple text-white'
						"
					>
						<Icon :icon="accessFilter === 'public' ? 'ion:earth' : 'ion:lock-closed'" />
						{{ accessFilter === 'public' ? 'Público' : 'Privado' }}
						<button @click="accessFilter = 'all'" class="ml-1 flex items-center">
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
				<Icon icon="ion:trash-outline" />
				Limpiar
			</button>

			<!-- Loading State -->
			<div
				v-if="pending && departments.length === 0"
				class="flex items-center justify-center gap-2 py-12 text-center text-on-surface-variant"
			>
				<Icon icon="line-md:loading-loop" class="text-2xl" />
				<span class="font-display font-medium">Cargando áreas...</span>
			</div>

			<!-- Error State -->
			<ErrorState
				v-else-if="error"
				message="Ocurrió un problema al cargar las áreas."
				@retry="refresh"
			/>

			<!-- Empty State -->
			<EmptyState
				v-else-if="departments.length === 0 && !pending"
				:title="
					hasActiveFilters
						? 'Sin resultados para estos filtros'
						: 'No hay áreas registradas'
				"
				:description="
					hasActiveFilters
						? 'Prueba modificando o eliminando los filtros seleccionados.'
						: 'Aún no hay áreas registradas. Crea la primera para comenzar.'
				"
				:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
				@action="clearAllFilters"
			/>

			<!-- Cards Grid -->
			<div
				v-else
				class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
				:class="{ 'pointer-events-none opacity-50': pending }"
			>
				<DepartmentCard v-for="dept in departments" :key="dept.id" :department="dept" />
			</div>

			<div class="mt-6">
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
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.header-section {
		@apply flex flex-wrap items-start justify-between gap-4 px-2;
	}

	/* --- Stats Block --- */
	.stats {
		@apply flex flex-col gap-4 px-2;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4;
	}
</style>
