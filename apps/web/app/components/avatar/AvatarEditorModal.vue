<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { computed, onBeforeUnmount, ref, watch } from 'vue';
	import {
		type AvatarConfig,
		AVATAR_CATALOG,
		AVATAR_LABELS,
		DEFAULT_AVATAR,
	} from '~/constants/avatarConfig';
	import {
		type AvatarCrop,
		AVATAR_MAX_ZOOM,
		AVATAR_MIN_ZOOM,
		clampAvatarCrop,
		computeAvatarCropGeometry,
		DEFAULT_AVATAR_CROP,
		loadImageFromFile,
		renderOptimizedAvatarPhoto,
		validateAvatarPhotoFile,
	} from '~/utils/avatar-photo';
	import HumationAvatar from './HumationAvatar.vue';

	const isOpen = defineModel<boolean>({ default: false });

	const props = defineProps<{
		initialConfig?: Partial<AvatarConfig> | null;
		currentPhotoUrl?: string | null;
		isPhotoSaving?: boolean;
		photoError?: string;
	}>();

	const emit = defineEmits<{
		save: [config: AvatarConfig];
		uploadPhoto: [file: File];
		deletePhoto: [];
		clearPhotoError: [];
	}>();

	const activeTab = ref<'humation' | 'photo'>('humation');
	const photoFileInput = ref<HTMLInputElement | null>(null);
	const selectedPreviewUrl = ref<string | null>(null);
	const selectedImageEl = ref<HTMLImageElement | null>(null);
	const selectedImageDims = ref<{ width: number; height: number } | null>(null);
	const crop = ref<AvatarCrop>({ ...DEFAULT_AVATAR_CROP });
	const localPhotoError = ref('');
	const localPhotoWarning = ref('');
	const isProcessingPhoto = ref(false);
	const isDragging = ref(false);
	const isFileDragOver = ref(false);
	const isConfirmingDelete = ref(false);
	const dragStart = ref({ x: 0, y: 0, offsetX: 0, offsetY: 0, maxShiftPxX: 0, maxShiftPxY: 0 });

	const isBusy = computed(() => isProcessingPhoto.value || Boolean(props.isPhotoSaving));

	const cropGeometry = computed(() => {
		if (!selectedImageDims.value) return null;
		return computeAvatarCropGeometry(
			selectedImageDims.value.width,
			selectedImageDims.value.height,
			crop.value,
		);
	});

	const canPan = computed(() => {
		const geo = cropGeometry.value;
		if (!geo) return false;
		return geo.maxShiftX > 0.5 || geo.maxShiftY > 0.5;
	});

	const previewImageStyle = computed(() => cropGeometry.value?.previewStyle ?? {});

	const displayedPhotoError = computed(() => localPhotoError.value || props.photoError || '');

	const savePhotoButtonLabel = computed(() => {
		if (isProcessingPhoto.value) return 'Optimizando...';
		if (props.isPhotoSaving) return 'Subiendo...';
		return 'Guardar foto';
	});

	function clearSelectedPhoto() {
		if (selectedPreviewUrl.value) {
			URL.revokeObjectURL(selectedPreviewUrl.value);
		}
		selectedPreviewUrl.value = null;
		selectedImageEl.value = null;
		selectedImageDims.value = null;
		localPhotoError.value = '';
		localPhotoWarning.value = '';
		isConfirmingDelete.value = false;
		isFileDragOver.value = false;
		crop.value = { ...DEFAULT_AVATAR_CROP };
		if (photoFileInput.value) {
			photoFileInput.value.value = '';
		}
	}

	function switchTab(tab: 'humation' | 'photo') {
		if (isBusy.value) return;
		activeTab.value = tab;
		localPhotoError.value = '';
		isConfirmingDelete.value = false;
		emit('clearPhotoError');
	}

	watch(isOpen, (open) => {
		if (open) {
			activeTab.value = props.currentPhotoUrl ? 'photo' : 'humation';
			localPhotoError.value = '';
			localPhotoWarning.value = '';
			isConfirmingDelete.value = false;
			emit('clearPhotoError');
		} else {
			clearSelectedPhoto();
			emit('clearPhotoError');
		}
	});

	onBeforeUnmount(() => {
		clearSelectedPhoto();
	});

	async function processSelectedFile(file?: File | null) {
		if (!file || isBusy.value) return;

		clearSelectedPhoto();
		emit('clearPhotoError');

		const validationError = validateAvatarPhotoFile(file);
		if (validationError) {
			localPhotoError.value = validationError;
			if (photoFileInput.value) photoFileInput.value.value = '';
			return;
		}

		isProcessingPhoto.value = true;
		try {
			const { img, objectUrl } = await loadImageFromFile(file);
			const width = img.naturalWidth || img.width;
			const height = img.naturalHeight || img.height;
			if (Math.min(width, height) < 128) {
				localPhotoWarning.value =
					'La imagen es pequeña y podría verse ligeramente borrosa.';
			}
			selectedImageEl.value = img;
			selectedImageDims.value = { width, height };
			selectedPreviewUrl.value = objectUrl;
			crop.value = { ...DEFAULT_AVATAR_CROP };
		} catch (err: any) {
			localPhotoError.value =
				err?.message || 'No se pudo procesar la imagen seleccionada.';
		} finally {
			isProcessingPhoto.value = false;
		}
	}

	async function handlePhotoSelected(event: Event) {
		const input = event.target as HTMLInputElement;
		await processSelectedFile(input.files?.[0]);
	}

	function onDropzoneDragOver(event: DragEvent) {
		if (isBusy.value) return;
		event.preventDefault();
		isFileDragOver.value = true;
	}

	function onDropzoneDragLeave() {
		isFileDragOver.value = false;
	}

	async function onDropzoneDrop(event: DragEvent) {
		event.preventDefault();
		isFileDragOver.value = false;
		if (isBusy.value) return;
		const file = event.dataTransfer?.files?.[0];
		if (file) {
			await processSelectedFile(file);
		}
	}

	function resetCrop() {
		crop.value = { ...DEFAULT_AVATAR_CROP };
	}

	function onPreviewPointerDown(event: PointerEvent) {
		const geo = cropGeometry.value;
		if (!selectedPreviewUrl.value || !geo || isBusy.value) return;
		const el = event.currentTarget as HTMLElement | null;
		const containerSize = el?.getBoundingClientRect().width || 224;
		isDragging.value = true;
		dragStart.value = {
			x: event.clientX,
			y: event.clientY,
			offsetX: crop.value.offsetX,
			offsetY: crop.value.offsetY,
			maxShiftPxX: (geo.maxShiftX / geo.cropSide) * containerSize,
			maxShiftPxY: (geo.maxShiftY / geo.cropSide) * containerSize,
		};
		el?.setPointerCapture?.(event.pointerId);
	}

	function onPreviewPointerMove(event: PointerEvent) {
		if (!isDragging.value) return;
		const dx = event.clientX - dragStart.value.x;
		const dy = event.clientY - dragStart.value.y;
		const nextOffsetX =
			dragStart.value.maxShiftPxX > 0.5
				? dragStart.value.offsetX + dx / dragStart.value.maxShiftPxX
				: 0;
		const nextOffsetY =
			dragStart.value.maxShiftPxY > 0.5
				? dragStart.value.offsetY + dy / dragStart.value.maxShiftPxY
				: 0;
		crop.value = clampAvatarCrop({
			...crop.value,
			offsetX: nextOffsetX,
			offsetY: nextOffsetY,
		});
	}

	function onPreviewPointerUp() {
		isDragging.value = false;
	}

	function onPreviewKeydown(event: KeyboardEvent) {
		if (!selectedPreviewUrl.value || isBusy.value) return;
		const panStep = 0.1;
		const zoomStep = 0.1;
		switch (event.key) {
			case 'ArrowLeft':
				event.preventDefault();
				crop.value = clampAvatarCrop({ ...crop.value, offsetX: crop.value.offsetX + panStep });
				break;
			case 'ArrowRight':
				event.preventDefault();
				crop.value = clampAvatarCrop({ ...crop.value, offsetX: crop.value.offsetX - panStep });
				break;
			case 'ArrowUp':
				event.preventDefault();
				crop.value = clampAvatarCrop({ ...crop.value, offsetY: crop.value.offsetY + panStep });
				break;
			case 'ArrowDown':
				event.preventDefault();
				crop.value = clampAvatarCrop({ ...crop.value, offsetY: crop.value.offsetY - panStep });
				break;
			case '+':
			case '=':
				event.preventDefault();
				crop.value = clampAvatarCrop({ ...crop.value, zoom: crop.value.zoom + zoomStep });
				break;
			case '-':
			case '_':
				event.preventDefault();
				crop.value = clampAvatarCrop({ ...crop.value, zoom: crop.value.zoom - zoomStep });
				break;
			case '0':
			case 'Home':
				event.preventDefault();
				resetCrop();
				break;
		}
	}

	async function handleSavePhoto() {
		if (!selectedImageEl.value || isBusy.value) return;
		localPhotoError.value = '';
		emit('clearPhotoError');
		isProcessingPhoto.value = true;
		try {
			const { file } = await renderOptimizedAvatarPhoto(selectedImageEl.value, crop.value);
			emit('uploadPhoto', file);
		} catch (err: any) {
			localPhotoError.value =
				err?.message || 'No se pudo optimizar la imagen seleccionada.';
		} finally {
			isProcessingPhoto.value = false;
		}
	}

	function confirmDeletePhoto() {
		if (isBusy.value) return;
		localPhotoError.value = '';
		emit('clearPhotoError');
		isConfirmingDelete.value = false;
		emit('deletePhoto');
	}

	// Copia local para editar sin guardar
	const localConfig = ref<AvatarConfig>({ ...DEFAULT_AVATAR });

	watch(
		() => props.initialConfig,
		(newVal) => {
			localConfig.value = {
				...DEFAULT_AVATAR,
				...newVal,
			};
		},
		{ immediate: true, deep: true },
	);

	const activeSlot = ref<keyof typeof AVATAR_CATALOG.slots>('head');

	const activeColors = computed(() => {
		const list = [];
		if (activeSlot.value === 'head') {
			list.push(colorsMetadata.find((c) => c.id === 'skin'));
			list.push(colorsMetadata.find((c) => c.id === 'hair'));
		} else if (activeSlot.value === 'body') {
			list.push(colorsMetadata.find((c) => c.id === 'clothes'));
		}
		list.push(colorsMetadata.find((c) => c.id === 'background'));
		return list.filter(Boolean) as (typeof colorsMetadata)[number][];
	});

	function getPreviewConfig(optId: string) {
		return {
			...localConfig.value,
			[activeSlot.value]: optId,
			background: 'transparent',
		};
	}

	const slotsMetadata = [
		{ id: 'head', name: 'Peinado', icon: 'ion:person' },
		{ id: 'body', name: 'Ropa', icon: 'ion:shirt' },
		{ id: 'glasses', name: 'Lentes', icon: 'ion:glasses' },
		{ id: 'cat', name: 'Mascota', icon: 'ion:paw' },
		{ id: 'item', name: 'Accesorio', icon: 'ion:gift' },
	] as const;

	const colorsMetadata = [
		{ id: 'skin', name: 'Piel', icon: 'ion:color-palette-outline' },
		{ id: 'hair', name: 'Cabello', icon: 'ion:sparkles-outline' },
		{ id: 'clothes', name: 'Ropa', icon: 'ion:color-fill-outline' },
		{ id: 'background', name: 'Fondo', icon: 'ion:image-outline' },
	] as const;

	function getOptionLabel(slot: string, id: string) {
		const key = `${slot}-${id}`;
		if (AVATAR_LABELS[key]) return AVATAR_LABELS[key];
		if (id === '000') return 'Ninguno';
		return `Opción ${parseInt(id, 10)}`;
	}

	function randomize() {
		const randomSlotId = (slotKey: keyof typeof AVATAR_CATALOG.slots) => {
			const list = AVATAR_CATALOG.slots[slotKey];
			return list[Math.floor(Math.random() * list.length)]!;
		};

		const randomColorValue = (colorKey: keyof typeof AVATAR_CATALOG.colors) => {
			const list = AVATAR_CATALOG.colors[colorKey];
			return list[Math.floor(Math.random() * list.length)]!;
		};

		const showCat = Math.random() > 0.5;

		localConfig.value = {
			head: randomSlotId('head'),
			body: randomSlotId('body'),
			glasses: randomSlotId('glasses'),
			item: !showCat ? randomSlotId('item') : '000',
			cat: showCat ? randomSlotId('cat') : '000',
			skin: localConfig.value.skin,
			hair: localConfig.value.hair,
			clothes: randomColorValue('clothes'),
			background: randomColorValue('background'),
		};
	}

	function handleSave() {
		emit('save', { ...localConfig.value });
		isOpen.value = false;
	}

	function handleClose() {
		if (isBusy.value) return;
		isOpen.value = false;
	}
</script>

<template>
	<Modal v-model="isOpen" title="¡Personaliza tu Avatar!" size="5xl">
		<div class="mb-4 flex w-fit flex-wrap gap-2 rounded-3xl border border-outline/10 bg-surface-container p-2">
			<button
				type="button"
				class="pill mb-0.5 px-4 py-1.5 text-xs font-bold uppercase"
				:class="
					activeTab === 'humation'
						? 'bg-primary text-white'
						: 'text-on-surface-variant hover:text-on-surface'
				"
				:aria-pressed="activeTab === 'humation'"
				:disabled="isBusy"
				@click="switchTab('humation')"
			>
				<Icon
					icon="ion:sparkles-outline"
					class="mr-1 inline animate-none align-text-bottom text-base"
				/>
				Avatar ilustrado
			</button>
			<button
				type="button"
				class="pill mr-0.5 mb-0.5 px-4 py-1.5 text-xs font-bold uppercase"
				:class="
					activeTab === 'photo'
						? 'bg-primary text-white'
						: 'text-on-surface-variant hover:text-on-surface'
				"
				:aria-pressed="activeTab === 'photo'"
				:disabled="isBusy"
				@click="switchTab('photo')"
			>
				<Icon
					icon="ion:camera-outline"
					class="mr-1 inline animate-none align-text-bottom text-base"
				/>
				Foto de perfil
			</button>
		</div>

		<div
			v-if="activeTab === 'photo'"
			class="grid grid-cols-1 gap-8 py-4 md:grid-cols-12"
			@dragover="onDropzoneDragOver"
			@dragleave="onDropzoneDragLeave"
			@drop="onDropzoneDrop"
		>
			<div class="flex flex-col items-center gap-4 md:col-span-5">
				<div
					v-if="selectedPreviewUrl"
					tabindex="0"
					role="application"
					aria-label="Área de encuadre de foto de perfil. Usa las flechas para mover, más o menos para zoom y 0 para centrar."
					class="relative size-56 touch-none overflow-hidden rounded-full border-4 border-outline bg-surface-container-high shadow-[4px_4px_0px_0px_var(--color-shadow)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
					:class="[
						canPan ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
						isFileDragOver ? 'border-dashed border-primary' : '',
					]"
					@pointerdown="onPreviewPointerDown"
					@pointermove="onPreviewPointerMove"
					@pointerup="onPreviewPointerUp"
					@pointercancel="onPreviewPointerUp"
					@keydown="onPreviewKeydown"
				>
					<img
						:src="selectedPreviewUrl"
						alt="Vista previa de foto de perfil"
						class="pointer-events-none select-none"
						:style="previewImageStyle"
						draggable="false"
					/>
					<div
						v-if="isBusy"
						class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-xs font-bold text-white"
					>
						<Icon icon="ion:sync-outline" class="animate-spin text-2xl" />
						<span>{{ savePhotoButtonLabel }}</span>
					</div>
				</div>
				<div
					v-else
					class="relative flex items-center justify-center rounded-full p-1 transition-colors"
					:class="isFileDragOver ? 'border-4 border-dashed border-primary bg-primary/10' : ''"
				>
					<UserAvatar
						:avatar="localConfig"
						:photo-url="currentPhotoUrl"
						size="2xl"
					/>
					<div
						v-if="isBusy"
						class="absolute inset-1 flex flex-col items-center justify-center gap-2 rounded-full bg-black/50 text-xs font-bold text-white"
					>
						<Icon icon="ion:sync-outline" class="animate-spin text-2xl" />
						<span>{{ isProcessingPhoto ? 'Optimizando...' : 'Procesando...' }}</span>
					</div>
				</div>

				<p v-if="selectedPreviewUrl" class="text-center text-xs text-on-surface-variant">
					Arrastra o usa las flechas del teclado para encuadrar (1:1).
				</p>
				<p v-else class="text-center text-xs text-on-surface-variant">
					También puedes arrastrar una imagen aquí.
				</p>
			</div>

			<div class="flex flex-col justify-center gap-4 md:col-span-7">
				<div>
					<h3 class="font-display text-lg font-bold text-on-surface">
						Sube tu foto de perfil
					</h3>
					<p class="mt-1 text-sm text-on-surface-variant">
						Formatos JPG, PNG o WEBP (máx. 15 MB). Se recortará a 512×512 px y se
						eliminarán los metadatos EXIF automáticamente.
					</p>
				</div>

				<div class="flex flex-wrap items-center gap-3">
					<input
						ref="photoFileInput"
						type="file"
						accept="image/jpeg,image/png,image/webp"
						class="sr-only"
						aria-label="Seleccionar foto de perfil"
						@change="handlePhotoSelected"
					/>
					<button
						type="button"
						class="btn btn--secondary uppercase"
						:disabled="isBusy"
						@click="photoFileInput?.click()"
					>
						<Icon icon="ion:image-outline" class="text-xl" />
						{{ selectedPreviewUrl ? 'Cambiar imagen' : 'Seleccionar imagen' }}
					</button>

					<template v-if="currentPhotoUrl">
						<button
							v-if="!isConfirmingDelete"
							type="button"
							class="btn btn--danger uppercase"
							:disabled="isBusy"
							@click="isConfirmingDelete = true"
						>
							<Icon icon="ion:trash-outline" class="text-xl" />
							Eliminar foto
						</button>
						<div
							v-else
							class="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger bg-danger/10 px-3 py-2"
						>
							<span class="text-xs font-bold text-danger">¿Eliminar foto actual?</span>
							<button
								type="button"
								class="btn btn--danger px-3 py-1 text-xs uppercase"
								:disabled="isBusy"
								@click="confirmDeletePhoto"
							>
								Sí, eliminar
							</button>
							<button
								type="button"
								class="btn btn--nothing px-3 py-1 text-xs uppercase"
								:disabled="isBusy"
								@click="isConfirmingDelete = false"
							>
								No
							</button>
						</div>
					</template>
				</div>

				<div
					v-if="selectedPreviewUrl"
					class="space-y-3 rounded-2xl border-2 border-outline bg-surface-container-high p-4"
				>
					<div class="flex items-center justify-between gap-2">
						<label for="avatar-zoom-range" class="text-xs font-bold uppercase text-on-surface">
							Zoom ({{ crop.zoom.toFixed(1) }}x)
						</label>
						<button
							type="button"
							class="text-xs font-semibold text-primary underline"
							:disabled="isBusy"
							@click="resetCrop"
						>
							Centrar
						</button>
					</div>
					<input
						id="avatar-zoom-range"
						v-model.number="crop.zoom"
						type="range"
						:min="AVATAR_MIN_ZOOM"
						:max="AVATAR_MAX_ZOOM"
						step="0.05"
						:disabled="isBusy"
						class="w-full accent-primary"
					/>
				</div>

				<div
					v-if="localPhotoWarning"
					class="rounded-xl border-2 border-brutalist-yellow bg-brutalist-yellow/15 p-3 text-sm font-medium text-on-surface"
				>
					{{ localPhotoWarning }}
				</div>

				<div
					v-if="displayedPhotoError"
					role="alert"
					class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
				>
					<div class="flex items-center gap-2">
						<Icon icon="ion:alert-circle-outline" class="shrink-0" width="20" height="20" />
						<span>{{ displayedPhotoError }}</span>
					</div>
				</div>
			</div>
		</div>

		<div v-else class="grid grid-cols-1 gap-8 py-4 md:grid-cols-12">
			<!-- Columna Izquierda: Vista Previa, Botón Aleatorio y aviso -->
			<div class="flex flex-col items-center justify-start gap-4 md:col-span-4">
				<HumationAvatar :config="localConfig" size="220" />

				<button type="button" class="btn mt-2 uppercase" @click="randomize">
					<Icon icon="ion:shuffle-outline" class="text-xl" />
					Aleatorio
				</button>

				<div v-if="currentPhotoUrl" class="w-full border-t border-outline/15 pt-4">
					<div
						class="flex items-start gap-2 rounded-xl border-2 border-brutalist-yellow bg-brutalist-yellow/15 p-3 text-left text-xs font-medium text-on-surface"
					>
						<Icon icon="ion:information-circle-outline" class="mt-0.5 shrink-0 text-base" />
						<span>
							Tu foto de perfil tiene prioridad. Los cambios aquí se guardarán como
							respaldo, o elimina tu foto en la pestaña
							<strong>Foto de perfil</strong> para mostrar tu avatar ilustrado.
						</span>
					</div>
				</div>
			</div>

			<!-- Columna Derecha: Controles de personalización -->
			<div class="flex flex-col gap-4 md:col-span-8">
					<!-- Pestañas de Slots (Cabeza, Cuerpo, Lentes, Mascota, Accesorio) -->
					<div class="flex flex-wrap gap-2">
						<button
							v-for="slot in slotsMetadata"
							:key="slot.id"
							type="button"
							class="pill flex items-center gap-1.5"
							:class="activeSlot === slot.id ? 'bg-primary text-white' : ''"
							@click="activeSlot = slot.id"
						>
							<Icon :icon="slot.icon" />
							{{ slot.name }}
						</button>
					</div>

					<!-- Selector de opciones de Partes -->
					<div class="max-h-80 overflow-y-auto rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-800">
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<button
								v-for="optId in AVATAR_CATALOG.slots[activeSlot]"
								:key="optId"
								type="button"
								class="flex items-center overflow-hidden rounded-2xl border-3 border-outline text-left shadow-[2px_2px_0px_0px_var(--color-shadow)] transition-transform duration-300 ease-in-out hover:-translate-y-0.5"
								:class="
									localConfig[activeSlot] === optId
										? 'bg-inverse-surface-container-low text-inverse-on-surface dark:border-white'
										: 'bg-surface-container-low text-on-surface'
								"
								@click="localConfig[activeSlot] = optId"
							>
								<div
									class="flex shrink-0 items-center justify-center overflow-hidden border-r-2 border-black bg-blue-100 dark:bg-zinc-800"
								>
									<HumationAvatar
										:config="getPreviewConfig(optId)"
										size="72"
										class="border-none! bg-transparent! shadow-none!"
									/>
								</div>

								<div class="flex min-w-0 flex-col p-3">
									<span class="text-xs leading-tight font-bold">{{
										getOptionLabel(activeSlot, optId)
									}}</span>
								</div>
							</button>
						</div>
					</div>

					<!-- Selector de opciones de Colores Relacionados (Debajo) -->
					<div v-if="activeColors.length > 0" class="flex flex-col gap-4">
						<div
							v-for="colorAttr in activeColors"
							:key="colorAttr.id"
							class="flex flex-col gap-2"
						>
							<span
								class="flex items-center gap-1.5 text-xs font-bold text-zinc-700 uppercase dark:text-zinc-300"
							>
								<Icon :icon="colorAttr.icon" />
								Color de {{ colorAttr.name }}
							</span>
							<div class="box border-3 bg-surface-container-high p-4">
								<div class="flex flex-wrap items-center justify-start gap-3">
									<button
										v-for="color in AVATAR_CATALOG.colors[colorAttr.id]"
										:key="color"
										type="button"
										class="relative flex h-10 w-10 items-center justify-center rounded-full border-3 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all hover:scale-105 active:scale-95"
										:style="{ backgroundColor: color }"
										@click="localConfig[colorAttr.id] = color"
									>
										<span
											v-if="
												localConfig[colorAttr.id].toLowerCase() ===
												color.toLowerCase()
											"
											class="absolute inset-0 m-auto h-3 w-3 rounded-full border-2 border-white"
											:style="{ backgroundColor: '#000000' }"
										/>
									</button>
								</div>
							</div>
						</div>
				</div>
			</div>
		</div>

		<!-- Acciones del Modal (Footer) -->
		<template #footer>
			<button
				type="button"
				class="btn btn--nothing uppercase"
				:disabled="isBusy"
				@click="handleClose"
			>
				Cancelar
			</button>
			<button
				v-if="activeTab === 'photo'"
				type="button"
				class="btn uppercase"
				:disabled="!selectedPreviewUrl || isBusy"
				@click="handleSavePhoto"
			>
				<Icon v-if="isBusy" icon="ion:sync-outline" class="animate-spin text-xl" />
				{{ savePhotoButtonLabel }}
			</button>
			<button v-else type="button" class="btn uppercase" @click="handleSave">Guardar</button>
		</template>
	</Modal>
</template>
