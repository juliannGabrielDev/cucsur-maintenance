<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { computed, ref, watch } from 'vue';
	import z from 'zod';
	import type { ApiUser } from '~/types/api';
	import { Role, TechnicianSpecialty } from '~/types/domain.types';
	import { TECHNICIAN_SPECIALTY_CONFIG } from '~/utils/labels';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Crear Usuario' });

	const { $api } = useNuxtApp();
	const authStore = useAuthStore();

	const loading = ref(false);
	const errorMessage = ref('');

	// Requester context (MANAGER vs DEPARTMENT_HEAD)
	const isDepartmentHeadRequester = computed(() => authStore.userRole === Role.DEPARTMENT_HEAD);
	const lockedDepartmentId = computed(
		() => authStore.user?.departmentId ?? authStore.user?.department?.id ?? null,
	);
	const lockedDepartmentName = computed(
		() => authStore.user?.department?.name ?? 'Mi departamento',
	);

	// Form values & validation
	const errors = ref({ name: '', email: '', role: '', departmentId: '', specialties: '' });
	const name = ref('');
	const email = ref('');
	const role = ref<Role | ''>('');
	const selectedSpecialties = ref<TechnicianSpecialty[]>([]);

	type SelectedDepartment = {
		id: string;
		name: string;
		isPublic?: boolean;
		head?: { id: string; name: string; email: string } | null;
	};

	const selectedDepartment = ref<SelectedDepartment | null>(null);
	const isDepartmentModalOpen = ref(false);

	const specialties = Object.values(TechnicianSpecialty);

	watch(role, (newRole) => {
		errorMessage.value = '';
		if (newRole !== Role.TECHNICIAN) {
			selectedSpecialties.value = [];
			errors.value.specialties = '';
		}
		if (newRole !== Role.DEPARTMENT_HEAD) {
			errors.value.departmentId = '';
		}
	});

	function toggleSpecialty(specialty: TechnicianSpecialty) {
		selectedSpecialties.value = selectedSpecialties.value.includes(specialty)
			? selectedSpecialties.value.filter((s) => s !== specialty)
			: [...selectedSpecialties.value, specialty];
		errors.value.specialties = '';
	}

	function onSelectDepartment(department: SelectedDepartment | null) {
		selectedDepartment.value = department;
	}

	const createUserSchema = z
		.object({
			name: z.string().min(1, 'El nombre es obligatorio.'),
			email: z.string().email('El correo no es válido.').min(1, 'El correo es obligatorio.'),
			role: z.enum([Role.MEMBER, Role.DEPARTMENT_HEAD, Role.TECHNICIAN], {
				message: 'Selecciona un rol.',
			}),
			departmentId: z.string().nullable(),
			specialties: z.array(z.nativeEnum(TechnicianSpecialty)),
		})
		.superRefine(({ role, departmentId, specialties }, ctx) => {
			if (role === Role.DEPARTMENT_HEAD && !departmentId) {
				ctx.addIssue({
					code: 'custom',
					message: 'El departamento es obligatorio para un Jefe de Área.',
					path: ['departmentId'],
				});
			}
			if (role === Role.TECHNICIAN && specialties.length === 0) {
				ctx.addIssue({
					code: 'custom',
					message: 'Selecciona al menos una especialidad del técnico.',
					path: ['specialties'],
				});
			}
		});

	async function handleCreate() {
		errors.value = { name: '', email: '', role: '', departmentId: '', specialties: '' };
		errorMessage.value = '';

		const departmentId = isDepartmentHeadRequester.value
			? lockedDepartmentId.value
			: (selectedDepartment.value?.id ?? null);

		const validation = createUserSchema.safeParse({
			name: name.value,
			email: email.value,
			role: role.value,
			departmentId,
			specialties: selectedSpecialties.value,
		});

		if (!validation.success) {
			validation.error.issues.forEach((issue) => {
				const field = issue.path[0] as keyof typeof errors.value;
				if (field in errors.value) errors.value[field] = issue.message;
			});
			return;
		}

		loading.value = true;
		try {
			const createdUser = await $api<ApiUser>('/users/create', {
				method: 'POST',
				body: {
					name: name.value.trim(),
					email: email.value.trim(),
					role: role.value as Role,
					departmentId: departmentId ?? undefined,
					specialties:
						role.value === Role.TECHNICIAN ? selectedSpecialties.value : undefined,
				},
			});
			const basePath = authStore.userRole === Role.DEPARTMENT_HEAD ? 'head' : 'manager';
			navigateTo(`/${basePath}/users/${createdUser.id}`);
		} catch (err: any) {
			console.error(err);
			errorMessage.value = err.data?.message || 'Error al crear el usuario.';
		} finally {
			loading.value = false;
		}
	}
</script>

<template>
	<div class="mx-auto max-w-125 space-y-4 rounded-3xl bg-surface-container p-6">
		<header class="mb-6 space-y-2">
			<div class="box mx-auto w-fit bg-brutalist-purple text-white">
				<Icon icon="ion:person-add" width="42" height="42" />
			</div>
			<div class="space-y-0.5">
				<h1>Crear Usuario</h1>
				<p class="text-label text-center font-bold text-on-surface-variant">
					Agrega un nuevo usuario del CUCSur.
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
						placeholder="EJ. Ash Ketchum"
					/>
				</div>

				<span v-if="errors.name" class="input-error mt-1 block">{{ errors.name }}</span>
			</div>

			<!-- Email -->
			<div class="input-group">
				<label class="input-label" for="email">Correo<span>*</span></label>

				<div class="input-box" :class="{ 'input-box--error': !!errors.email }">
					<span class="input-icon">
						<Icon icon="ion:mail-outline" :width="24" :height="24" />
					</span>

					<input
						v-model="email"
						id="email"
						class="input-field"
						type="email"
						placeholder="EJ. ash.ketchum@cucsur.udg.mx"
					/>
				</div>

				<span v-if="errors.email" class="input-error mt-1 block">{{ errors.email }}</span>
			</div>

			<!-- Role -->
			<div class="input-group">
				<label class="input-label" for="role">Rol<span>*</span></label>
				<select
					id="role"
					v-model="role"
					class="select w-full"
					:class="{ 'border-danger': !!errors.role }"
				>
					<option disabled value="">Selecciona una opción...</option>
					<option :value="Role.MEMBER">Miembro</option>
					<option :value="Role.DEPARTMENT_HEAD">Jefe de Área</option>
					<option :value="Role.TECHNICIAN">Técnico</option>
				</select>

				<span v-if="errors.role" class="input-error mt-1 block">{{ errors.role }}</span>
			</div>

			<!-- Department -->
			<div class="input-group" v-if="role !== Role.TECHNICIAN">
				<span class="input-label">
					Departamento
					<span v-if="role === Role.DEPARTMENT_HEAD" class="text-danger">*</span>
					<span v-else-if="!isDepartmentHeadRequester" class="text-on-surface uppercase">
						(Opcional)
					</span>
				</span>

				<!-- Locked to own department for DEPARTMENT_HEAD -->
				<div
					v-if="isDepartmentHeadRequester"
					class="flex items-center justify-between gap-3 rounded-xl border-2 border-outline bg-surface-container-high p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)]"
				>
					<div class="min-w-0">
						<p class="font-bold text-on-surface">{{ lockedDepartmentName }}</p>
						<p class="text-caption text-on-surface-variant">
							Solo puedes crear usuarios en tu propio departamento.
						</p>
					</div>
					<Icon icon="ion:lock-closed" class="shrink-0 text-xl text-on-surface-variant" />
				</div>

				<!-- Selectable for MANAGER -->
				<template v-else>
					<div
						v-if="selectedDepartment"
						class="flex items-center justify-between gap-3 rounded-xl border-2 border-outline bg-surface-container-high p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)]"
					>
						<div class="min-w-0">
							<p class="font-bold text-on-surface">{{ selectedDepartment.name }}</p>
							<p class="text-caption text-on-surface-variant">Área seleccionada</p>
						</div>
						<button
							type="button"
							class="btn btn--secondary btn--square"
							@click="isDepartmentModalOpen = true"
						>
							<Icon icon="ion:swap-horizontal-outline" :width="20" :height="20" />
							<span class="sr-only">Cambiar Área</span>
						</button>
					</div>

					<button
						v-else
						type="button"
						class="btn btn--secondary uppercase"
						@click="isDepartmentModalOpen = true"
					>
						<Icon icon="ion:business" :width="22" :height="22" />
						Seleccionar
					</button>
				</template>

				<span v-if="errors.departmentId" class="input-error mt-1 block">{{
					errors.departmentId
				}}</span>

				<p
					v-if="role === Role.DEPARTMENT_HEAD && !isDepartmentHeadRequester"
					class="mt-2 text-xs font-semibold text-secondary"
				>
					Al crear un Jefe de Área, el jefe actual del área será degradado a Miembro.
				</p>
			</div>

			<!-- Specialty (only for TECHNICIAN) -->
			<Transition name="fade-slide">
				<div v-if="role === Role.TECHNICIAN" class="input-group">
					<span class="input-label"
						>Especialidades<span class="text-danger">*</span></span
					>

					<div class="flex flex-wrap gap-2">
						<button
							v-for="specialty in specialties"
							:key="specialty"
							type="button"
							class="tag p-2 transition-all active:shadow-none"
							:class="{
								'text-on-surface-variant': !selectedSpecialties.includes(specialty),
							}"
							:style="
								selectedSpecialties.includes(specialty)
									? {
											backgroundColor:
												TECHNICIAN_SPECIALTY_CONFIG[specialty].color,
											color: TECHNICIAN_SPECIALTY_CONFIG[specialty].textColor,
										}
									: undefined
							"
							@click="toggleSpecialty(specialty)"
						>
							<Icon
								:icon="TECHNICIAN_SPECIALTY_CONFIG[specialty].icon"
								class="shrink-0 text-sm"
							/>
							{{ TECHNICIAN_SPECIALTY_CONFIG[specialty].label }}
						</button>
					</div>

					<span v-if="errors.specialties" class="input-error mt-1 block">{{
						errors.specialties
					}}</span>
				</div>
			</Transition>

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
					<Icon icon="ion:person-add" :width="24" :height="24" />
					{{ loading ? 'Creando...' : 'Crear' }}
				</button>
			</div>
		</form>
	</div>

	<DepartmentSelectModal
		v-model="isDepartmentModalOpen"
		:selected-department-id="selectedDepartment?.id"
		:show-allow-none="role !== Role.DEPARTMENT_HEAD"
		title="Seleccionar área"
		description="Elige el área a la que pertenecerá el usuario."
		@select="onSelectDepartment"
	/>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	h1 {
		@apply text-center;
	}

	/* Fade & Slide transition */
	.fade-slide-enter-active,
	.fade-slide-leave-active {
		transition:
			opacity 0.15s ease,
			transform 0.15s ease;
	}
	.fade-slide-enter-from,
	.fade-slide-leave-to {
		opacity: 0;
		transform: scale(0.95) translateY(-5px);
	}
</style>
