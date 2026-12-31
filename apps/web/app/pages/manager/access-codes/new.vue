<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Códigos de Acceso' });

	type AccessCodeRole = 'DEPARTMENT_HEAD' | 'TECHNICIAN';

	type ApiDepartment = {
		id: string;
		name: string;
		isPublic: boolean;
		head: {
			id: string;
			name: string;
			email: string;
		} | null;
		_count: {
			members: number;
			reports: number;
		};
	};

	type ApiDepartmentsResponse = {
		data: ApiDepartment[];
		meta?: {
			total: number;
			page: number;
			lastPage: number;
			hasNextPage: boolean;
			hasPreviousPage: boolean;
		};
	};

	type ApiAccessCodeResponse = {
		id?: string;
		code?: string;
		data?: {
			id?: string;
			code?: string;
		};
		accessCode?: {
			id?: string;
			code?: string;
		};
	};

	const { $api } = useNuxtApp();

	const selectedRole = ref<AccessCodeRole | ''>('');
	const expiresAt = ref('');
	const maxUses = ref<number | null>(null);

	const minExpiryDate = computed(() => {
		const now = new Date();
		const year = now.getFullYear();
		const month = String(now.getMonth() + 1).padStart(2, '0');
		const day = String(now.getDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	});

	const selectedDepartment = ref<ApiDepartment | null>(null);
	const isDepartmentModalOpen = ref(false);

	const generated = ref(false);
	const generatedCode = ref('');
	const copied = ref(false);
	const loading = ref(false);
	const errorMessage = ref('');

	const selectedRoleLabel = computed(() => {
		if (selectedRole.value === 'DEPARTMENT_HEAD') return 'Jefe de Área';
		if (selectedRole.value === 'TECHNICIAN') return 'Personal de Mantenimiento';
		return 'Sin seleccionar';
	});

	watch(selectedRole, (role) => {
		errorMessage.value = '';
		generated.value = false;
		generatedCode.value = '';
		copied.value = false;

		if (role === 'DEPARTMENT_HEAD') {
			maxUses.value = null;
		}

		if (role === 'TECHNICIAN') {
			selectedDepartment.value = null;
		}
	});

	function selectDepartment(department: ApiDepartment) {
		selectedDepartment.value = department;
		isDepartmentModalOpen.value = false;
	}

	function validateForm() {
		errorMessage.value = '';

		if (!selectedRole.value) {
			errorMessage.value = 'Selecciona un rol para la clave de registro.';
			return false;
		}

		if (!expiresAt.value) {
			errorMessage.value = 'Selecciona una fecha de expiración.';
			return false;
		}

		if (expiresAt.value < minExpiryDate.value) {
			errorMessage.value = 'La fecha de expiración no puede ser anterior a hoy.';
			return false;
		}

		if (selectedRole.value === 'DEPARTMENT_HEAD' && !selectedDepartment.value?.id) {
			errorMessage.value = 'Selecciona el área para el jefe de área.';
			return false;
		}

		if (selectedRole.value === 'TECHNICIAN' && (!maxUses.value || maxUses.value < 1)) {
			errorMessage.value = 'Ingresa un límite de usos válido.';
			return false;
		}

		return true;
	}

	function getResponseCode(response: ApiAccessCodeResponse) {
		return response.code ?? response.data?.code ?? response.accessCode?.code ?? '';
	}

	async function generateAccessCode() {
		if (!validateForm()) return;

		loading.value = true;
		errorMessage.value = '';
		copied.value = false;

		try {
			const payload =
				selectedRole.value === 'DEPARTMENT_HEAD'
					? {
							role: 'DEPARTMENT_HEAD',
							departmentId: selectedDepartment.value?.id,
							maxUses: 1,
							expiresAt: new Date(expiresAt.value).toISOString(),
						}
					: {
							role: 'TECHNICIAN',
							maxUses: maxUses.value,
							expiresAt: new Date(expiresAt.value).toISOString(),
						};

			const response = await $api<ApiAccessCodeResponse>('/access-codes/create', {
				method: 'POST',
				body: payload,
			});

			generatedCode.value = getResponseCode(response);

			if (!generatedCode.value) {
				errorMessage.value =
					'No se recibió la clave de registro generada. Inténtalo de nuevo.';
				return;
			}

			generated.value = true;
		} catch (err: any) {
			const msg = err?.data?.message;
			errorMessage.value = Array.isArray(msg)
				? msg.join(' ')
				: msg || 'No se pudo generar la clave de registro. Inténtalo de nuevo.';
		} finally {
			loading.value = false;
		}
	}

	async function copyCode() {
		if (!generatedCode.value) return;

		await navigator.clipboard.writeText(generatedCode.value);
		copied.value = true;

		setTimeout(() => {
			copied.value = false;
		}, 1600);
	}

	function resetForm() {
		selectedRole.value = '';
		expiresAt.value = '';
		maxUses.value = null;
		selectedDepartment.value = null;
		generatedCode.value = '';
		generated.value = false;
		copied.value = false;
		errorMessage.value = '';
	}
</script>

<template>
	<div class="mx-auto max-w-125">
		<section class="rounded-3xl bg-surface-container p-6">
			<header v-if="!generated" class="mb-6 space-y-2">
				<div class="box mx-auto w-fit bg-brutalist-purple text-white">
					<Icon icon="ion:key" width="42" height="42" />
				</div>
				<div class="space-y-0.5">
					<h1>Claves de Registro</h1>
					<p class="text-label text-center font-bold text-on-surface-variant">
						Genera claves de registro para los <span class="italic">Jefes de Área</span> y
						<span class="italic">Personal de Mantenimiento</span>.
					</p>
				</div>
			</header>
			<Transition name="form-switch" mode="out-in">
				<form
					v-if="!generated"
					key="form"
					novalidate
					class="flex flex-col gap-4"
					@submit.prevent="generateAccessCode"
				>
					<div class="input-group">
						<label class="input-label" for="role">Rol<span>*</span></label>
						<select id="role" v-model="selectedRole" class="select w-full">
							<option disabled value="">Selecciona una opción...</option>
							<option value="DEPARTMENT_HEAD">Jefe de Área</option>
							<option value="TECHNICIAN">Personal de Mantenimiento</option>
						</select>
					</div>

					<Transition name="fade-slide" mode="out-in">
						<div
							v-if="selectedRole === 'DEPARTMENT_HEAD'"
							key="department-head"
							class="input-group"
						>
							<span class="input-label">Área<span>*</span></span>

							<div
								v-if="selectedDepartment"
								class="flex items-center justify-between gap-3 rounded-xl border-2 border-outline bg-surface-container-high p-3 shadow-[2px_2px_0px_0px_var(--color-shadow)]"
							>
								<div class="min-w-0">
									<p class="font-bold text-on-surface">
										{{ selectedDepartment.name }}
									</p>
									<p class="text-caption text-on-surface-variant">
										Área seleccionada
									</p>
								</div>

								<button
									type="button"
									class="btn btn--secondary btn--square"
									@click="isDepartmentModalOpen = true"
								>
									<Icon
										icon="ion:swap-horizontal-outline"
										:width="20"
										:height="20"
									/>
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
						</div>

						<div
							v-else-if="selectedRole === 'TECHNICIAN'"
							key="technician"
							class="input-group"
						>
							<label class="input-label" for="maxUses"
								>Límite de usos<span>*</span></label
							>
							<div class="input-box">
								<span class="input-icon">
									<Icon icon="ion:speedometer-outline" :width="24" :height="24" />
								</span>
								<input
									id="maxUses"
									v-model.number="maxUses"
									class="input-field"
									type="number"
									min="1"
									placeholder="EJ. 10"
								/>
							</div>
						</div>
					</Transition>

					<div class="input-group">
						<label class="input-label" for="expiresAt"
							>Fecha de expiración<span>*</span></label
						>
						<input
							id="expiresAt"
							v-model="expiresAt"
							:min="minExpiryDate"
							class="w-fit"
							type="date"
						/>
					</div>

					<Transition name="fade-slide">
						<p
							v-if="errorMessage"
							role="alert"
							class="rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger"
						>
							{{ errorMessage }}
						</p>
					</Transition>

					<div class="mt-2 flex justify-end">
						<button
							class="btn uppercase"
							:class="{ 'btn--disabled': loading }"
							:disabled="loading"
							type="submit"
						>
							<Icon icon="ion:key" width="18" height="18" />
							{{ loading ? 'Generando...' : 'Generar' }}
						</button>
					</div>
				</form>

				<div v-else key="result" class="flex flex-col items-center gap-8 text-center">
					<div class="box bg-brutalist-green">
						<Icon icon="ion:checkmark-circle" width="42" height="42" />
					</div>

					<div class="space-y-1">
						<h2 class="text-h1">Listo.</h2>
						<p class="text-label text-on-surface-variant">
							Envía este código a tu
							<span class="text-body-bold">{{ selectedRoleLabel }}</span>
							<span> para su registro.</span>
						</p>
					</div>

					<p
						class="font-display text-lg font-black tracking-wider break-all text-on-surface"
					>
						{{ generatedCode }}
					</p>

					<div class="flex flex-wrap justify-center gap-3">
						<button
							type="button"
							class="btn btn--secondary uppercase"
							@click="resetForm"
						>
							<Icon icon="ion:add-circle" width="22" height="22" />
							Nuevo
						</button>
						<button type="button" class="btn uppercase" @click="copyCode">
							<Icon
								:icon="copied ? 'ion:checkmark' : 'ion:copy'"
								width="22"
								height="22"
							/>
							{{ copied ? 'Copiado' : 'Copiar' }}
						</button>
					</div>
				</div>
			</Transition>
		</section>

		<DepartmentSelectModal
			v-model="isDepartmentModalOpen"
			:selected-department-id="selectedDepartment?.id"
			title="Seleccionar área"
			description="Elige el área que quedará vinculada al código de jefe de área."
			@select="(dep) => (selectedDepartment = dep as any)"
		/>
	</div>
</template>
<style scoped>
	@reference "@/assets/css/main.css";

	h1 {
		@apply text-center;
	}
</style>
