<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import UserCard from '~/components/user/UserCard.vue';
	import type { ApiUsersStats } from '~/types/api';
	import { Role, TechnicianSpecialty } from '~/types/domain.types';
	import { ROLE_CONFIG, SPECIALTY_LABELS, TECHNICIAN_SPECIALTY_CONFIG } from '~/utils/labels';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Usuarios - Gestión' });

	import type { ApiResponse, ApiUser } from '~/types/api';

	type ApiUsersResponse = ApiResponse<ApiUser>;

	const { $api } = useNuxtApp();
	const route = useRoute();
	const router = useRouter();
	const departmentId = computed(() => route.query.departmentId as string | undefined);

	const page = ref(Number(route.query.page) || 1);
	const searchInput = ref((route.query.search as string) || '');
	const search = ref(searchInput.value);
	const role = ref((route.query.role as string) || 'all');
	const statusFilter = ref((route.query.status as string) || 'all');
	const specialtyFilter = ref((route.query.specialty as string) || 'all');

	const roleOptions = {
		[Role.DEPARTMENT_HEAD]: 'Jefe',
		[Role.TECHNICIAN]: 'Técnico',
		[Role.MEMBER]: 'Miembro',
	};

	const statusOptions = {
		active: 'Activo',
		inactive: 'Inactivo',
	};

	const hasActiveFilters = computed(() => {
		return (
			searchInput.value.trim() !== '' ||
			role.value !== 'all' ||
			statusFilter.value !== 'all' ||
			specialtyFilter.value !== 'all'
		);
	});

	function clearAllFilters() {
		page.value = 1;
		searchInput.value = '';
		search.value = '';
		role.value = 'all';
		statusFilter.value = 'all';
		specialtyFilter.value = 'all';
	}

	let searchTimeout: any;
	watch(searchInput, (newVal) => {
		clearTimeout(searchTimeout);
		searchTimeout = setTimeout(() => {
			search.value = newVal;
			page.value = 1;
		}, 500);
	});

	watch([role, statusFilter, departmentId, specialtyFilter], () => {
		page.value = 1;
	});

	watch(
		[page, search, role, statusFilter, specialtyFilter],
		() => {
			const query: Record<string, string | number | undefined> = {};
			if (departmentId.value) query.departmentId = departmentId.value;
			if (page.value > 1) query.page = page.value;
			if (search.value) query.search = search.value;
			if (role.value !== 'all') query.role = role.value;
			if (statusFilter.value !== 'all') query.status = statusFilter.value;
			if (specialtyFilter.value !== 'all') query.specialty = specialtyFilter.value;

			const current = route.query;
			const isSame =
				(query.departmentId ?? '') === (current.departmentId ?? '') &&
				(query.page?.toString() ?? '1') === (current.page?.toString() ?? '1') &&
				(query.search ?? '') === (current.search ?? '') &&
				(query.role ?? 'all') === (current.role ?? 'all') &&
				(query.status ?? 'all') === (current.status ?? 'all') &&
				(query.specialty ?? 'all') === (current.specialty ?? 'all');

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

			const qRole = (newQuery.role as string) || 'all';
			if (role.value !== qRole) role.value = qRole;

			const qStatus = (newQuery.status as string) || 'all';
			if (statusFilter.value !== qStatus) statusFilter.value = qStatus;

			const qSpecialty = (newQuery.specialty as string) || 'all';
			if (specialtyFilter.value !== qSpecialty) specialtyFilter.value = qSpecialty;
		},
	);

	const {
		data: usersResponse,
		pending,
		error,
		refresh,
	} = await useAsyncData<ApiUsersResponse>(
		'manager-users',
		() =>
			$api('/users/list', {
				query: {
					page: page.value,
					search: search.value || undefined,
					role: role.value === 'all' ? undefined : role.value,
					isActive:
						statusFilter.value === 'all' ? undefined : statusFilter.value === 'active',
					departmentId: departmentId.value || undefined,
					specialty: specialtyFilter.value === 'all' ? undefined : specialtyFilter.value,
				},
			}),
		{ watch: [page, search, role, statusFilter, departmentId, specialtyFilter] },
	);

	const users = computed(() => usersResponse.value?.data ?? []);
	const meta = computed(() => usersResponse.value?.meta);

	const totalUsers = computed(() => usersResponse.value?.meta.total ?? users.value.length);

	async function activateUser(userId: string) {
		try {
			await $api(`/users/${userId}/activate`, { method: 'PATCH' });
			await refresh();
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
			await refresh();
		} catch (e) {
			console.error(e);
		}
	}

	const { data: stats, pending: statsPending } = await useAsyncData<ApiUsersStats>(
		'manager-users-stats',
		() => $api('/users/stats'),
	);

	onUnmounted(() => {
		clearNuxtData('manager-users');
		clearNuxtData('manager-users-stats');
	});
</script>

<template>
	<div class="space-y-4">
		<header class="flex flex-wrap items-start justify-between gap-4 px-2">
			<div class="w-full md:w-auto">
				<div class="flex items-center justify-center gap-1">
					<h1 class="text-h1--super text-center leading-none md:text-left">Usuarios</h1>
				</div>
				<p class="text-label text-center font-bold text-on-surface-variant md:text-left">
					Administra los usuarios de la aplicación.
				</p>
			</div>
			<div class="flex w-full justify-center gap-2 md:w-auto md:justify-start">
				<nuxt-link class="btn bg-brutalist-purple uppercase" to="/manager/access-codes">
					<Icon icon="ion:key" width="24" />
					Claves
				</nuxt-link>
				<nuxt-link class="btn uppercase" to="/manager/users/new">
					<Icon icon="ion:person-add" width="24" />
					Nuevo
				</nuxt-link>
			</div>
		</header>
		<div v-if="departmentId" class="flex items-center gap-2 px-2">
			<span
				class="inline-block rounded-full bg-zinc-200 px-3 py-1 text-xs font-bold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
			>
				Filtrado por área
			</span>
			<NuxtLink
				to="/manager/users"
				class="text-xs text-on-surface-variant underline hover:text-on-surface"
			>
				Limpiar filtro
			</NuxtLink>
		</div>
		<section class="stats">
			<h2 class="stats__title">Resumen</h2>
			<div class="stats__grid">
				<StatCard
					label="Totales"
					:value="stats?.total"
					:pending="statsPending"
					icon="ion:people"
					icon-class="bg-primary"
				/>
				<StatCard
					label="Jefes de Área"
					:value="stats?.departmentHeads"
					:pending="statsPending"
					icon="ion:briefcase"
					icon-class="bg-brutalist-purple"
				/>
				<StatCard
					label="Técnicos"
					:value="stats?.technicians"
					:pending="statsPending"
					icon="ion:build"
					icon-class="bg-brutalist-orange"
				/>
				<StatCard
					label="Miembros"
					:value="stats?.members"
					:pending="statsPending"
					icon="ion:person"
					icon-class="bg-brutalist-cyan"
				/>
				<StatCard
					label="Activos"
					:value="stats?.actives"
					:pending="statsPending"
					icon="ion:checkmark-circle"
					icon-class="bg-brutalist-green"
				/>
				<StatCard
					label="Inactivos"
					:value="stats?.inactives"
					:pending="statsPending"
					icon="ion:close-circle"
					icon-class="bg-danger"
				/>
			</div>
		</section>
		<section class="rounded-3xl bg-surface-container p-4 shadow-sm">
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
						placeholder="Buscar por nombre o correo..."
					/>
				</div>
			</div>

			<!-- Active filters query builder/summary -->
			<div
				v-if="hasActiveFilters"
				class="mb-4 flex w-fit flex-wrap items-center gap-1 rounded-2xl bg-zinc-50 font-display text-sm dark:bg-zinc-900"
			>
				<span class="font-bold text-on-surface-variant">Filtros:</span>
				<span>Mostrando</span>

				<!-- Search Filter -->
				<template v-if="searchInput.trim()">
					<span>usuarios que coinciden con la búsqueda</span>
					<span class="tag">
						{{ searchInput }}
						<button @click="searchInput = ''" class="ml-1 flex items-center">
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
					<span v-else class="tag">
						{{ role }}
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

				<!-- Specialty Filter -->
				<template v-if="specialtyFilter !== 'all'">
					<span>con especialidad</span>
					<span
						v-if="TECHNICIAN_SPECIALTY_CONFIG[specialtyFilter as TechnicianSpecialty]"
						class="tag"
						:style="{
							backgroundColor:
								TECHNICIAN_SPECIALTY_CONFIG[specialtyFilter as TechnicianSpecialty]
									.color,
							color: TECHNICIAN_SPECIALTY_CONFIG[
								specialtyFilter as TechnicianSpecialty
							].textColor,
						}"
					>
						<Icon
							:icon="
								TECHNICIAN_SPECIALTY_CONFIG[specialtyFilter as TechnicianSpecialty]
									.icon
							"
							class="shrink-0 text-sm"
						/>
						{{ SPECIALTY_LABELS[specialtyFilter as TechnicianSpecialty] }}
						<button @click="specialtyFilter = 'all'" class="ml-1 flex items-center">
							<Icon icon="ion:close-circle" />
						</button>
					</span>
					<span v-else class="tag">
						{{ specialtyFilter }}
						<button @click="specialtyFilter = 'all'" class="ml-1 flex items-center">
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
					class="box bg-surface-container-high p-8 text-center text-on-surface-variant"
				>
					Cargando usuarios...
				</div>
				<ErrorState
					v-else-if="error"
					message="Ocurrió un problema de conexión con el servidor."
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
							: 'Aún no hay usuarios registrados. Crea el primer usuario para comenzar.'
					"
					:action-label="hasActiveFilters ? 'Limpiar filtros' : 'Crear usuario'"
					@action="
						hasActiveFilters ? clearAllFilters() : navigateTo('/manager/users/new')
					"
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
							<th>Área</th>
							<th>
								<TableColumnFilter
									label="Especialidad"
									v-model="specialtyFilter"
									:options="SPECIALTY_LABELS"
								>
									<template #option="{ option, optionKey }">
										<Chip
											v-if="
												TECHNICIAN_SPECIALTY_CONFIG[
													optionKey as TechnicianSpecialty
												]
											"
											:icon="
												TECHNICIAN_SPECIALTY_CONFIG[
													optionKey as TechnicianSpecialty
												].icon
											"
											:label="option"
											:bg-color="
												TECHNICIAN_SPECIALTY_CONFIG[
													optionKey as TechnicianSpecialty
												].color
											"
											:text-color="
												TECHNICIAN_SPECIALTY_CONFIG[
													optionKey as TechnicianSpecialty
												].textColor
											"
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
							<td colspan="8" class="py-8 text-center text-on-surface-variant">
								Cargando usuarios...
							</td>
						</tr>
						<tr v-else-if="error">
							<td colspan="8">
								<ErrorState
									message="Ocurrió un problema de conexión con el servidor."
									@retry="refresh"
								/>
							</td>
						</tr>
						<tr v-else-if="users.length === 0 && !pending">
							<td colspan="8">
								<EmptyState
									:title="
										hasActiveFilters
											? 'Sin resultados para estos filtros'
											: 'No hay usuarios registrados'
									"
									:description="
										hasActiveFilters
											? 'Prueba modificando o eliminando los filtros seleccionados.'
											: 'Aún no hay usuarios registrados. Crea el primer usuario para comenzar.'
									"
									:action-label="
										hasActiveFilters ? 'Limpiar filtros' : 'Crear usuario'
									"
									@action="
										hasActiveFilters
											? clearAllFilters()
											: navigateTo('/manager/users/new')
									"
								/>
							</td>
						</tr>
						<tr
							v-for="user in users"
							:key="user.id"
							class="cursor-pointer"
							@click="navigateTo(`/manager/users/${user.id}`)"
						>
							<td>
								<UserAvatar :avatar="user.avatar" :photo-url="user.avatarPhotoUrl" class="shadow-none" />
							</td>
							<td class="font-bold">{{ user.name }}</td>
							<td>{{ user.email }}</td>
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
								<NuxtLink
									v-if="user.department?.id"
									:to="`/manager/departments/${user.department?.id}`"
									class="underline"
								>
									{{ user.department?.name }}
								</NuxtLink>
								<span v-else class="text-on-surface-variant italic">Sin área</span>
							</td>
							<td>
								<div
									v-if="user.specialties?.length"
									class="flex flex-wrap items-center gap-1.5"
								>
									<Chip
										v-for="specialty in user.specialties"
										:key="specialty"
										:icon="TECHNICIAN_SPECIALTY_CONFIG[specialty].icon"
										:label="SPECIALTY_LABELS[specialty]"
										:bg-color="TECHNICIAN_SPECIALTY_CONFIG[specialty].color"
										:text-color="
											TECHNICIAN_SPECIALTY_CONFIG[specialty].textColor
										"
										icon-only
									/>
								</div>
								<span v-else>—</span>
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
									@click="navigateTo(`/manager/users/${user.id}`)"
									title="Ver información del usuario"
								>
									<Icon icon="ion:eye" />
								</button>
								<button
									v-if="user.isActive && user.role !== Role.MANAGER"
									class="btn btn--square bg-danger"
									@click="openDeactivateModal(user)"
									title="Desactivar usuario"
								>
									<Icon icon="ion:close-circle" />
								</button>
								<button
									v-else-if="!user.isActive && user.role !== Role.MANAGER"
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
							<td colspan="7">Total</td>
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
	.stats {
		@apply flex flex-col gap-4 px-2 sm:px-0;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4;
	}
</style>
