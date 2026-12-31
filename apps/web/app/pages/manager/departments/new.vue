<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { ref, watch } from 'vue';
	import z from 'zod';
	import type { HeadCandidate } from '~/components/department/DepartmentHeadSelectModal.vue';
	import type { ApiCreateDepartmentResponse } from '~/types/departments.types';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Crear Área' });

	const { $api } = useNuxtApp();

	const loading = ref(false);
	const errorMessage = ref('');

	const isSelectHeadModalOpen = ref(false);
	const isImportModalOpen = ref(false);

	const selectedHead = ref<HeadCandidate | null>(null);

	function onSelectHead(head: HeadCandidate | null) {
		selectedHead.value = head;
	}

	// Form values & validation
	const errors = ref({ name: '', enrollmentCode: '' });
	const name = ref('');
	const isPublic = ref(true);
	const enrollmentCode = ref('');
	const isCodeManuallyEdited = ref(false);
	const randomSuffix = ref('');

	function generateEnrollmentCode(nameVal: string) {
		if (!nameVal) return '';
		if (!randomSuffix.value) {
			const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
			let suffix = '';
			for (let i = 0; i < 6; i++) {
				suffix += chars.charAt(Math.floor(Math.random() * chars.length));
			}
			randomSuffix.value = suffix;
		}
		const slug = nameVal
			.toUpperCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/[^A-Z0-9\s-]/g, '')
			.trim()
			.replace(/\s+/g, '-');
		return slug ? `${slug}-${randomSuffix.value}` : '';
	}

	watch(name, (newName) => {
		if (!newName) {
			randomSuffix.value = '';
		}
		if (!isCodeManuallyEdited.value) {
			enrollmentCode.value = generateEnrollmentCode(newName);
		}
	});

	function onCodeInput(event: Event) {
		const target = event.target as HTMLInputElement;
		if (!target.value) {
			isCodeManuallyEdited.value = false;
			enrollmentCode.value = generateEnrollmentCode(name.value);
		} else {
			isCodeManuallyEdited.value = true;
		}
	}

	const createDepartmentSchema = z
		.object({
			name: z.string().min(1, 'El nombre es obligatorio.'),
			isPublic: z.boolean().default(false),
			enrollmentCode: z.string().optional(),
		})
		.superRefine(({ isPublic, enrollmentCode }, ctx) => {
			if (!isPublic && (!enrollmentCode || enrollmentCode.trim() === '')) {
				ctx.addIssue({
					code: 'custom',
					message: 'Debe ingresar un código de inscripción cuando el área es privada.',
					path: ['enrollmentCode'],
				});
			}
		});

	async function handleCreate() {
		errors.value = { name: '', enrollmentCode: '' };
		errorMessage.value = '';

		const validation = createDepartmentSchema.safeParse({
			name: name.value,
			isPublic: isPublic.value,
			enrollmentCode: enrollmentCode.value,
		});

		if (!validation.success) {
			validation.error.issues.forEach((issue) => {
				const path = issue.path[0];
				if (path === 'name') errors.value.name = issue.message;
				if (path === 'enrollmentCode') errors.value.enrollmentCode = issue.message;
			});
			return;
		}

		loading.value = true;
		try {
			const response = await $api<ApiCreateDepartmentResponse>('/departments/create', {
				method: 'POST',
				body: {
					name: name.value,
					isPublic: isPublic.value,
					enrollmentCode: isPublic.value ? null : enrollmentCode.value,
					headUserId: selectedHead.value?.id || null,
				},
			});
			navigateTo(`/manager/departments/${response.id}`);
		} catch (err: any) {
			console.error(err);
			errorMessage.value = err.data?.message || 'Error al crear el área.';
		} finally {
			loading.value = false;
		}
	}
</script>

<template>
	<button
		class="pill pill--gradient mx-auto mb-4 flex items-center gap-1 uppercase"
		@click="isImportModalOpen = true"
	>
		<Icon icon="ant-design:file-excel-outlined" width="16" height="16" />
		Quiero usar la plantilla de Excel
	</button>
	<div class="mx-auto max-w-125 space-y-4 rounded-3xl bg-surface-container p-6">
		<header class="mb-6 space-y-2">
			<div class="box mx-auto w-fit bg-brutalist-purple text-white">
				<Icon icon="ion:business" width="42" height="42" />
			</div>
			<div class="space-y-0.5">
				<h1>Crear Área</h1>
				<p class="text-label text-center font-bold text-on-surface-variant">
					Agrega una nueva área del CUCSur.
				</p>
			</div>
		</header>

		<form @submit.prevent="handleCreate" class="space-y-4">
			<!-- Name -->
			<div class="input-group">
				<label class="input-label" for="name">Nombre<span>*</span></label>

				<div class="input-box" :class="{ 'input-box--error': !!errors.name }">
					<span class="input-icon">
						<Icon icon="ion:text" :width="24" :height="24" />
					</span>

					<input
						v-model="name"
						id="name"
						class="input-field"
						type="text"
						placeholder="EJ. Laboratorio de Química"
					/>
				</div>

				<span v-if="errors.name" class="input-error mt-1 block">{{ errors.name }}</span>
			</div>

			<!-- Public / Private -->
			<div class="input-group">
				<span class="input-label"
					>Tipo de Inscripción<span class="text-danger">*</span></span
				>
				<div class="flex gap-2">
					<button
						type="button"
						class="tag p-2 transition-all active:shadow-none"
						:class="{ 'bg-brutalist-green text-black': isPublic }"
						@click="isPublic = true"
					>
						<Icon icon="ion:earth" />
						Público
					</button>
					<button
						type="button"
						class="tag p-2 transition-all active:shadow-none"
						:class="{ 'bg-brutalist-purple text-white': !isPublic }"
						@click="isPublic = false"
					>
						<Icon icon="ion:lock-closed" />
						Privado
					</button>
				</div>
			</div>

			<!-- Enrollment Code -->
			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-2"
				leave-active-class="transition-all duration-200 ease-in"
				leave-to-class="opacity-0 -translate-y-2"
			>
				<div v-if="!isPublic" class="input-group">
					<label class="input-label" for="enrollmentCode"
						>Código de Inscripción<span>*</span></label
					>

					<div class="input-box" :class="{ 'input-box--error': !!errors.enrollmentCode }">
						<span class="input-icon">
							<Icon icon="ion:key" :width="24" :height="24" />
						</span>

						<input
							v-model="enrollmentCode"
							id="enrollmentCode"
							class="input-field"
							type="text"
							placeholder="EJ. DEPTO-2026"
							@input="onCodeInput"
						/>
					</div>

					<span v-if="errors.enrollmentCode" class="input-error mt-1 block">{{
						errors.enrollmentCode
					}}</span>
				</div>
			</Transition>

			<!-- Selected Head Info / Selector Button -->
			<div class="input-group">
				<span class="input-label">Asignar Jefe de Área (Opcional)</span>

				<div
					v-if="selectedHead"
					class="flex items-center justify-between rounded-xl border-2 border-outline bg-zinc-50 p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)] dark:bg-zinc-900"
				>
					<div>
						<p class="font-sans font-bold text-on-surface">{{ selectedHead.name }}</p>
						<p class="text-xs text-on-surface-variant">{{ selectedHead.email }}</p>
						<p
							v-if="selectedHead.headedDepartments?.length"
							class="mt-1 text-xs font-semibold text-primary"
						>
							Coordina:
							{{ selectedHead.headedDepartments.map((d) => d.name).join(', ') }}
						</p>
						<p
							v-else-if="selectedHead.department"
							class="mt-1 text-xs font-semibold text-primary"
						>
							Actualmente en: {{ selectedHead.department.name }}
						</p>
					</div>
					<button
						type="button"
						class="btn btn--square bg-danger!"
						@click="selectedHead = null"
						title="Quitar jefe"
					>
						<Icon icon="ion:trash-outline" />
					</button>
				</div>

				<button
					v-else
					class="btn btn--secondary uppercase"
					type="button"
					@click="isSelectHeadModalOpen = true"
				>
					<Icon icon="ion:people" :width="24" :height="24" />
					Seleccionar
				</button>
			</div>

			<!-- Error Feedback & Submission -->
			<p v-if="errorMessage" class="text-right text-sm font-bold text-danger">
				{{ errorMessage }}
			</p>

			<div class="mt-8 flex justify-end">
				<button
					class="btn uppercase"
					:class="{ 'btn--disabled': loading }"
					:disabled="loading"
					type="submit"
				>
					<Icon icon="ion:business" :width="24" :height="24" />
					{{ loading ? 'Creando...' : 'Crear' }}
				</button>
			</div>
		</form>
	</div>

	<!-- Selector Modal -->
	<DepartmentHeadSelectModal
		v-model="isSelectHeadModalOpen"
		:selected-head="selectedHead"
		title="Seleccionar Jefe de Área"
		description="Elige un usuario para liderar esta área."
		@select="onSelectHead"
	/>

	<!-- Import Excel Modal -->
	<DepartmentImportModal v-model="isImportModalOpen" />
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	h1 {
		@apply text-center;
	}
</style>
