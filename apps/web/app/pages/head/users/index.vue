<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import UserCard from '~/components/user/UserCard.vue';
	import type { ApiResponse, ApiUser, ApiUsersStats } from '~/types/api';
	import { Role } from '~/types/domain.types';
	import { ROLE_CONFIG } from '~/utils/labels';

	definePageMeta({ layout: 'head' });
	useHead({ title: 'Usuarios' });

	type ApiUsersResponse = ApiResponse<ApiUser>;

	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();
	const { headedDepartments, isMultiDepartmentHead, departmentFilterOptions } =
		useHeadedDepartments();

	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const departmentFilter = ref((route.query.departmentId as string) || 'all');
	const role = ref((route.query.role as string) || 'all');
	const statusFilter = ref((route.query.status as string) || 'all');

	const roleOptions = {
		[Role.DEPARTMENT_HEAD]: 'Jefe',
		[Role.MEMBER]: 'Miembro',
	};

	const statusOptions = {
		active: 'Activo',
		inactive: 'Inactivo',
	};

	const hasActiveFilters = computed(() => {
		return (
			searchInput.value.trim() !== '' ||
			departmentFilter.value !== 'all' ||
			role.value !== 'all' ||
			statusFilter.value !== 'all'
		);
	});

	function clearAllFilters() {
		page.value = 1;
		searchInput.value = '';
		search.value = '';
		departmentFilter.value = 'all';
		role.value = 'all';
		statusFilter.value = 'all';
	}

	let searchTimeout: any;
	watch(searchInput, (newVal) => {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search.value = newVal;
			page.value = 1;
		}, 500);
	});

	watch([departmentFilter, role, statusFilter], () => {
		page.value = 1;
	});

	watch(
		[page, search, departmentFilter, role, statusFilter],
		() => {
			const query: Record<string, string | number | undefined> = {};
			if (page.value > 1) query.page = page.value;
			if (search.value) query.search = search.value;
			if (departmentFilter.value !== 'all') query.departmentId = departmentFilter.value;
			if (role.value !== 'all') query.role = role.value;
			if (statusFilter.value !== 'all') query.status = statusFilter.value;

			const current = route.query;
			const isSame =
				(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
				(query.search ?? '') === (current.search ?? '') &&
				(query.departmentId ?? 'all') === (current.departmentId ?? 'all') &&
				(query.role ?? 'all') === (current.role ?? 'all') &&
				(query.status ?? 'all') === (current.status ?? 'all');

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

			const qDept = (newQuery.departmentId as string) || 'all';
			if (departmentFilter.value !== qDept) departmentFilter.value = qDept;

			const qRole = (newQuery.role as string) || 'all';
			if (role.value !== qRole) role.value = qRole;

			const qStatus = (newQuery.status as string) || 'all';
			if (statusFilter.value !== qStatus) statusFilter.value = qStatus;
		},
	);

	const {
		data: usersResponse,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiUsersResponse>(
		'head-users',
		() =>
			$api('/users/list', {
				query: {
					page: page.value,
					search: search.value || undefined,
					departmentId:
						departmentFilter.value === 'all' ? undefined : departmentFilter.value,
					role: role.value === 'all' ? undefined : role.value,
					isActive:
						statusFilter.value === 'all' ? undefined : statusFilter.value === 'active',
				},
			}),
		{ watch: [page, search, departmentFilter, role, statusFilter] },
	);

	const {
		data: stats,
		refresh: refreshStats,
		pending: statsPending,
	} = await useAsyncData<ApiUsersStats>(
		'head-users-stats',
		() =>
			$api('/users/stats', {
				query: {
					departmentId:
						departmentFilter.value === 'all' ? undefined : departmentFilter.value,
				},
			}),
		{ watch: [departmentFilter] },
	);

	const users = computed(() => usersResponse.value?.data ?? []);
	const meta = computed(() => usersResponse.value?.meta);

	const totalUsers = computed(() => stats.value?.total ?? 0);
	const totalActive = computed(() => stats.value?.actives ?? 0);
	const totalInactive = computed(() => stats.value?.inactives ?? 0);

	async function activateUser(userId: string) {
		try {
			await $api(`/users/${userId}/activate`, { method: 'PATCH' });
			await Promise.all([refresh(), refreshStats()]);
		} catch (e) {
			console.error(e);
		}
	}

	const isDeactivateModalOpen = ref(false);
	const userToDeactivate = ref<ApiUser | null>(null);

	function openDeactivateModal(user: ApiUser) {
		userToDeactivate.value = user;
		isDeactivateModalOpen.value = true;
	}

	async function confirmDeactivate() {
		if (!userToDeactivate.value) return;
		try {
			await $api(`/users/${userToDeactivate.value.id}/deactivate`, { method: 'PATCH' });
			isDeactivateModalOpen.value = false;
			userToDeactivate.value = null;
			await Promise.all([refresh(), refreshStats()]);
		} catch (e) {
			console.error(e);
		}
	}

	onUnmounted(() => {
		clearNuxtData(['head-users', 'head-users-stats']);
	});
</script>

<template>
	<div class="space-y-4">
		<header class="px-2">
			<h1 class="text-h1--super">Usuarios</h1>
			<p class="text-label text-center font-bold text-on-surface-variant">
				{{
					isMultiDepartmentHead
						? 'Administra los usuarios de tus áreas asignadas.'
						: 'Administra los usuarios de tu departamento.'
				}}
			</p>
		</header>

		<div
			v-if="isMultiDepartmentHead"
			class="flex flex-wrap items-center justify-center gap-2 px-2"
		>
			<button
				type="button"
				class="pill"
				:class="
					departmentFilter === 'all'
						? 'bg-primary text-white'
						: 'text-on-surface-variant hover:text-on-surface'
				"
				@click="departmentFilter = 'all'"
			>
				Todas ({{ headedDepartments.length }})
			</button>
			<button
				v-for="dept in headedDepartments"
				:key="dept.id"
				type="button"
				class="pill"
				:class="
					departmentFilter === dept.id
						? 'bg-primary text-white'
						: 'text-on-surface-variant hover:text-on-surface'
				"
				@click="departmentFilter = dept.id"
			>
				{{ dept.name }}
			</button>
		</div>

		<section class="stats__grid">
			<StatCard
				:value="totalUsers"
				label="Totales"
				:pending="statsPending"
				icon="ion:people"
				icon-class="bg-primary"
			/>
			<StatCard
				:value="totalActive"
				label="Activos"
				:pending="statsPending"
				icon="ion:checkmark-circle"
				icon-class="bg-brutalist-green"
			/>
			<StatCard
				:value="totalInactive"
				:pending="statsPending"
				label="Inactivos"
				icon="ion:close-circle"
				icon-class="bg-danger"
			/>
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
							placeholder="Buscar por nombre o correo..."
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

				<!-- Department Filter -->
				<template v-if="departmentFilter !== 'all'">
					<span>del área</span>
					<span class="tag">
						{{ departmentFilterOptions[departmentFilter] || departmentFilter }}
						<button @click="departmentFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
				</template>

				<!-- Role Filter -->
				<template v-if="role !== 'all'">
					<span>usuarios con rol</span>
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

				<!-- Status Filter -->
				<template v-if="statusFilter !== 'all'">
					<span>con estado</span>
					<span
						class="tag user-status-badge inline-flex items-center gap-1.5"
						:class="
							statusFilter === 'active'
								? 'user-status-badge--active'
								: 'user-status-badge--inactive'
						"
					>
						{{ statusFilter === 'active' ? 'Activo' : 'Inactivo' }}
						<button @click="statusFilter = 'all'" class="ml-1 flex items-center">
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

			<!-- Mobile User Cards View -->
			<div
				class="grid grid-cols-1 gap-4 sm:hidden"
				:class="{ 'pointer-events-none opacity-50': pending }"
			>
				<div
					v-if="pending && users.length === 0"
					class="flex items-center justify-center gap-2 py-12 text-center text-on-surface-variant"
				>
					<Icon icon="line-md:loading-loop" class="text-2xl" />
					<span class="font-display font-medium">Cargando usuarios...</span>
				</div>
				<ErrorState
					v-else-if="error"
					message="Ocurrió un problema al cargar los usuarios."
					@retry="refresh"
				/>
				<EmptyState
					v-else-if="users.length === 0 && !pending"
					:title="
						hasActiveFilters
							? 'Sin resultados para estos filtros'
							: 'No hay usuarios registrados'
					"
					:description="
						hasActiveFilters
							? 'Prueba modificando o eliminando los filtros seleccionados.'
							: 'Aún no hay usuarios en este departamento.'
					"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
					@action="clearAllFilters"
				/>
				<UserCard
					v-for="user in users"
					:key="user.id"
					:user="user"
					@deactivate="openDeactivateModal(user)"
					@activate="activateUser"
				/>
			</div>

			<!-- Desktop Table View -->
			<div class="table-wrapper hidden sm:block">
				<table class="table">
					<thead>
						<tr>
							<th></th>
							<th>Nombre</th>
							<th>Correo</th>
							<th v-if="isMultiDepartmentHead">
								<TableColumnFilter
									label="Área"
									v-model="departmentFilter"
									:options="departmentFilterOptions"
								/>
							</th>
							<th>
								<TableColumnFilter
									label="Rol"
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
							<th>
								<TableColumnFilter
									label="Estado"
									v-model="statusFilter"
									:options="statusOptions"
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
					<tbody :class="{ 'pointer-events-none opacity-50': pending }">
						<tr v-if="pending && users.length === 0">
							<td
								:colspan="isMultiDepartmentHead ? 7 : 6"
								class="py-12 text-center text-on-surface-variant"
							>
								<div class="flex items-center justify-center gap-2">
									<Icon icon="line-md:loading-loop" class="text-2xl" />
									<span class="font-display font-medium"
										>Cargando usuarios...</span
									>
								</div>
							</td>
						</tr>
						<tr v-else-if="error">
							<td :colspan="isMultiDepartmentHead ? 7 : 6">
								<ErrorState
									message="Ocurrió un problema al cargar los usuarios."
									@retry="refresh"
								/>
							</td>
						</tr>
						<tr v-else-if="users.length === 0 && !pending">
							<td :colspan="isMultiDepartmentHead ? 7 : 6">
								<EmptyState
									:title="
										hasActiveFilters
											? 'Sin resultados para estos filtros'
											: 'No hay usuarios registrados'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: 'Aún no hay usuarios en tus áreas.'
									"
									:action-label="hasActiveFilters ? 'Limpiar filtros' : undefined"
									@action="clearAllFilters"
								/>
							</td>
						</tr>
						<tr
							v-for="user in users"
							:key="user.id"
							@click="navigateTo(`/head/users/${user.id}`)"
						>
							<td>
								<UserAvatar :avatar="user.avatar" :photo-url="user.avatarPhotoUrl" class="shadow-none" />
							</td>
							<td class="font-bold">{{ user.name }}</td>
							<td>{{ user.email }}</td>
							<td v-if="isMultiDepartmentHead">
								{{ user.department?.name || '—' }}
							</td>
							<td>
								<Chip
									v-if="ROLE_CONFIG[user.role as Role]"
									:icon="ROLE_CONFIG[user.role as Role].icon"
									:label="ROLE_CONFIG[user.role as Role].label"
									:bg-color="ROLE_CONFIG[user.role as Role].color"
									:text-color="ROLE_CONFIG[user.role as Role].textColor"
								/>
								<span v-else class="text-on-surface-variant italic">Sin rol</span>
							</td>
							<td>
								<span
									class="user-status-badge"
									:class="
										user.isActive
											? 'user-status-badge--active'
											: 'user-status-badge--inactive'
									"
								>
									{{ user.isActive ? 'Activo' : 'Inactivo' }}
								</span>
							</td>
							<td @click.stop class="space-y-2 space-x-2">
								<button
									class="btn btn--square"
									@click="navigateTo(`/head/users/${user.id}`)"
									title="Ver información del usuario"
								>
									<Icon icon="ion:eye" />
								</button>
								<button
									v-if="user.isActive && user.role !== Role.DEPARTMENT_HEAD"
									class="btn btn--square bg-danger"
									@click="openDeactivateModal(user)"
									title="Desactivar usuario"
								>
									<Icon icon="ion:close-circle" />
								</button>
								<button
									v-else-if="!user.isActive && user.role !== Role.DEPARTMENT_HEAD"
									class="btn btn--square bg-brutalist-green"
									@click="activateUser(user.id)"
									title="Activar usuario"
								>
									<Icon icon="ion:checkmark-circle" />
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td :colspan="isMultiDepartmentHead ? 6 : 5">Total</td>
							<td>{{ totalUsers }}</td>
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

	<!-- Deactivate Confirmation Modal -->
	<Modal v-model="isDeactivateModalOpen" title="Desactivar usuario">
		<p class="mb-6 font-sans text-on-surface-variant">
			¿Estás seguro de que deseas desactivar a
			<strong class="rounded bg-zinc-100 px-1 dark:bg-zinc-800">{{
				userToDeactivate?.name
			}}</strong
			>? El usuario dejará de poder acceder al sistema hasta que sea reactivado.
		</p>
		<template #footer>
			<button class="btn btn--nothing" @click="isDeactivateModalOpen = false">
				Cancelar
			</button>
			<button class="btn btn--danger" @click="confirmDeactivate">Desactivar</button>
		</template>
	</Modal>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	/* --- Stats Block --- */
	.stats__grid {
		@apply grid grid-cols-2 gap-4 px-2 sm:grid-cols-3 sm:px-0;
	}
</style>
