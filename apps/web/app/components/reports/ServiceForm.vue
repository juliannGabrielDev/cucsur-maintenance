<script setup lang="ts">
	import { CAMPUS_LABELS, SERVICE_CATEGORY_CONFIG } from '#imports';
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { SERVICE_SUBJECTS } from '~/constants/subjects';
	import { CreateServiceSchema } from '~/schemas/reports.zod';
	import { useAuthStore } from '~/stores/auth';
	import { ReportType, Role, ServiceCategory } from '~/types/domain.types';
	import type { ApiCreateReportResponse } from '~/types/reports.types';
	import { ROLE_ROUTE_MAP } from '~/utils/labels';
	import { getReportSubmitErrorMessage } from '~/utils/report-submit-error';

	const OTHER_MATERIAL_OPTION = 'Otros materiales';

	const submitError = ref('');
	const isSending = ref(false);
	const isSubmitted = ref(false);
	const customSubjectText = ref('');

	const { $api } = useNuxtApp();
	const authStore = useAuthStore();
	const { showToast } = useToast();
	const {
		headedDepartments,
		isMultiDepartmentHead,
		error: departmentsError,
		refresh: refreshDepartments,
	} = useHeadedDepartments();

	const { values, errors, defineField, handleSubmit, isSubmitting, resetField } = useForm({
		validationSchema: toTypedSchema(CreateServiceSchema),
		initialValues: {
			type: ReportType.SERVICE_REQUEST,
			category: undefined,
			subject: '',
			departmentId: undefined,
		},
	});

	const [category] = defineField('category');
	const [subject] = defineField('subject');
	const [sede] = defineField('sede');
	const [location] = defineField('location');
	const [description, descriptionAttrs] = defineField('description');
	const [departmentId] = defineField('departmentId');

	const firstCategoryBtnRef = ref<HTMLButtonElement | null>(null);
	const firstSubjectRadioRef = ref<HTMLInputElement | null>(null);
	const customSubjectInputRef = ref<HTMLInputElement | null>(null);
	const descriptionRef = ref<HTMLTextAreaElement | null>(null);
	const departmentRef = ref<HTMLSelectElement | null>(null);
	const sedeRef = ref<HTMLSelectElement | null>(null);
	const locationRef = ref<HTMLInputElement | null>(null);

	const setFirstCategoryBtnRef = (el: unknown, index: number) => {
		if (index === 0) firstCategoryBtnRef.value = el as HTMLButtonElement | null;
	};
	const setFirstSubjectRadioRef = (el: unknown, index: number) => {
		if (index === 0) firstSubjectRadioRef.value = el as HTMLInputElement | null;
	};

	const isDepartmentHead = computed(() => authStore.userRole === Role.DEPARTMENT_HEAD);

	watch(
		headedDepartments,
		(depts) => {
			if (!isDepartmentHead.value || depts.length === 0) return;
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

	const serviceCategoryOptions = (Object.keys(SERVICE_CATEGORY_CONFIG) as ServiceCategory[]).map(
		(key) => ({
			value: key,
			...SERVICE_CATEGORY_CONFIG[key],
		}),
	);

	const subjectRadio = ref('');

	const availableSubjects = computed(() => {
		if (!values.category) return [];
		return SERVICE_SUBJECTS[values.category as ServiceCategory] ?? [];
	});

	const isDirty = computed(() => {
		if (isSubmitted.value) return false;
		return Boolean(
			category.value ||
				subject.value?.trim() ||
				customSubjectText.value.trim() ||
				description.value?.trim() ||
				sede.value ||
				location.value?.trim(),
		);
	});

	function handleBeforeUnload(event: BeforeUnloadEvent) {
		if (!isDirty.value) return;
		event.preventDefault();
		event.returnValue = '';
	}

	onMounted(() => {
		window.addEventListener('beforeunload', handleBeforeUnload);
	});

	onBeforeUnmount(() => {
		window.removeEventListener('beforeunload', handleBeforeUnload);
	});

	onBeforeRouteLeave(() => {
		if (!isDirty.value) return true;
		return window.confirm('Tienes cambios sin guardar. ¿Seguro que quieres salir?');
	});

	watch([category, subject, sede, location, description, departmentId], () => {
		if (submitError.value) submitError.value = '';
	});

	watch(subjectRadio, async (val) => {
		if (val === OTHER_MATERIAL_OPTION) {
			resetField('subject');
			await nextTick();
			customSubjectInputRef.value?.focus();
		} else {
			subject.value = val;
			customSubjectText.value = '';
		}
	});

	watch(customSubjectText, (val) => {
		if (subjectRadio.value === OTHER_MATERIAL_OPTION) {
			subject.value = val;
		}
	});

	function selectCategory(selected: ServiceCategory) {
		category.value = selected;
		resetField('subject');
		subjectRadio.value = '';
		customSubjectText.value = '';
	}

	function focusFirstInvalid(invalidErrors: Record<string, string | undefined>) {
		if (invalidErrors.category) {
			firstCategoryBtnRef.value?.focus();
		} else if (invalidErrors.subject) {
			if (subjectRadio.value === OTHER_MATERIAL_OPTION) {
				customSubjectInputRef.value?.focus();
			} else {
				firstSubjectRadioRef.value?.focus();
			}
		} else if (invalidErrors.description) {
			descriptionRef.value?.focus();
		} else if (invalidErrors.departmentId) {
			departmentRef.value?.focus();
		} else if (invalidErrors.sede) {
			sedeRef.value?.focus();
		} else if (invalidErrors.location) {
			locationRef.value?.focus();
		}
	}

	const onSubmit = handleSubmit(
		async (formValues) => {
			if (isSending.value) return;
			submitError.value = '';
			isSending.value = true;
			try {
				const report = await $api<ApiCreateReportResponse>('/reports/create', {
					method: 'POST',
					body: formValues,
				});

				isSubmitted.value = true;
				showToast('Solicitud de servicio enviada correctamente.');

				const role = authStore.user?.role;
				const prefix = (role && ROLE_ROUTE_MAP[role]) || 'member';
				await navigateTo(`/${prefix}/reports/${report.id}`);
			} catch (e) {
				console.error('Error al enviar', e);
				submitError.value = getReportSubmitErrorMessage(e, 'service');
			} finally {
				isSending.value = false;
			}
		},
		async ({ errors: invalidErrors }) => {
			await nextTick();
			focusFirstInvalid(invalidErrors);
		},
	);
</script>

<template>
	<header class="page-header">
		<img
			class="page-header__bg"
			src="~/assets/images/header-new-services.webp"
			alt=""
			aria-hidden="true"
		/>
		<div class="page-header__overlay"></div>
		<div class="page-header__content">
			<h1 class="page-header__title">Solicitar un Servicio</h1>
		</div>
	</header>
	<form novalidate @submit="onSubmit">
		<fieldset :disabled="isSending">
			<legend class="text-body-bold">
				Tipo de servicio<span class="text-danger">*</span>
			</legend>
			<span
				v-if="errors.category"
				id="service-category-error"
				role="alert"
				class="input-error mb-2 block"
				>{{ errors.category }}</span
			>
			<div class="service-type-grid">
				<button
					v-for="(option, index) in serviceCategoryOptions"
					:key="option.value"
					:ref="(el) => setFirstCategoryBtnRef(el, index)"
					type="button"
					:aria-pressed="category === option.value"
					:class="[
						'service-type-card',
						{ 'service-type-card--active': category === option.value },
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
							v-for="(sub, index) in availableSubjects"
							:key="sub"
							:class="[
								'radio-option',
								{ 'radio-option--active': subjectRadio === sub },
							]"
						>
							<input
								:ref="(el) => setFirstSubjectRadioRef(el, index)"
								v-model="subjectRadio"
								type="radio"
								name="subject"
								:value="sub"
								class="sr-only"
							/>
							<span class="radio-dot"></span>
							{{ sub }}
						</label>
					</div>
					<Transition name="slide-down">
						<div
							v-if="subjectRadio === OTHER_MATERIAL_OPTION"
							class="input-group mt-3 mb-0"
						>
							<label for="service-custom-subject" class="input-label">
								Especifica los materiales<span>*</span>
							</label>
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
									id="service-custom-subject"
									ref="customSubjectInputRef"
									v-model="customSubjectText"
									type="text"
									class="input-field"
									placeholder="Ej. Marcadores para pizarrón, cintas..."
									aria-required="true"
									:aria-invalid="errors.subject ? 'true' : undefined"
									:aria-describedby="
										errors.subject ? 'service-subject-error' : undefined
									"
								/>
							</div>
						</div>
					</Transition>
					<span
						v-if="errors.subject"
						id="service-subject-error"
						role="alert"
						class="input-error"
						>{{ errors.subject }}</span
					>
				</div>
			</Transition>
		</fieldset>
		<fieldset :disabled="isSending">
			<legend class="text-body-bold">Descripción<span class="text-danger">*</span></legend>
			<label for="description" class="sr-only">Descripción del servicio</label>
			<textarea
				id="description"
				ref="descriptionRef"
				v-model="description"
				v-bind="descriptionAttrs"
				name="description"
				:class="['textarea min-h-35', { 'input-box--error': errors.description }]"
				placeholder="Describe lo que necesitas con mayor detalle."
				aria-required="true"
				:aria-invalid="errors.description ? 'true' : undefined"
				:aria-describedby="errors.description ? 'description-error' : undefined"
			></textarea>
			<span
				v-if="errors.description"
				id="description-error"
				role="alert"
				class="input-error"
			>
				{{ errors.description }}
			</span>
		</fieldset>
		<fieldset
			v-if="isMultiDepartmentHead || (isDepartmentHead && departmentsError)"
			:disabled="isSending"
		>
			<legend class="text-body-bold">Área</legend>
			<div
				v-if="departmentsError"
				role="alert"
				class="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
			>
				<span>No pudimos cargar tus departamentos asignados.</span>
				<button
					type="button"
					class="btn btn--danger btn--compact"
					@click="() => refreshDepartments()"
				>
					Reintentar
				</button>
			</div>
			<template v-else>
				<label for="service-department" class="input-label block">
					Departamento o laboratorio<span>*</span>
				</label>
				<select
					id="service-department"
					ref="departmentRef"
					v-model="departmentId"
					name="departmentId"
					class="select mb-2 w-full"
				>
					<option v-for="dept in headedDepartments" :key="dept.id" :value="dept.id">
						{{ dept.name }}
					</option>
				</select>
			</template>
		</fieldset>
		<fieldset :disabled="isSending">
			<legend class="text-body-bold">Ubicación</legend>
			<label for="sede" class="input-label block">Sede<span>*</span></label>
			<select
				id="sede"
				ref="sedeRef"
				v-model="sede"
				name="sede"
				:class="['select mb-2', { 'select--error': errors.sede }]"
				aria-required="true"
				:aria-invalid="errors.sede ? 'true' : undefined"
				:aria-describedby="errors.sede ? 'service-sede-error' : undefined"
			>
				<option :value="undefined" disabled>Selecciona una sede...</option>
				<option v-for="(label, key) in CAMPUS_LABELS" :key="key" :value="key">
					{{ label }}
				</option>
			</select>
			<span
				v-if="errors.sede"
				id="service-sede-error"
				role="alert"
				class="input-error mb-4 block"
				>{{ errors.sede }}</span
			>
			<div class="input-group mt-4">
				<label for="location" class="input-label">Zona específica<span>*</span></label>
				<div :class="['input-box', { 'input-box--error': errors.location }]">
					<span class="input-icon">
						<Icon
							icon="ion:location-outline"
							class="text-on-surface-variant"
							width="24px"
							height="24px"
						/>
					</span>
					<input
						id="location"
						ref="locationRef"
						v-model="location"
						type="text"
						name="location"
						class="input-field"
						placeholder="(EJ. Pasillo norte, planta baja)"
						aria-required="true"
						:aria-invalid="errors.location ? 'true' : undefined"
						:aria-describedby="errors.location ? 'service-location-error' : undefined"
					/>
				</div>
				<span
					v-if="errors.location"
					id="service-location-error"
					role="alert"
					class="input-error"
					>{{ errors.location }}</span
				>
			</div>
		</fieldset>

		<div
			v-if="submitError"
			id="service-submit-error"
			role="alert"
			aria-live="assertive"
			class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
		>
			<div class="flex items-center gap-2">
				<Icon icon="ion:alert-circle-outline" width="20px" height="20px" />
				<span>{{ submitError }}</span>
			</div>
		</div>

		<button
			type="submit"
			:disabled="isSending"
			:class="['btn', { 'btn--disabled': isSending }]"
		>
			<template v-if="isSending">
				Enviando...
				<Icon
					icon="ion:sync-outline"
					class="ml-2 animate-spin"
					width="24px"
					height="24px"
				/>
			</template>
			<template v-else>
				Finalizar y Solicitar
				<Icon icon="ion:send" width="24px" height="24px" />
			</template>
		</button>
	</form>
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
		background: linear-gradient(to top, rgba(0, 0, 0, 0.72) 0%, transparent 85%);

		@media (min-width: 640px) {
			background: linear-gradient(to top, rgba(0, 0, 0, 0.72) 0%, transparent 65%);
		}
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

	.service-type-grid {
		@apply mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4;
	}
	.service-type-card {
		@apply flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-outline bg-surface-container-high px-2 py-3 text-on-surface transition-all duration-100 ease-out select-none active:translate-x-0.5 active:translate-y-0.5 active:shadow-none;
		box-shadow: 2px 2px 0px 0px var(--color-shadow);

		span {
			@apply font-sans text-xs font-semibold;
		}
	}
	.service-type-card--active {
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
	.radio-option:has(:focus-visible) {
		@apply rounded-md outline-2 outline-offset-2 outline-primary;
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

	.select--error {
		@apply border-danger;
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
