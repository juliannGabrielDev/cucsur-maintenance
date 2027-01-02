<script setup lang="ts">
	import { ROLE_CONFIG } from '#imports';
	import { Icon } from '@iconify/vue';
	import { computed, ref, watch } from 'vue';
	import {
		ASSIGN_HEAD_ADDS_AREA,
		ASSIGN_HEAD_PROMOTES,
		ASSIGN_HEAD_REPLACES,
	} from '~/constants/departments';
	import type { ApiResponse } from '~/types/api';
	import { Role } from '~/types/domain.types';

	export type HeadCandidate = {
		id: string;
		name: string;
		email: string;
		role: Role;
		isActive: boolean;
		avatar?: any;
		department: { id: string; name: string } | null;
		headedDepartments?: { id: string; name: string }[];
	};

	type ApiUsersResponse = ApiResponse<HeadCandidate>;

	const props = withDefaults(
		defineProps<{
			modelValue: boolean;
			selectedHead?: HeadCandidate | null;
			currentHeadId?: string | null;
			title?: string;
			description?: string;
		}>(),
		{
			selectedHead: null,
			currentHeadId: null,
			title: 'Seleccionar Jefe de Área',
			description: 'Elige un usuario para liderar esta área.',
		},
	);

	const emit = defineEmits<{
		(e: 'update:modelValue', value: boolean): void;
		(e: 'select', head: HeadCandidate | null): void;
	}>();

	const { $api } = useNuxtApp();

	const isOpen = computed({
		get: () => props.modelValue,
		set: (val) => emit('update:modelValue', val),
	});

	// Search, pagination and list fetch
	const modalSearchInput = ref('');
	const modalSearch = ref('');
	const modalPage = ref(1);

	let modalSearchTimeout: ReturnType<typeof setTimeout>;
	watch(modalSearchInput, (newVal) => {
		clearTimeout(modalSearchTimeout);
		modalSearchTimeout = setTimeout(() => {
			modalSearch.value = newVal;
			modalPage.value = 1;
		}, 500);
	});

	const { data: headsResponse, pending: headsPending } = await useAsyncData<ApiUsersResponse>(
		'department-head-selector-list',
		() =>
			$api('/users/list', {
				query: {
					page: modalPage.value,
					search: modalSearch.value || undefined,
					role: 'DEPARTMENT_HEAD,MEMBER',
					isActive: true,
				},
			}),
		{ watch: [modalPage, modalSearch] },
	);

	const departmentHeads = computed(() => headsResponse.value?.data ?? []);
	const modalMeta = computed(() => headsResponse.value?.meta);

	const tempSelectedHead = ref<HeadCandidate | null>(null);

	watch(isOpen, (val) => {
		if (val) {
			tempSelectedHead.value = props.selectedHead;
		}
	});

	const disclaimer = computed(() => {
		if (!tempSelectedHead.value) return '';
		if (props.currentHeadId && tempSelectedHead.value.id === props.currentHeadId) return '';
		if (props.currentHeadId) return ASSIGN_HEAD_REPLACES;
		if (
			tempSelectedHead.value.role === Role.DEPARTMENT_HEAD &&
			(tempSelectedHead.value.headedDepartments?.length ?? 0) > 0
		) {
			return ASSIGN_HEAD_ADDS_AREA;
		}
		return ASSIGN_HEAD_PROMOTES;
	});

	function confirmSelectHead() {
		emit('select', tempSelectedHead.value);
		isOpen.value = false;
	}
</script>

<template>
	<Modal v-model="isOpen" size="xl" :title="title">
		<div class="space-y-4">
			<p v-if="description" class="text-label text-on-surface-variant">
				{{ description }}
			</p>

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
						placeholder="Buscar por nombre o correo..."
					/>
				</div>
			</div>

			<!-- Disclaimer shown once a candidate is selected -->
			<p
				v-if="disclaimer"
				class="rounded-xl border-2 border-outline bg-zinc-50 px-3 py-2.5 text-xs font-semibold text-on-surface-variant shadow-[1px_1px_0px_0px_var(--color-shadow)] dark:bg-zinc-900"
			>
				<Icon
					icon="ion:warning-outline"
					class="mr-1 inline align-[-2px] text-sm text-secondary"
				/>
				{{ disclaimer }}
			</p>

			<!-- List -->
			<div
				v-if="headsPending && departmentHeads.length === 0"
				class="py-8 text-center text-on-surface-variant"
			>
				Cargando usuarios...
			</div>
			<div
				v-else-if="departmentHeads.length === 0"
				class="py-8 text-center text-on-surface-variant"
			>
				No se encontraron usuarios.
			</div>
			<div v-else class="max-h-72 space-y-2 overflow-y-auto pr-1">
				<div
					v-for="head in departmentHeads"
					:key="head.id"
					class="box mb-2 flex cursor-pointer items-center justify-between rounded-xl bg-surface-container p-3 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
					:class="{
						'border-primary bg-zinc-100! dark:bg-zinc-800!':
							tempSelectedHead?.id === head.id,
					}"
					@click="tempSelectedHead = head"
				>
					<div class="flex items-center gap-3">
						<UserAvatar :avatar="head.avatar" :photo-url="head.avatarPhotoUrl" size="md" class="shadow-none" />
						<div>
							<p class="font-sans font-bold text-on-surface">
								{{ head.name }}
							</p>
							<p class="text-xs text-on-surface-variant">{{ head.email }}</p>
							<p
								v-if="head.headedDepartments?.length"
								class="mt-1 text-[10px] font-semibold text-primary"
							>
								Coordina:
								{{ head.headedDepartments.map((d) => d.name).join(', ') }}
							</p>
							<p
								v-else-if="head.department"
								class="mt-1 text-[10px] font-semibold text-primary"
							>
								Actualmente en: {{ head.department.name }}
							</p>
						</div>
					</div>
					<div class="flex items-center gap-2">
						<span
							v-if="ROLE_CONFIG[head.role as Role]"
							class="inline-flex items-center gap-1 rounded-lg border-2 border-outline px-2 py-0.5 text-[10px] font-bold shadow-[1px_1px_0px_0px_var(--color-shadow)]"
							:style="{
								backgroundColor: ROLE_CONFIG[head.role as Role].color,
								color: ROLE_CONFIG[head.role as Role].textColor,
							}"
						>
							<Icon :icon="ROLE_CONFIG[head.role as Role].icon" class="text-xs" />
							{{ ROLE_CONFIG[head.role as Role].label }}
						</span>
						<Icon
							v-if="tempSelectedHead?.id === head.id"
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
				:pending="headsPending"
			/>
		</div>

		<template #footer>
			<div class="flex flex-wrap justify-end gap-3">
				<button class="btn btn--secondary uppercase" type="button" @click="isOpen = false">
					<Icon icon="ion:close-circle" :width="18" :height="18" />
					Cancelar
				</button>
				<button
					class="btn uppercase"
					:class="{ 'btn--disabled': !tempSelectedHead }"
					:disabled="!tempSelectedHead"
					type="button"
					@click="confirmSelectHead"
				>
					<Icon icon="ion:checkmark-circle" :width="18" :height="18" />
					Aceptar
				</button>
			</div>
		</template>
	</Modal>
</template>
