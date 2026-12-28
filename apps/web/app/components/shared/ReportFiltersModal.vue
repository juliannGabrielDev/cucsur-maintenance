<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	type FilterOption = string | { label: string };

	const props = defineProps<{
		statusOptions?: Record<string, FilterOption>;
		categoryOptions?: Record<string, FilterOption>;
		sedeOptions?: Record<string, FilterOption>;
		impactOptions?: Record<string, FilterOption>;
		priorityOptions?: Record<string, FilterOption>;
		showDates?: boolean;
	}>();

	const status = defineModel<string>('status');
	const category = defineModel<string>('category');
	const sede = defineModel<string>('sede');
	const impact = defineModel<string>('impact');
	const priority = defineModel<string>('priority');
	const startDate = defineModel<string>('startDate');
	const endDate = defineModel<string>('endDate');

	const emit = defineEmits<{
		clear: [];
	}>();

	const isOpen = ref(false);
	const idPrefix = useId();

	function optionLabel(opt: FilterOption): string {
		return typeof opt === 'string' ? opt : opt.label;
	}

	const activeCount = computed(() => {
		let count = 0;
		if (props.statusOptions && status.value && status.value !== 'all') count += 1;
		if (props.categoryOptions && category.value && category.value !== 'all') count += 1;
		if (props.sedeOptions && sede.value && sede.value !== 'all') count += 1;
		if (props.impactOptions && impact.value && impact.value !== 'all') count += 1;
		if (props.priorityOptions && priority.value && priority.value !== 'all') count += 1;
		if (props.showDates && startDate.value) count += 1;
		if (props.showDates && endDate.value) count += 1;
		return count;
	});

	function handleClear() {
		if (props.statusOptions && status.value !== undefined) status.value = 'all';
		if (props.categoryOptions && category.value !== undefined) category.value = 'all';
		if (props.sedeOptions && sede.value !== undefined) sede.value = 'all';
		if (props.impactOptions && impact.value !== undefined) impact.value = 'all';
		if (props.priorityOptions && priority.value !== undefined) priority.value = 'all';
		if (props.showDates) {
			if (startDate.value !== undefined) startDate.value = '';
			if (endDate.value !== undefined) endDate.value = '';
		}
		emit('clear');
	}
</script>

<template>
	<div class="sm:hidden">
		<button
			type="button"
			class="btn btn--nothing btn--compact w-full justify-center gap-2 uppercase"
			:aria-label="
				activeCount > 0 ? `Filtros (${activeCount} activos)` : 'Filtros'
			"
			aria-haspopup="dialog"
			:aria-expanded="isOpen"
			@click="isOpen = true"
		>
			<Icon icon="ion:funnel-outline" aria-hidden="true" />
			<span>Filtros</span>
			<span
				v-if="activeCount > 0"
				class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-white"
			>
				{{ activeCount }}
			</span>
		</button>

		<Modal v-model="isOpen" title="Filtrar reportes" size="md">
			<div class="space-y-4">
				<div v-if="statusOptions && status !== undefined" class="input-group">
					<label :for="`${idPrefix}-status`" class="input-label">Estado</label>
					<select
						:id="`${idPrefix}-status`"
						v-model="status"
						class="select w-full"
					>
						<option value="all">Todos</option>
						<option
							v-for="(opt, key) in statusOptions"
							:key="key"
							:value="String(key)"
						>
							{{ optionLabel(opt) }}
						</option>
					</select>
				</div>

				<div v-if="categoryOptions && category !== undefined" class="input-group">
					<label :for="`${idPrefix}-category`" class="input-label">Categoría</label>
					<select
						:id="`${idPrefix}-category`"
						v-model="category"
						class="select w-full"
					>
						<option value="all">Todas</option>
						<option
							v-for="(opt, key) in categoryOptions"
							:key="key"
							:value="String(key)"
						>
							{{ optionLabel(opt) }}
						</option>
					</select>
				</div>

				<div v-if="sedeOptions && sede !== undefined" class="input-group">
					<label :for="`${idPrefix}-sede`" class="input-label">Sede</label>
					<select
						:id="`${idPrefix}-sede`"
						v-model="sede"
						class="select w-full"
					>
						<option value="all">Todas</option>
						<option
							v-for="(opt, key) in sedeOptions"
							:key="key"
							:value="String(key)"
						>
							{{ optionLabel(opt) }}
						</option>
					</select>
				</div>

				<div v-if="priorityOptions && priority !== undefined" class="input-group">
					<label :for="`${idPrefix}-priority`" class="input-label">Prioridad</label>
					<select
						:id="`${idPrefix}-priority`"
						v-model="priority"
						class="select w-full"
					>
						<option value="all">Todas</option>
						<option
							v-for="(opt, key) in priorityOptions"
							:key="key"
							:value="String(key)"
						>
							{{ optionLabel(opt) }}
						</option>
					</select>
				</div>

				<div v-if="impactOptions && impact !== undefined" class="input-group">
					<label :for="`${idPrefix}-impact`" class="input-label">Impacto</label>
					<select
						:id="`${idPrefix}-impact`"
						v-model="impact"
						class="select w-full"
					>
						<option value="all">Todos</option>
						<option
							v-for="(opt, key) in impactOptions"
							:key="key"
							:value="String(key)"
						>
							{{ optionLabel(opt) }}
						</option>
					</select>
				</div>

				<div v-if="showDates" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div v-if="startDate !== undefined" class="input-group">
						<label :for="`${idPrefix}-start`" class="input-label">Desde</label>
						<input
							:id="`${idPrefix}-start`"
							v-model="startDate"
							type="date"
							class="input-box w-full px-3 py-2 text-sm"
						/>
					</div>
					<div v-if="endDate !== undefined" class="input-group">
						<label :for="`${idPrefix}-end`" class="input-label">Hasta</label>
						<input
							:id="`${idPrefix}-end`"
							v-model="endDate"
							type="date"
							class="input-box w-full px-3 py-2 text-sm"
						/>
					</div>
				</div>
			</div>

			<template #footer>
				<button
					type="button"
					class="btn btn--nothing uppercase"
					@click="handleClear"
				>
					Limpiar
				</button>
				<button type="button" class="btn uppercase" @click="isOpen = false">
					Listo
				</button>
			</template>
		</Modal>
	</div>
</template>
