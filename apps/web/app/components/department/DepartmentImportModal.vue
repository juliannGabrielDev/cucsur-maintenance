<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { computed, ref, watch } from 'vue';
	import { DEPARTMENT_VISIBILITY_CONFIG } from '~/utils/labels';

	const isOpen = defineModel<boolean>({ default: false });

	const emit = defineEmits<{
		imported: [summary: { total: number; created: number; failed: number }];
	}>();

	const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
	const RESULT_FILE_NAME = 'resultado-importacion-areas.xlsx';

	const { $api } = useNuxtApp();

	const selectedFile = ref<File | null>(null);
	const fileError = ref('');
	const isImporting = ref(false);
	const isDragging = ref(false);
	const requestError = ref('');

	type ImportResult = {
		blob: Blob;
		total: number;
		created: number;
		failed: number;
		ok: boolean;
	};

	const result = ref<ImportResult | null>(null);

	const canImport = computed(
		() => !!selectedFile.value && !fileError.value && !isImporting.value,
	);

	function formatFileSize(bytes: number) {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	function validateFile(file: File) {
		if (!file.name.toLowerCase().endsWith('.xlsx')) {
			return 'Solo se admiten archivos .xlsx.';
		}
		if (file.size > MAX_FILE_SIZE) {
			return 'El archivo no puede superar los 2 MB.';
		}
		return '';
	}

	function handleFile(file: File) {
		fileError.value = validateFile(file);
		requestError.value = '';
		result.value = null;
		if (fileError.value) {
			selectedFile.value = null;
			return;
		}
		selectedFile.value = file;
	}

	function onFileChange(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (file) handleFile(file);
		input.value = '';
	}

	function onDrop(event: DragEvent) {
		isDragging.value = false;
		const file = event.dataTransfer?.files?.[0];
		if (file) handleFile(file);
	}

	function removeFile() {
		selectedFile.value = null;
		fileError.value = '';
	}

	function readHeaderNumber(headers: Headers | null, name: string) {
		const value = headers?.get(name);
		if (!value) return 0;
		const parsed = Number.parseInt(value, 10);
		return Number.isNaN(parsed) ? 0 : parsed;
	}

	function downloadResult() {
		if (!result.value) return;
		const url = URL.createObjectURL(result.value.blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = RESULT_FILE_NAME;
		document.body.appendChild(anchor);
		anchor.click();
		anchor.remove();
		URL.revokeObjectURL(url);
	}

	async function importFile() {
		if (!selectedFile.value) return;

		isImporting.value = true;
		requestError.value = '';
		result.value = null;

		try {
			const formData = new FormData();
			formData.append('file', selectedFile.value);

			let headers: Headers | null = null;
			const blob = (await $api('/departments/import', {
				method: 'POST',
				body: formData,
				responseType: 'blob',
				onResponse({ response }) {
					headers = response.headers;
				},
			})) as Blob;

			const total = readHeaderNumber(headers, 'x-total');
			const created = readHeaderNumber(headers, 'x-created');
			const failed = readHeaderNumber(headers, 'x-failed');

			result.value = { blob, total, created, failed, ok: true };
			emit('imported', { total, created, failed });
		} catch (err: any) {
			const errorData: unknown = err?.data;
			const responseHeaders: Headers | null = err?.response?.headers ?? null;

			if (err?.response && errorData instanceof Blob) {
				result.value = {
					blob: errorData,
					total: readHeaderNumber(responseHeaders, 'x-total'),
					created: readHeaderNumber(responseHeaders, 'x-created'),
					failed: readHeaderNumber(responseHeaders, 'x-failed'),
					ok: false,
				};
			} else {
				requestError.value =
					err?.data?.message ||
					'Ocurrió un error al importar el archivo. Inténtalo de nuevo.';
			}
		} finally {
			isImporting.value = false;
		}
	}

	function reset() {
		selectedFile.value = null;
		fileError.value = '';
		requestError.value = '';
		result.value = null;
		isDragging.value = false;
	}

	watch(isOpen, (open) => {
		if (open) reset();
	});
</script>

<template>
	<Modal v-model="isOpen" size="lg" title="Importar Áreas">
		<div class="space-y-4">
			<p class="text-label text-on-surface-variant">
				Carga un archivo <strong>.xlsx</strong> con la lista de áreas. La primera fila debe
				contener los encabezados <span class="tag">NOMBRE</span> y
				<span class="tag">ES PÚBLICO</span>.
			</p>

			<!-- Upload Step -->
			<template v-if="!result">
				<label
					v-if="!selectedFile"
					class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-outline bg-surface-container-high px-6 py-10 text-center shadow-[2px_2px_0px_0px_var(--color-shadow)] transition-colors duration-150 focus-within:bg-surface-field-focus focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"
					:class="isDragging ? 'bg-surface-field-focus' : 'hover:bg-sch-hover'"
					@dragover.prevent="isDragging = true"
					@dragleave.prevent="isDragging = false"
					@drop.prevent="onDrop"
				>
					<input type="file" accept=".xlsx" class="sr-only" @change="onFileChange" />
					<span class="box bg-brutalist-purple p-2.5 text-2xl">
						<Icon icon="ion:cloud-upload-outline" />
					</span>
					<p class="text-label font-super font-bold text-on-surface">
						Arrastra tu archivo aquí o haz clic para elegirlo
					</p>
					<p class="text-xs text-on-surface-variant">.xlsx · Máximo 2 MB</p>
				</label>

				<div
					v-else
					class="flex items-center gap-3 rounded-xl border-2 border-outline bg-surface-container-high p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)]"
				>
					<span class="box bg-brutalist-purple p-2 text-xl">
						<Icon icon="ant-design:file-excel-filled" />
					</span>
					<div class="min-w-0 flex-1">
						<p class="truncate font-sans text-sm font-bold text-on-surface">
							{{ selectedFile.name }}
						</p>
						<p class="text-xs text-on-surface-variant">
							{{ formatFileSize(selectedFile.size) }}
						</p>
					</div>
					<button
						type="button"
						class="btn btn--square btn--danger"
						title="Quitar archivo"
						@click="removeFile"
					>
						<Icon icon="ion:trash" />
					</button>
				</div>

				<p v-if="fileError" role="alert" class="input-error mt-1 block">{{ fileError }}</p>

				<!-- Format hint -->

				<div class="mb-4 flex items-center justify-between gap-2">
					<p class="text-caption font-bold tracking-wider text-on-surface uppercase">
						Formato esperado
					</p>
					<a
						class="btn btn--compact"
						href="/templates/CREAR_AREAS_PLANTILLA.xlsx"
						download
					>
						<Icon icon="ion:download" class="text-lg" />
						Descargar plantilla
					</a>
				</div>
				<div class="table-wrapper">
					<table class="table--compact table min-h-0">
						<thead>
							<tr>
								<th class="w-2/3">NOMBRE</th>
								<th>ES PÚBLICO</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td>Ingeniería Civil</td>
								<td>SI</td>
							</tr>
							<tr>
								<td>Enfermería</td>
								<td>NO</td>
							</tr>
						</tbody>
					</table>
				</div>
				<p class="mt-2 flex flex-wrap items-center gap-1.5 text-on-surface-variant">
					<Icon icon="ion:information-circle-outline" class="inline size-5" />
					<span class="tag">SI</span>
					<span class="tag">SÍ</span>
					<span class="tag">VERDADERO</span>
					<span class="tag">1</span>
					<span class="tag">S</span>
					<span class="tag">X</span>
					<Chip
						:icon="DEPARTMENT_VISIBILITY_CONFIG['true'].icon"
						:label="DEPARTMENT_VISIBILITY_CONFIG['true'].label"
						:bg-color="DEPARTMENT_VISIBILITY_CONFIG['true'].color"
						:text-color="DEPARTMENT_VISIBILITY_CONFIG['true'].textColor"
					/>
				</p>
				<p
					class="text-caption mt-1.5 flex flex-wrap items-center gap-1.5 font-bold text-on-surface"
				>
					<Icon icon="ion:information-circle-outline" class="inline size-5" />
					<span>Vacío = </span>
					<Chip
						:icon="DEPARTMENT_VISIBILITY_CONFIG['true'].icon"
						:label="DEPARTMENT_VISIBILITY_CONFIG['true'].label"
						:bg-color="DEPARTMENT_VISIBILITY_CONFIG['true'].color"
						:text-color="DEPARTMENT_VISIBILITY_CONFIG['true'].textColor"
					/>
				</p>
				<p class="mt-1.5 flex flex-wrap items-center gap-1.5 text-on-surface-variant">
					<Icon icon="ion:information-circle-outline" class="inline size-5" />
					<span class="tag">NO</span>
					<span class="tag">FALSO</span>
					<span class="tag">0</span>
					<span class="tag">N</span>
					<Chip
						:icon="DEPARTMENT_VISIBILITY_CONFIG['false'].icon"
						:label="DEPARTMENT_VISIBILITY_CONFIG['false'].label"
						:bg-color="DEPARTMENT_VISIBILITY_CONFIG['false'].color"
						:text-color="DEPARTMENT_VISIBILITY_CONFIG['false'].textColor"
					/>
				</p>
			</template>

			<!-- Result Step -->
			<template v-else>
				<div class="grid grid-cols-3 gap-3">
					<div
						class="rounded-xl border-2 border-outline bg-surface-container-high p-3 text-center shadow-[2px_2px_0px_0px_var(--color-shadow)]"
					>
						<p
							class="text-[10px] font-bold tracking-wider text-on-surface-variant uppercase"
						>
							Total
						</p>
						<p class="font-super text-3xl font-bold text-on-surface">
							{{ result.total }}
						</p>
					</div>
					<div
						class="rounded-xl border-2 border-outline bg-surface-container-high p-3 text-center shadow-[2px_2px_0px_0px_var(--color-shadow)]"
					>
						<p
							class="text-[10px] font-bold tracking-wider text-on-surface-variant uppercase"
						>
							Creados
						</p>
						<p class="font-super text-3xl font-bold">
							{{ result.created }}
						</p>
					</div>
					<div
						class="rounded-xl border-2 border-outline bg-surface-container-high p-3 text-center shadow-[2px_2px_0px_0px_var(--color-shadow)]"
					>
						<p
							class="text-[10px] font-bold tracking-wider text-on-surface-variant uppercase"
						>
							Errores
						</p>
						<p class="font-super text-3xl font-bold">
							{{ result.failed }}
						</p>
					</div>
				</div>

				<p
					v-if="result.ok"
					class="flex items-start gap-2 rounded-xl border-2 border-brutalist-green bg-brutalist-green/10 p-3 text-sm font-semibold text-on-surface"
				>
					<Icon
						icon="ion:checkmark-circle"
						class="mt-0.5 shrink-0 text-xl text-brutalist-green"
					/>
					¡Importación completada! Se crearon {{ result.created }} áreas correctamente.
				</p>
				<p
					v-else
					class="flex items-start gap-2 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-on-surface"
				>
					<Icon icon="ion:warning-outline" class="mt-0.5 shrink-0 text-xl text-danger" />
					No se creó ningún área: {{ result.failed }} fila(s) presentaron errores.
					Descarga el archivo de resultado para ver el detalle de cada fila.
				</p>

				<button type="button" class="btn w-full uppercase" @click="downloadResult">
					<Icon icon="ion:download" :width="18" :height="18" />
					Descargar archivo de resultado
				</button>
			</template>

			<p v-if="requestError" role="alert" class="input-error mt-1 block">{{ requestError }}</p>
		</div>

		<template #footer>
			<div class="flex flex-wrap justify-end gap-3">
				<template v-if="!result">
					<button
						class="btn btn--nothing uppercase"
						type="button"
						:class="{ 'btn--disabled': isImporting }"
						:disabled="isImporting"
						@click="isOpen = false"
					>
						Cancelar
					</button>
					<button
						class="btn uppercase"
						type="button"
						:class="{ 'btn--disabled': !canImport }"
						:disabled="!canImport"
						@click="importFile"
					>
						<Icon
							v-if="isImporting"
							icon="ion:loader"
							class="animate-spin"
							:width="18"
							:height="18"
						/>
						<Icon v-else icon="ion:cloud-upload" :width="18" :height="18" />
						{{ isImporting ? 'Importando...' : 'Importar' }}
					</button>
				</template>
				<template v-else>
					<button
						class="btn btn--secondary uppercase"
						type="button"
						@click="isOpen = false"
					>
						Cerrar
					</button>
					<button class="btn btn--nothing uppercase" type="button" @click="reset">
						<Icon icon="ion:refresh" :width="18" :height="18" />
						Importar otro
					</button>
				</template>
			</div>
		</template>
	</Modal>
</template>
