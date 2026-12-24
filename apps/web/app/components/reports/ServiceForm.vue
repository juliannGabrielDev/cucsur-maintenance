<script setup lang="ts">
	import { CAMPUS_LABELS, SERVICE_CATEGORY_CONFIG } from '#imports';
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import { SERVICE_SUBJECTS } from '~/constants/subjects';
	import { CreateServiceSchema } from '~/schemas/reports.zod';
	import { useAuthStore } from '~/stores/auth';
	import { ReportType, Role, ServiceCategory } from '~/types/domain.types';

	const { $api } = useNuxtApp();
	const authStore = useAuthStore();
	const { headedDepartments, isMultiDepartmentHead } = useHeadedDepartments();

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

	watch(subjectRadio, (val) => {
		subject.value = val;
	});

	function selectCategory(selected: ServiceCategory) {
		category.value = selected;
		resetField('subject');
		subjectRadio.value = '';
	}

	const onSubmit = handleSubmit(async (values) => {
		try {
			await $api('/reports/create', {
				method: 'POST',
				body: values,
			});
			const roleMap: Record<Role, string> = {
				[Role.MEMBER]: '/member',
				[Role.DEPARTMENT_HEAD]: '/head',
				[Role.TECHNICIAN]: '/technician',
				[Role.MANAGER]: '/manager',
			};
			const role = authStore.user?.role;
			await navigateTo(role && roleMap[role] ? roleMap[role] : '/member');
		} catch (e) {
			console.error('Error al enviar', e);
			alert(
				'Ocurrió un error al enviar la solicitud. Por favor, verifica los datos e intenta de nuevo.',
			);
		}
	});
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
		<fieldset :disabled="isSubmitting">
			<legend class="text-body-bold">
				Tipo de servicio<span class="text-danger">*</span>
			</legend>
			<span v-if="errors.category" class="input-error mb-2 block">{{
				errors.category
			}}</span>
			<div class="service-type-grid">
				<button
					v-for="option in serviceCategoryOptions"
					:key="option.value"
					type="button"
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
					</div>
					<span v-if="errors.subject" class="input-error">{{
						errors.subject
					}}</span>
				</div>
			</Transition>
		</fieldset>
		<fieldset :disabled="isSubmitting">
			<legend class="text-body-bold">Descripción<span class="text-danger">*</span></legend>
			<textarea
				v-model="description"
				v-bind="descriptionAttrs"
				name="description"
				id="description"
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
		<fieldset v-if="isMultiDepartmentHead" :disabled="isSubmitting">
			<legend class="text-body-bold">Área</legend>
			<label for="service-department" class="input-label block">
				Departamento o laboratorio<span>*</span>
			</label>
			<select
				v-model="departmentId"
				name="departmentId"
				id="service-department"
				class="select mb-2 w-full"
			>
				<option v-for="dept in headedDepartments" :key="dept.id" :value="dept.id">
					{{ dept.name }}
				</option>
			</select>
		</fieldset>
		<fieldset :disabled="isSubmitting">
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
						v-model="location"
						type="text"
						name="location"
						id="location"
						class="input-field"
						placeholder="(EJ. Pasillo norte, planta baja)"
					/>
				</div>
				<span v-if="errors.location" class="input-error">{{ errors.location }}</span>
			</div>
		</fieldset>
		<button
			type="submit"
			:disabled="isSubmitting"
			:class="['btn', { 'btn--disabled': isSubmitting }]"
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
