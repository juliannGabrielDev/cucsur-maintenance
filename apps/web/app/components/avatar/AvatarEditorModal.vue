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
	}>();

	const activeTab = ref<'humation' | 'photo'>('humation');
	const photoFileInput = ref<HTMLInputElement | null>(null);
	const selectedFile = ref<File | null>(null);
	const selectedPreviewUrl = ref<string | null>(null);
	const selectedImageEl = ref<HTMLImageElement | null>(null);
	const crop = ref<AvatarCrop>({ ...DEFAULT_AVATAR_CROP });
	const localPhotoError = ref('');
	const localPhotoWarning = ref('');
	const isProcessingPhoto = ref(false);
	const isDragging = ref(false);
	const dragStart = ref({ x: 0, y: 0, offsetX: 0, offsetY: 0 });

	const previewTransformStyle = computed(() => ({
		transform: `scale(${crop.value.zoom}) translate(${crop.value.offsetX * 50}%, ${crop.value.offsetY * 50}%)`,
		transformOrigin: 'center center',
	}));

	const displayedPhotoError = computed(() => localPhotoError.value || props.photoError || '');

	function clearSelectedPhoto() {
		if (selectedPreviewUrl.value) {
			URL.revokeObjectURL(selectedPreviewUrl.value);
		}
		selectedPreviewUrl.value = null;
		selectedImageEl.value = null;
		selectedFile.value = null;
		localPhotoError.value = '';
		localPhotoWarning.value = '';
		crop.value = { ...DEFAULT_AVATAR_CROP };
		if (photoFileInput.value) {
			photoFileInput.value.value = '';
		}
	}

	watch(isOpen, (open) => {
		if (open) {
			activeTab.value = props.currentPhotoUrl ? 'photo' : 'humation';
			localPhotoError.value = '';
			localPhotoWarning.value = '';
		} else {
			clearSelectedPhoto();
		}
	});

	onBeforeUnmount(() => {
		clearSelectedPhoto();
	});

	async function handlePhotoSelected(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		clearSelectedPhoto();

		const validationError = validateAvatarPhotoFile(file);
		if (validationError) {
			localPhotoError.value = validationError;
			if (photoFileInput.value) photoFileInput.value.value = '';
			return;
		}

		isProcessingPhoto.value = true;
		try {
			const { img, objectUrl } = await loadImageFromFile(file);
			const naturalMin = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
			if (naturalMin < 128) {
				localPhotoWarning.value =
					'La imagen es pequeña y podría verse ligeramente borrosa.';
			}
			selectedFile.value = file;
			selectedImageEl.value = img;
			selectedPreviewUrl.value = objectUrl;
			crop.value = { ...DEFAULT_AVATAR_CROP };
		} catch (err: any) {
			localPhotoError.value =
				err?.message || 'No se pudo procesar la imagen seleccionada.';
		} finally {
			isProcessingPhoto.value = false;
		}
	}

	function resetCrop() {
		crop.value = { ...DEFAULT_AVATAR_CROP };
	}

	function onPreviewPointerDown(event: PointerEvent) {
		if (!selectedPreviewUrl.value) return;
		isDragging.value = true;
		dragStart.value = {
			x: event.clientX,
			y: event.clientY,
			offsetX: crop.value.offsetX,
			offsetY: crop.value.offsetY,
		};
		(event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
	}

	function onPreviewPointerMove(event: PointerEvent) {
		if (!isDragging.value) return;
		const dx = (event.clientX - dragStart.value.x) / 110;
		const dy = (event.clientY - dragStart.value.y) / 110;
		crop.value = {
			...crop.value,
			offsetX: Math.min(Math.max(dragStart.value.offsetX + dx, -1), 1),
			offsetY: Math.min(Math.max(dragStart.value.offsetY + dy, -1), 1),
		};
	}

	function onPreviewPointerUp() {
		isDragging.value = false;
	}

	async function handleSavePhoto() {
		if (!selectedImageEl.value || isProcessingPhoto.value || props.isPhotoSaving) return;
		localPhotoError.value = '';
		isProcessingPhoto.value = true;
		try {
			const { file } = await renderOptimizedAvatarPhoto(selectedImageEl.value, {
				zoom: crop.value.zoom,
				offsetX: -crop.value.offsetX,
				offsetY: -crop.value.offsetY,
			});
			emit('uploadPhoto', file);
		} catch (err: any) {
			localPhotoError.value =
				err?.message || 'No se pudo optimizar la imagen seleccionada.';
		} finally {
			isProcessingPhoto.value = false;
		}
	}

	function handleDeletePhoto() {
		if (props.isPhotoSaving) return;
		localPhotoError.value = '';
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

	// Sub-pestaña para partes: 'head' | 'body' | 'glasses' | 'cat' | 'item'
	const activeSlot = ref<keyof typeof AVATAR_CATALOG.slots>('head');

	// Colores activos que cambian dependiendo de la parte seleccionada
	const activeColors = computed(() => {
		const list = [];
		if (activeSlot.value === 'head') {
			list.push(colorsMetadata.find((c) => c.id === 'skin'));
			list.push(colorsMetadata.find((c) => c.id === 'hair'));
		} else if (activeSlot.value === 'body') {
			list.push(colorsMetadata.find((c) => c.id === 'clothes'));
		}
		// Siempre permitir cambiar el fondo
		list.push(colorsMetadata.find((c) => c.id === 'background'));
		return list.filter(Boolean) as (typeof colorsMetadata)[number][];
	});

	// Obtiene la configuración de previsualización para una opción de parte específica sin tocar el estado reactivo principal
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

	// Obtener etiqueta legible de las opciones de partes
	function getOptionLabel(slot: string, id: string) {
		const key = `${slot}-${id}`;
		if (AVATAR_LABELS[key]) return AVATAR_LABELS[key];
		if (id === '000') return 'Ninguno';
		return `Opción ${parseInt(id, 10)}`;
	}

	// Randomizar avatar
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
		isOpen.value = false;
	}
</script>

<template>
	<Modal v-model="isOpen" title="¡Personaliza tu Avatar!" size="5xl">
		<div class="mb-4 flex flex-wrap gap-2">
			<button
				type="button"
				class="pill flex items-center gap-1.5"
				:class="activeTab === 'humation' ? 'bg-primary text-white' : ''"
				:aria-pressed="activeTab === 'humation'"
				@click="activeTab = 'humation'"
			>
				<Icon icon="ion:sparkles-outline" />
				Avatar ilustrado
			</button>
			<button
				type="button"
				class="pill flex items-center gap-1.5"
				:class="activeTab === 'photo' ? 'bg-primary text-white' : ''"
				:aria-pressed="activeTab === 'photo'"
				@click="activeTab = 'photo'"
			>
				<Icon icon="ion:camera-outline" />
				Foto de perfil
			</button>
		</div>

		<div v-if="activeTab === 'photo'" class="grid grid-cols-1 gap-8 py-4 md:grid-cols-12">
			<div class="flex flex-col items-center gap-4 md:col-span-5">
				<div
					v-if="selectedPreviewUrl"
					class="relative size-56 cursor-grab touch-none overflow-hidden rounded-full border-4 border-outline bg-surface-container-high shadow-[4px_4px_0px_0px_var(--color-shadow)] active:cursor-grabbing"
					@pointerdown="onPreviewPointerDown"
					@pointermove="onPreviewPointerMove"
					@pointerup="onPreviewPointerUp"
					@pointercancel="onPreviewPointerUp"
				>
					<img
						:src="selectedPreviewUrl"
						alt="Vista previa de foto de perfil"
						class="pointer-events-none size-full select-none object-cover"
						:style="previewTransformStyle"
						draggable="false"
					/>
				</div>
				<UserAvatar
					v-else
					:avatar="localConfig"
					:photo-url="currentPhotoUrl"
					size="2xl"
				/>

				<p v-if="selectedPreviewUrl" class="text-center text-xs text-on-surface-variant">
					Arrastra la imagen o ajusta el zoom para encuadrar tu foto (1:1).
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
						:disabled="isProcessingPhoto || isPhotoSaving"
						@click="photoFileInput?.click()"
					>
						<Icon icon="ion:image-outline" class="text-xl" />
						{{ selectedPreviewUrl ? 'Cambiar imagen' : 'Seleccionar imagen' }}
					</button>

					<button
						v-if="currentPhotoUrl"
						type="button"
						class="btn btn--danger uppercase"
						:disabled="isProcessingPhoto || isPhotoSaving"
						@click="handleDeletePhoto"
					>
						<Icon icon="ion:trash-outline" class="text-xl" />
						Eliminar foto
					</button>
				</div>

				<div v-if="selectedPreviewUrl" class="space-y-3 rounded-2xl border-2 border-outline bg-surface-container-high p-4">
					<div class="flex items-center justify-between gap-2">
						<label for="avatar-zoom-range" class="text-xs font-bold uppercase text-on-surface">
							Zoom ({{ crop.zoom.toFixed(1) }}x)
						</label>
						<button
							type="button"
							class="text-xs font-semibold text-primary underline"
							@click="resetCrop"
						>
							Centrar
						</button>
					</div>
					<input
						id="avatar-zoom-range"
						v-model.number="crop.zoom"
						type="range"
						min="1"
						max="2.5"
						step="0.05"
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
						<Icon icon="ion:alert-circle-outline" width="20" height="20" />
						<span>{{ displayedPhotoError }}</span>
					</div>
				</div>
			</div>
		</div>

		<div v-else class="grid grid-cols-1 gap-8 py-4 md:grid-cols-12">
			<!-- Columna Izquierda: Vista Previa y Botón Aleatorio -->
			<div class="flex flex-col items-center justify-start gap-4 md:col-span-4">
				<HumationAvatar :config="localConfig" size="220" />

				<button type="button" class="btn mt-2 uppercase" @click="randomize">
					<Icon icon="ion:shuffle-outline" class="text-xl" />
					Aleatorio
				</button>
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
							<!-- Mini avatar render para previsualización real del elemento -->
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
				:disabled="isPhotoSaving || isProcessingPhoto"
				@click="handleClose"
			>
				Cancelar
			</button>
			<button
				v-if="activeTab === 'photo'"
				type="button"
				class="btn uppercase"
				:disabled="!selectedPreviewUrl || isProcessingPhoto || isPhotoSaving"
				@click="handleSavePhoto"
			>
				{{ isPhotoSaving || isProcessingPhoto ? 'Guardando...' : 'Guardar foto' }}
			</button>
			<button v-else type="button" class="btn uppercase" @click="handleSave">Guardar</button>
		</template>
	</Modal>
</template>
