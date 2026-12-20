<script setup lang="ts">
	import { CAMPUS_LABELS, FAULT_CATEGORY_CONFIG } from '#imports';
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { FAULT_SUBJECTS } from '~/constants/subjects';
	import { CreateFaultSchema } from '~/schemas/reports.zod';
	import { useAuthStore } from '~/stores/auth';
	import { FaultCategory, ImpactLevel, ReportType, Role } from '~/types/domain.types';
	import type { ApiCreateReportResponse } from '~/types/reports.types';

	const isProcessing = ref(false);
	const processedFiles = ref<File[]>([]);
	const { $api } = useNuxtApp();
	const authStore = useAuthStore();
	const { headedDepartments, isMultiDepartmentHead } = useHeadedDepartments();

	const { values, errors, meta, defineField, handleSubmit, isSubmitting, resetField } = useForm({
		validationSchema: toTypedSchema(CreateFaultSchema),
		initialValues: {
			type: ReportType.FAULT,
			impact: ImpactLevel.LOW,
			category: undefined,
			subject: '',
			departmentId: undefined,
		},
	});

	const [category] = defineField('category');
	const [subject] = defineField('subject');
	const [sede] = defineField('sede');
	const [location] = defineField('location');
	const [description] = defineField('description');
	const [impact] = defineField('impact');
	const [evidenceUrls] = defineField('evidenceUrls');
	const [departmentId] = defineField('departmentId');

	watch(
		headedDepartments,
		(depts) => {
			if (authStore.userRole !== Role.DEPARTMENT_HEAD || depts.length === 0) return;
			if (departmentId.value && depts.some((d) => d.id === departmentId.value)) return;
			const memberDeptId = authStore.user?.department?.id;
			const fallbackId =
				memberDeptId && depts.some((d) => d.id === memberDeptId)
					? memberDeptId
					: depts[0]?.id;
			if (fallbackId) departmentId.value = fallbackId;
		},
		{ immediate: true },
	);

	const faultCategoryOptions = (Object.keys(FAULT_CATEGORY_CONFIG) as FaultCategory[])
		.filter((key) => key !== FaultCategory.OTHER)
		.map((key) => ({
			value: key,
			...FAULT_CATEGORY_CONFIG[key],
		}));

	const impactOptions = [
		{
			value: ImpactLevel.LOW,
			title: 'No afecta',
			desc: 'Problema estético o ruido leve, las actividades continúan normal.',
			color: '#10b981',
		},
		{
			value: ImpactLevel.MEDIUM,
			title: 'Afecta parcialmente',
			desc: 'Hay alternativas disponibles, pero el trabajo se ve limitado.',
			color: '#fbbf24',
		},
		{
			value: ImpactLevel.HIGH,
			title: 'Detiene la operación',
			desc: 'Las actividades no pueden continuar hasta que se resuelva.',
			color: '#ff6b6b',
		},
	];

	const OTHER_SENTINEL = '__other__';
	const MAX_IMAGES = 2;

	const previewUrl = ref<string | null>(null);

	const subjectRadio = ref('');
	const customSubjectText = ref('');

	const availableSubjects = computed(() => {
		if (!values.category) return [];
		return FAULT_SUBJECTS[values.category as FaultCategory] ?? [];
	});

	watch(subjectRadio, (val) => {
		if (val === OTHER_SENTINEL) {
			resetField('subject');
		} else {
			subject.value = val;
			customSubjectText.value = '';
		}
	});

	watch(customSubjectText, (val) => {
		if (subjectRadio.value === OTHER_SENTINEL) {
			subject.value = val;
		}
	});

	function selectCategory(selected: FaultCategory) {
		category.value = selected;
		resetField('subject');
		subjectRadio.value = '';
		customSubjectText.value = '';
	}

	const onSubmit = handleSubmit(async (values) => {
		try {
			// Step 1: Upload pictures to get server URLs
			const serverUrls = await uploadEvidence();

			// Step 2: Prepare the payload for creating report
			const reportPayload = {
				...values,
				evidenceUrls: serverUrls,
			};

			// Step 3: Create the report
			const report = await $api<ApiCreateReportResponse>('/reports/create', {
				method: 'POST',
				body: reportPayload,
			});

			// Step 4: Redirect to detail page depending on user role
			// ponytail: Map user role to its corresponding URL namespace prefix
			const roleMap: Record<Role, string> = {
				[Role.MEMBER]: 'member',
				[Role.DEPARTMENT_HEAD]: 'head',
				[Role.TECHNICIAN]: 'technician',
				[Role.MANAGER]: 'manager',
			};
			const role = authStore.user?.role;
			const prefix = role && roleMap[role] ? roleMap[role] : 'member';
			await navigateTo(`/${prefix}/reports/${report.id}`);
		} catch (e) {
			console.error('Error al enviar', e);
			alert(
				'Ocurrió un error al enviar el reporte. Por favor, verifica los datos e intenta de nuevo.',
			);
		}
	});

	function resizeImage(img: HTMLImageElement, maxWidth: number, quality: number): Promise<Blob> {
		return new Promise((resolve, reject) => {
			let { width, height } = img;
			if (width > maxWidth) {
				const ratio = maxWidth / width;
				width = maxWidth;
				height = Math.round(height * ratio);
			}
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext('2d');
			if (!ctx) {
				reject(new Error('No se pudo obtener el contexto del canvas'));
				return;
			}
			ctx.drawImage(img, 0, 0, width, height);
			canvas.toBlob(
				(blob) => {
					if (blob) {
						resolve(blob);
					} else {
						reject(new Error('No se pudo generar el blob de la imagen'));
					}
				},
				'image/jpeg',
				quality,
			);
		});
	}

	async function optimizeImage(file: File): Promise<Blob> {
		const threeMB = 3 * 1024 * 1024;
		const img = new Image();
		const objectUrl = URL.createObjectURL(file);

		await new Promise((resolve, reject) => {
			img.onload = resolve;
			img.onerror = () => reject(new Error('Error al cargar la imagen'));
			img.src = objectUrl;
		});

		URL.revokeObjectURL(objectUrl);

		let blob: Blob;
		if (file.size > threeMB) {
			// Phase 1: 1600px max width @ 70% quality
			blob = await resizeImage(img, 1600, 0.7);

			// Phase 2: If still > 3 MB, resize to 1200px max width @ 50% quality
			if (blob.size > threeMB) {
				blob = await resizeImage(img, 1200, 0.5);
			}

			// Phase 3: In extreme case if it is still > 3 MB, scale to 800px max width @ 40% quality
			if (blob.size > threeMB) {
				blob = await resizeImage(img, 800, 0.4);
			}
		} else {
			// Phase 4: Light optimization at 80% quality
			blob = await resizeImage(img, img.width, 0.8);
		}

		return blob;
	}

	async function uploadEvidence(): Promise<string[]> {
		if (processedFiles.value.length === 0) return [];

		const formData = new FormData();
		processedFiles.value.forEach((file) => {
			formData.append('files', file);
		});

		const res = await $api<{ message: string; urls: string[] }>('/upload', {
			method: 'POST',
			body: formData,
		});

		return res.urls;
	}

	async function handleFileChange(event: Event) {
		const target = event.target as HTMLInputElement;
		if (!target.files?.length) return;

		isProcessing.value = true;

		const files = Array.from(target.files);

		const currentCount = processedFiles.value.length;
		if (currentCount + files.length > MAX_IMAGES) {
			alert(`Máximo ${MAX_IMAGES} fotos permitidas`);
			isProcessing.value = false;
			target.value = '';
			return;
		}

		try {
			for (const file of files) {
				const blob = await optimizeImage(file);

				// Enforce 2MB maximum limit on the optimized image
				const twoMB = 2 * 1024 * 1024;
				if (blob.size > twoMB) {
					alert(
						`La imagen "${file.name}" supera el límite de 2 MB incluso después de optimizarla.`,
					);
					continue;
				}

				const newName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
				const optimizedFile = new File([blob], newName, { type: 'image/jpeg' });

				processedFiles.value.push(optimizedFile);

				// Create preview URL (local object URL)
				const localUrl = URL.createObjectURL(blob);
				evidenceUrls.value = [...(evidenceUrls.value || []), localUrl];
			}
		} catch (err) {
			console.error(err);
			alert('Error al procesar una imagen. Intenta con otra.');
		} finally {
			isProcessing.value = false;
			target.value = '';
		}
	}

	function removeImage(index: number) {
		const updatedUrls = [...(evidenceUrls.value || [])];
		const urlToRemove = updatedUrls[index];

		if (urlToRemove && urlToRemove.startsWith('blob:')) {
			URL.revokeObjectURL(urlToRemove);
		}

		updatedUrls.splice(index, 1);
		evidenceUrls.value = updatedUrls;

		processedFiles.value.splice(index, 1);
	}

	function openPreview(url: string) {
		previewUrl.value = url;
	}

	function closePreview() {
		previewUrl.value = null;
	}
</script>

<template>
	<header class="page-header">
		<img
			class="page-header__bg"
			src="~/assets/images/header-new-fault.webp"
			alt=""
			aria-hidden="true"
		/>
		<div class="page-header__overlay"></div>
		<div class="page-header__content">
			<h1 class="page-header__title">Reportar una Falla</h1>
		</div>
	</header>
	<form @submit="onSubmit">
		<fieldset :disabled="isSubmitting || isProcessing">
			<legend class="text-body-bold">Tipo de falla<span class="text-danger">*</span></legend>
			<span v-if="errors.category" class="input-error mb-2 block">{{
				errors.category
			}}</span>
			<div class="fault-type-grid">
				<button
					v-for="option in faultCategoryOptions"
					:key="option.value"
					type="button"
					:class="[
						'fault-type-card',
						{ 'fault-type-card--active': category === option.value },
					]"
					:style="
						category === option.value
							? { backgroundColor: option.color, color: option.textColor }
							: {}
					"
					@click="selectCategory(option.value)"
				>
					<Icon :icon="option.icon" width="28px" height="28px" />
					<span>{{ option.label }}</span>
				</button>
			</div>

			<Transition name="slide-down">
				<div v-if="category" class="subcategory-section">
					<p class="input-label">Asunto<span>*</span></p>
					<div class="radio-group">
						<label
							v-for="sub in availableSubjects"
							:key="sub"
							:class="[
								'radio-option',
								{ 'radio-option--active': subjectRadio === sub },
							]"
						>
							<input
								v-model="subjectRadio"
								type="radio"
								name="subject"
								:value="sub"
								class="sr-only"
							/>
							<span class="radio-dot"></span>
							{{ sub }}
						</label>
						<label
							:class="[
								'radio-option',
								{ 'radio-option--active': subjectRadio === OTHER_SENTINEL },
							]"
						>
							<input
								v-model="subjectRadio"
								type="radio"
								name="subject"
								:value="OTHER_SENTINEL"
								class="sr-only"
							/>
							<span class="radio-dot"></span>
							Otro
						</label>
					</div>
					<Transition name="slide-down">
						<div
							v-if="subjectRadio === OTHER_SENTINEL"
							class="input-group mt-3 mb-0"
						>
							<div :class="['input-box', { 'input-box--error': errors.subject }]">
								<span class="input-icon">
									<Icon
										icon="ion:create-outline"
										class="text-on-surface-variant"
										width="24px"
										height="24px"
									/>
								</span>
								<input
									v-model="customSubjectText"
									type="text"
									class="input-field"
									placeholder="Describe brevemente el asunto de la falla..."
									autofocus
								/>
							</div>
						</div>
					</Transition>
					<span v-if="errors.subject" class="input-error">{{
						errors.subject
					}}</span>
				</div>
			</Transition>
		</fieldset>
		<fieldset :disabled="isSubmitting || isProcessing">
			<legend class="text-body-bold">Detalles<span class="text-danger">*</span></legend>
			<textarea
				v-model="description"
				name="description"
				id="description"
				:class="['textarea', 'min-h-35', { 'textarea--error': errors.description }]"
				placeholder="Describe el problema"
			></textarea>
			<span v-if="errors.description" class="input-error mt-1 block">{{
				errors.description
			}}</span>
		</fieldset>
		<fieldset v-if="isMultiDepartmentHead" :disabled="isSubmitting || isProcessing">
			<legend class="text-body-bold">Área</legend>
			<label for="fault-department" class="input-label block">
				Departamento o laboratorio<span>*</span>
			</label>
			<select
				v-model="departmentId"
				name="departmentId"
				id="fault-department"
				class="select mb-2 w-full"
			>
				<option v-for="dept in headedDepartments" :key="dept.id" :value="dept.id">
					{{ dept.name }}
				</option>
			</select>
		</fieldset>
		<fieldset :disabled="isSubmitting || isProcessing">
			<legend class="text-body-bold">Ubicación</legend>
			<label for="sede" class="input-label block">Sede<span>*</span></label>
			<select
				v-model="sede"
				name="sede"
				id="sede"
				:class="['select mb-6', { 'select--error': errors.sede }]"
			>
				<option :value="undefined" disabled>Selecciona una sede...</option>
				<option v-for="(label, key) in CAMPUS_LABELS" :key="key" :value="key">
					{{ label }}
				</option>
			</select>
			<span v-if="errors.sede" class="input-error mb-4 block">{{ errors.sede }}</span>
			<div class="input-group">
				<label for="location" class="input-label">Edificio / Aula<span>*</span></label>
				<div :class="['input-box', { 'input-box--error': errors.location }]">
					<span class="input-icon">
						<Icon
							icon="ion:business-outline"
							class="text-on-surface-variant"
							width="24px"
							height="24px"
						/>
					</span>
					<input
						v-model="location"
						type="text"
						name="location"
						id="location"
						class="input-field"
						placeholder="(EJ. C4), (EJ. Edificio C, aula 4)"
					/>
				</div>
				<span v-if="errors.location" class="input-error">{{ errors.location }}</span>
			</div>
		</fieldset>
		<fieldset :disabled="isSubmitting || isProcessing">
			<legend class="text-body-bold">Evidencia (Opcional)</legend>
			<p class="mt-1 mb-3 text-sm text-on-surface-variant">
				Adjunta hasta {{ MAX_IMAGES }} fotos del problema.
			</p>
			<div v-if="evidenceUrls?.length" class="evidence-grid">
				<div v-for="(url, i) in evidenceUrls" :key="url" class="evidence-item">
					<img
						:src="url"
						alt="Evidencia"
						class="evidence-img"
						@click="openPreview(url)"
					/>
					<button
						type="button"
						class="evidence-remove"
						:disabled="isSubmitting || isProcessing"
						@click="removeImage(i)"
						aria-label="Eliminar imagen"
					>
						<Icon icon="ion:close" width="14px" height="14px" />
					</button>
				</div>
				<label
					v-if="(evidenceUrls?.length || 0) < MAX_IMAGES"
					:class="['evidence-add', { 'cursor-not-allowed opacity-50': isProcessing }]"
					:aria-disabled="isProcessing"
				>
					<input
						type="file"
						accept="image/*"
						class="sr-only"
						multiple
						:disabled="isSubmitting || isProcessing"
						@change="handleFileChange"
					/>
					<template v-if="isProcessing">
						<Icon
							icon="ion:sync-outline"
							class="animate-spin text-primary"
							width="24px"
							height="24px"
						/>
					</template>
					<template v-else>
						<Icon icon="ion:add" width="24px" height="24px" />
					</template>
				</label>
			</div>
			<label v-else-if="isProcessing" class="evidence-empty cursor-not-allowed opacity-75">
				<Icon
					icon="ion:sync-outline"
					width="32px"
					height="32px"
					class="animate-spin text-primary"
				/>
				<span class="text-sm font-medium">Optimizando imagen...</span>
				<span class="text-xs text-on-surface-variant">Por favor espera</span>
			</label>
			<label v-else class="evidence-empty">
				<input
					type="file"
					accept="image/*"
					class="sr-only"
					multiple
					:disabled="isSubmitting"
					@change="handleFileChange"
				/>
				<Icon
					icon="ion:camera-outline"
					width="32px"
					height="32px"
					class="text-on-surface-variant"
				/>
				<span class="text-sm font-medium">Agregar fotos</span>
				<span class="text-xs text-on-surface-variant"> máx. {{ MAX_IMAGES }}</span>
			</label>
		</fieldset>
		<fieldset :disabled="isSubmitting || isProcessing">
			<legend class="text-body-bold">Impacto<span class="text-danger">*</span></legend>
			<p class="mt-1 mb-3 text-sm text-on-surface-variant">
				¿Esta falla impide las actividades normales?
			</p>
			<div class="impact-group">
				<label
					v-for="option in impactOptions"
					:key="option.value"
					:class="['impact-option', { 'impact-option--active': impact === option.value }]"
					:style="impact === option.value ? { borderColor: option.color } : {}"
				>
					<input
						v-model="impact"
						type="radio"
						name="impact"
						:value="option.value"
						class="sr-only"
					/>
					<span
						class="impact-indicator"
						:style="{ backgroundColor: option.color }"
					></span>
					<span class="impact-content">
						<span class="impact-title">{{ option.title }}</span>
						<span class="impact-desc">{{ option.desc }}</span>
					</span>
					<Icon
						v-if="impact === option.value"
						icon="ion:checkmark-circle"
						class="impact-check ml-auto shrink-0"
						:style="{ color: option.color }"
						width="22px"
						height="22px"
					/>
				</label>
			</div>
		</fieldset>
		<button
			type="submit"
			:disabled="!meta.valid || isSubmitting || isProcessing"
			:class="['btn', { 'btn--disabled': !meta.valid || isSubmitting || isProcessing }]"
		>
			<template v-if="isSubmitting">
				Enviando...
				<Icon
					icon="ion:sync-outline"
					class="ml-2 animate-spin"
					width="24px"
					height="24px"
				/>
			</template>
			<template v-else>
				Finalizar y Reportar
				<Icon icon="ion:send" width="24px" height="24px" />
			</template>
		</button>
	</form>

	<Teleport to="body">
		<Transition name="fade">
			<div v-if="previewUrl" class="preview-overlay" @click.self="closePreview">
				<button
					class="preview-close btn btn--square"
					type="button"
					aria-label="Cerrar"
					@click="closePreview"
				>
					<Icon icon="ion:close" width="20px" height="20px" />
				</button>
				<img :src="previewUrl" alt="Vista previa" class="preview-img" />
			</div>
		</Transition>
	</Teleport>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.page-header {
		@apply relative mx-auto mb-6 max-w-2xl overflow-hidden rounded-2xl;
	}
	.page-header__bg {
		@apply block h-48 w-full object-cover;
	}
	.page-header__overlay {
		@apply absolute inset-0;
		background: linear-gradient(to top, rgba(0, 0, 0, 0.72) 0%, transparent 65%);
	}
	.page-header__content {
		@apply absolute right-0 bottom-0 left-0 w-full p-5;
	}
	.page-header__title {
		@apply text-center text-4xl font-extrabold text-white drop-shadow-md;
	}

	form {
		@apply mx-auto flex max-w-2xl flex-col justify-end gap-4;
	}
	form button[type='submit'] {
		@apply ml-auto;
	}
	fieldset {
		@apply w-full rounded-xl bg-surface-container p-4;
	}

	.fault-type-grid {
		@apply mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5;
	}
	.fault-type-card {
		@apply flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-outline bg-surface-container-high px-2 py-3 text-on-surface transition-all duration-100 ease-out select-none active:translate-x-0.5 active:translate-y-0.5 active:shadow-none;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);

		span {
			@apply font-sans text-xs font-semibold;
		}
	}
	.fault-type-card--active {
		@apply active:translate-x-0.5 active:translate-y-0.5;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}

	.subcategory-section {
		@apply mt-4;
	}

	.radio-group {
		@apply mt-2 flex flex-col gap-2;
	}
	.radio-option {
		@apply flex cursor-pointer items-center gap-2.5 font-sans text-sm font-medium text-on-surface select-none;
	}
	.radio-dot {
		@apply size-4 shrink-0 rounded-full border-2 border-outline transition-all duration-100;
	}
	.radio-option--active .radio-dot {
		@apply border-[5px] border-primary;
	}
	.radio-option--active {
		@apply font-bold;
	}

	.impact-group {
		@apply flex flex-col gap-2;
	}
	.impact-option {
		@apply flex cursor-pointer items-center gap-3 rounded-xl border-2 border-outline bg-surface-container-high p-3 transition-all duration-100 select-none;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}
	.impact-option--active {
		@apply border-outline bg-surface-field-focus;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}
	.impact-option--active .impact-title {
		@apply font-bold;
	}
	.impact-indicator {
		@apply size-3 shrink-0 rounded-full;
	}
	.impact-content {
		@apply flex flex-col gap-0.5;
	}
	.impact-title {
		@apply font-sans text-sm font-medium text-on-surface;
	}
	.impact-desc {
		@apply font-sans text-xs text-on-surface-variant;
	}

	.select--error {
		@apply border-danger;
	}
	.textarea--error {
		@apply border-danger;
	}

	.evidence-grid {
		@apply flex flex-wrap gap-2;
	}
	.evidence-item {
		@apply relative size-24 overflow-hidden rounded-xl border-2 border-outline;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);
	}
	.evidence-img {
		@apply size-full cursor-zoom-in object-cover;
	}
	.evidence-remove {
		@apply absolute top-1 right-1 flex size-5 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80;
	}
	.evidence-add {
		@apply flex size-24 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-outline text-on-surface transition-colors hover:bg-surface-field-focus;
	}
	.evidence-empty {
		@apply flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-outline py-8 text-on-surface transition-colors hover:bg-surface-field-focus;
	}

	.preview-overlay {
		@apply fixed inset-0 z-300 flex items-center justify-center bg-surface-container-high/30 p-4 backdrop-blur-sm;
	}
	.preview-img {
		@apply max-h-full max-w-full rounded-xl border-2 border-outline object-contain shadow-[4px_4px_0px_0px_var(--color-shadow)];
		max-height: 90dvh;
	}
	.preview-close {
		@apply absolute top-4 right-4 bg-surface-container-high text-on-surface;
	}

	.fade-enter-active,
	.fade-leave-active {
		transition: opacity 0.15s ease;
	}
	.fade-enter-from,
	.fade-leave-to {
		opacity: 0;
	}

	.slide-down-enter-active,
	.slide-down-leave-active {
		transition: all 0.2s ease-out;
		overflow: hidden;
	}
	.slide-down-enter-from,
	.slide-down-leave-to {
		opacity: 0;
		transform: translateY(-6px);
	}
</style>
