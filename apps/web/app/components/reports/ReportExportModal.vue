<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { computed, ref, watch } from 'vue';
	import { ReportType } from '~/types/domain.types';

	const isOpen = defineModel<boolean>({ default: false });

	const props = withDefaults(
		defineProps<{
			type: ReportType;
			title?: string;
			search?: string;
			status?: string;
			priority?: string;
			impact?: string;
			category?: string;
			sede?: string;
			startDate?: string;
			endDate?: string;
		}>(),
		{
			title: 'Exportar a Excel',
			search: '',
			status: '',
			priority: '',
			impact: '',
			category: '',
			sede: '',
			startDate: '',
			endDate: '',
		},
	);

	const { $api } = useNuxtApp();

	const exporting = ref(false);
	const errorMessage = ref('');

	const period = ref('');

	const periodOptions = [
		{ value: '7d', label: 'Últimos 7 días' },
		{ value: '1m', label: 'Último mes' },
		{ value: '6m', label: 'Últimos 6 meses' },
		{ value: '1y', label: 'Último año' },
	];

	const canExport = computed(() => !!period.value && !exporting.value);

	watch(isOpen, (open) => {
		if (open) {
			period.value = '';
			errorMessage.value = '';
		}
	});

	function buildQuery() {
		return {
			type: props.type,
			search: props.search || undefined,
			status: props.status || undefined,
			priority: props.priority || undefined,
			impact: props.impact || undefined,
			category: props.category || undefined,
			sede: props.sede || undefined,
			period: period.value || undefined,
			startDate: period.value ? undefined : props.startDate || undefined,
			endDate: period.value ? undefined : props.endDate || undefined,
		};
	}

	async function exportExcel() {
		if (exporting.value) return;

		exporting.value = true;
		errorMessage.value = '';

		try {
			const blob = (await $api('/reports/export', {
				query: buildQuery(),
				responseType: 'blob',
			})) as Blob;

			const url = URL.createObjectURL(blob);
			const anchor = document.createElement('a');
			anchor.href = url;
			anchor.download = 'reportes.xlsx';
			document.body.appendChild(anchor);
			anchor.click();
			anchor.remove();
			URL.revokeObjectURL(url);

			isOpen.value = false;
		} catch (err: any) {
			errorMessage.value = err.data?.message || 'Error al exportar los reportes.';
		} finally {
			exporting.value = false;
		}
	}
</script>

<template>
	<Modal v-model="isOpen" size="md" :title="title">
		<div class="space-y-4">
			<p class="text-label text-on-surface-variant">
				Se generará un archivo Excel (<strong>.xlsx</strong>) con los reportes que coinciden
				con los filtros actuales de la tabla y el periodo seleccionado.
			</p>

			<div class="input-group mb-0">
				<span class="input-label">Periodo<span class="text-danger">*</span></span>
				<div class="flex flex-wrap gap-2">
					<button
						v-for="option in periodOptions"
						:key="option.value"
						type="button"
						class="tag p-2 transition-all active:shadow-none"
						:class="
							period === option.value
								? 'bg-brutalist-green text-black'
								: 'bg-zinc-100 text-on-surface-variant dark:bg-zinc-800'
						"
						@click="period = option.value"
					>
						{{ option.label }}
					</button>
				</div>
				<p v-if="!period" class="text-caption mt-1 text-on-surface-variant">
					Selecciona un periodo para continuar.
				</p>
			</div>

			<p
				class="mt-4 flex items-start gap-2 rounded-xl bg-surface-container-high text-xs text-on-surface-variant"
			>
				<Icon icon="ion:information-circle-outline" class="mt-0.5 shrink-0 text-lg" />
				La exportación puede tardar unos segundos si hay muchos reportes.
			</p>

			<p v-if="errorMessage" class="input-error mt-1 block">{{ errorMessage }}</p>
		</div>

		<template #footer>
			<div class="flex flex-wrap justify-end gap-3">
				<button
					class="btn btn--nothing uppercase"
					type="button"
					:class="{ 'btn--disabled': exporting }"
					:disabled="exporting"
					@click="isOpen = false"
				>
					Cancelar
				</button>
				<button
					class="btn uppercase"
					type="button"
					:class="{ 'btn--disabled': !canExport }"
					:disabled="!canExport"
					@click="exportExcel"
				>
					<Icon
						v-if="exporting"
						icon="ion:loader"
						class="animate-spin"
						:width="18"
						:height="18"
					/>
					<Icon v-else icon="ant-design:file-excel-filled" :width="18" :height="18" />
					{{ exporting ? 'Exportando...' : 'Exportar' }}
				</button>
			</div>
		</template>
	</Modal>
</template>
