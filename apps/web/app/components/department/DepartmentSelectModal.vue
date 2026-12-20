<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { computed, ref, watch } from 'vue';

	export type DepartmentItem = {
		id: string;
		name: string;
		isPublic?: boolean;
		head?: {
			id: string;
			name: string;
			email: string;
		} | null;
		_count?: {
			members?: number;
			reports?: number;
		};
	};

	type ApiDepartmentsResponse = {
		data: DepartmentItem[];
		meta?: {
			total: number;
			page: number;
			lastPage: number;
			hasNextPage: boolean;
			hasPreviousPage: boolean;
		};
	};

	const props = withDefaults(
		defineProps<{
			modelValue: boolean;
			selectedDepartmentId?: string | null;
			title?: string;
			description?: string;
			showAllowNone?: boolean;
		}>(),
		{
			selectedDepartmentId: null,
			title: 'Seleccionar área',
			description: 'Elige un área de la lista.',
			showAllowNone: false,
		},
	);

	const emit = defineEmits<{
		(e: 'update:modelValue', value: boolean): void;
		(e: 'select', department: DepartmentItem | null): void;
	}>();

	const { $api } = useNuxtApp();

	const isOpen = computed({
		get: () => props.modelValue,
		set: (val) => emit('update:modelValue', val),
	});

	const modalSearchInput = ref('');
	const modalSearch = ref('');
	const modalPage = ref(1);
	const accessFilter = ref<'all' | 'public' | 'private'>('all');

	const accessOptions = {
		public: 'Público',
		private: 'Privado',
	};

	let modalSearchTimeout: ReturnType<typeof setTimeout>;
	watch(modalSearchInput, (newVal) => {
		clearTimeout(modalSearchTimeout);
		modalSearchTimeout = setTimeout(() => {
			modalSearch.value = newVal;
			modalPage.value = 1;
		}, 500);
	});

	watch([accessFilter], () => {
		modalPage.value = 1;
	});

	const { data: departmentsResponse, pending: departmentsPending } =
		await useAsyncData<ApiDepartmentsResponse>(
			'department-modal-selector-list',
			() =>
				$api('/departments/list', {
					query: {
						page: modalPage.value,
						limit: 10,
						search: modalSearch.value || undefined,
						isPublic:
							accessFilter.value === 'all'
								? undefined
								: accessFilter.value === 'public'
									? true
									: false,
					},
				}),
			{ watch: [modalPage, modalSearch, accessFilter] },
		);

	const departments = computed(() => departmentsResponse.value?.data ?? []);
	const modalMeta = computed(() => departmentsResponse.value?.meta);

	function selectDepartment(department: DepartmentItem | null) {
		emit('select', department);
		isOpen.value = false;
	}
</script>

<template>
	<Modal v-model="isOpen" size="xl" :title="title">
		<div class="space-y-4">
			<p v-if="description" class="text-label text-on-surface-variant">
				{{ description }}
			</p>

			<!-- Filters -->
			<div class="flex flex-wrap gap-1">
				<button
					v-for="(label, key) in accessOptions"
					:key="key"
					type="button"
					class="tag p-1.5 text-xs transition-all active:shadow-none"
					:class="{
						'bg-brutalist-green text-black': accessFilter === key && key === 'public',
						'bg-brutalist-purple text-white': accessFilter === key && key === 'private',
						'bg-zinc-100 text-on-surface-variant dark:bg-zinc-800':
							accessFilter !== key,
					}"
					@click="accessFilter = accessFilter === (key as any) ? 'all' : (key as any)"
				>
					<Icon :icon="key === 'public' ? 'ion:earth' : 'ion:lock-closed'" />
					{{ label }}
				</button>
			</div>

			<!-- Search bar -->
			<div class="input-group mb-2">
				<div class="input-box">
					<span class="input-icon">
						<Icon icon="ion:search-outline" :width="24" :height="24" />
					</span>
					<input
						v-model="modalSearchInput"
						type="text"
						class="input-field"
						placeholder="Buscar por nombre o jefe..."
					/>
				</div>
			</div>

			<!-- Option to select 'Sin departamento' if enabled -->
			<div
				v-if="showAllowNone"
				class="box mb-2 flex cursor-pointer items-center justify-between rounded-xl bg-surface-container p-3 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
				:class="{
					'border-primary bg-zinc-100! dark:bg-zinc-800!':
						selectedDepartmentId === null || selectedDepartmentId === 'null',
				}"
				@click="selectDepartment(null)"
			>
				<div class="flex items-center gap-3">
					<div class="rounded-lg bg-zinc-100 p-2 text-on-surface dark:bg-zinc-800">
						<Icon icon="ion:close-circle-outline" width="20" height="20" />
					</div>
					<div>
						<p class="font-sans font-bold text-on-surface">Sin departamento</p>
						<p class="text-caption text-on-surface-variant">
							Desvincular usuario de cualquier departamento
						</p>
					</div>
				</div>
				<Icon
					v-if="selectedDepartmentId === null || selectedDepartmentId === 'null'"
					icon="ion:checkmark-circle"
					class="text-2xl text-primary"
				/>
			</div>

			<div
				v-if="departmentsPending && departments.length === 0"
				class="py-8 text-center font-semibold text-on-surface-variant"
			>
				Cargando áreas...
			</div>

			<div
				v-else-if="departments.length === 0"
				class="py-8 text-center font-semibold text-on-surface-variant"
			>
				No se encontraron áreas.
			</div>

			<div v-else class="max-h-72 space-y-2 overflow-y-auto pr-1">
				<div
					v-for="department in departments"
					:key="department.id"
					class="box mb-2 flex cursor-pointer items-center justify-between rounded-xl bg-surface-container p-3 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
					:class="{
						'border-primary bg-zinc-100! dark:bg-zinc-800!':
							selectedDepartmentId === department.id,
					}"
					@click="selectDepartment(department)"
				>
					<div class="flex items-center gap-3">
						<div class="rounded-lg bg-zinc-100 p-2 text-on-surface dark:bg-zinc-800">
							<Icon
								:icon="department.isPublic ? 'ion:earth' : 'ion:lock-closed'"
								width="20"
								height="20"
							/>
						</div>
						<div>
							<p class="font-sans font-bold text-on-surface">
								{{ department.name }}
							</p>
							<div
								class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-on-surface-variant"
							>
								<span v-if="department.head" class="font-medium">
									Jefe: {{ department.head.name }}
								</span>
								<span v-else class="italic">Sin jefe</span>
								<template v-if="department._count">
									<span class="text-zinc-300 dark:text-zinc-700">•</span>
									<span>{{ department._count?.members || 0 }} miemb.</span>
									<span class="text-zinc-300 dark:text-zinc-700">•</span>
									<span>{{ department._count?.reports || 0 }} rep.</span>
								</template>
							</div>
						</div>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						<span
							v-if="department.isPublic !== undefined"
							:class="[
								'tag px-1.5 py-0.5 text-[10px] font-bold',
								department.isPublic
									? 'bg-brutalist-green text-black'
									: 'bg-brutalist-purple text-white',
							]"
						>
							{{ department.isPublic ? 'Público' : 'Privado' }}
						</span>
						<Icon
							v-if="selectedDepartmentId === department.id"
							icon="ion:checkmark-circle"
							class="text-2xl text-primary"
						/>
					</div>
				</div>
			</div>

			<!-- Pagination component inside the modal -->
			<Pagination
				v-if="modalMeta && modalMeta.lastPage > 1"
				v-model="modalPage"
				:has-next-page="modalMeta.hasNextPage"
				:has-previous-page="modalMeta.hasPreviousPage"
				:last-page="modalMeta.lastPage"
				:pending="departmentsPending"
			/>
		</div>

		<template #footer>
			<button type="button" class="btn uppercase" @click="isOpen = false">
				<Icon icon="ion:close-circle" :width="18" :height="18" />
				Cerrar
			</button>
		</template>
	</Modal>
</template>
