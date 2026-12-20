<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { toTypedSchema } from '@vee-validate/zod';
	import { useForm } from 'vee-validate';
	import z from 'zod';
	import { ReportStatus, ReportType } from '~/types/domain.types';

	definePageMeta({ layout: 'manager' });

	const route = useRoute();
	const reportId = route.params.id as string;
	const { $api } = useNuxtApp();

	const loading = ref(false);
	const errorMessage = ref('');

	// Formulario de Rechazo (Motivo obligatorio: min 5, max 250)
	const rejectSchema = z.object({
		comment: z
			.string()
			.trim()
			.min(1, 'El motivo del rechazo es obligatorio.')
			.min(5, 'El motivo debe ser detallado (mínimo 5 caracteres).')
			.max(250, 'El comentario debe tener máximo 250 caracteres.'),
	});

	const {
		handleSubmit: handleSubmitReject,
		errors: errorsReject,
		defineField: defineFieldReject,
		resetForm: resetFormReject,
	} = useForm({
		validationSchema: toTypedSchema(rejectSchema),
		initialValues: {
			comment: '',
		},
	});

	const [commentReject] = defineFieldReject('comment');

	const handleRejection = handleSubmitReject(async (values) => {
		if (loading.value) return;

		loading.value = true;
		errorMessage.value = '';

		try {
			await $api<{ success: boolean }>(`/reports/${reportId}/reject`, {
				method: 'PATCH',
				body: { comment: values.comment },
			});

			await refreshNuxtData(`report-detail-${reportId}`);
			closeRejectModal();
		} catch (error: any) {
			console.error('Error al rechazar el reporte:', error);
			errorMessage.value =
				error.data?.message || error.message || 'Error de comunicación con el servidor.';
		} finally {
			loading.value = false;
		}
	});

	const isRejectModalOpen = ref(false);
	const openRejectModal = () => {
		isRejectModalOpen.value = true;
	};
	const closeRejectModal = () => {
		isRejectModalOpen.value = false;
		errorMessage.value = '';
		resetFormReject();
	};

	// Formulario de Aprobación (Comentario opcional: si se escribe, min 5, max 500)
	const approveSchema = z.object({
		comment: z
			.string()
			.max(500, 'El comentario debe tener máximo 500 caracteres.')
			.optional()
			.refine((val) => !val || val.trim().length >= 5, {
				message: 'El comentario debe tener al menos 5 caracteres.',
			}),
	});

	const {
		handleSubmit: handleSubmitApprove,
		errors: errorsApprove,
		defineField: defineFieldApprove,
		resetForm: resetFormApprove,
	} = useForm({
		validationSchema: toTypedSchema(approveSchema),
		initialValues: {
			comment: '',
		},
	});

	const [commentApprove] = defineFieldApprove('comment');

	const handleApproval = handleSubmitApprove(async (values) => {
		if (loading.value) return;

		loading.value = true;
		errorMessage.value = '';

		try {
			await $api<{ success: boolean }>(`/reports/${reportId}/approve`, {
				method: 'PATCH',
				body: { comment: values.comment || undefined },
			});

			await refreshNuxtData(`report-detail-${reportId}`);
			closeApproveModal();
		} catch (error: any) {
			console.error('Error al aprobar el reporte:', error);
			errorMessage.value =
				error.data?.message || error.message || 'Error de comunicación con el servidor.';
		} finally {
			loading.value = false;
		}
	});

	const isApproveModalOpen = ref(false);
	const openApproveModal = () => {
		isApproveModalOpen.value = true;
	};
	const closeApproveModal = () => {
		isApproveModalOpen.value = false;
		errorMessage.value = '';
		resetFormApprove();
	};
</script>

<template>
	<ReportDetail>
		<template #actions="{ report }">
			<button
				v-if="
					report.status === ReportStatus.PENDING_APPROVAL &&
					report.type === ReportType.FAULT
				"
				class="btn uppercase"
				@click="openApproveModal"
			>
				Aprobar
			</button>
			<button
				v-if="
					report.status === ReportStatus.PENDING_APPROVAL ||
					(report.status === ReportStatus.APPROVED && report.type === ReportType.FAULT)
				"
				class="btn btn--danger uppercase"
				@click="openRejectModal"
			>
				Rechazar
			</button>
		</template>
	</ReportDetail>

	<!-- Modal de Rechazo -->
	<Modal v-model="isRejectModalOpen" title="Rechazar" size="xl">
		<p class="mb-6 text-on-surface-variant">
			¿Estás seguro de que deseas <span class="font-bold">rechazar</span> este reporte?
		</p>

		<Transition
			enter-active-class="transition-all duration-200 ease-out"
			enter-from-class="opacity-0 -translate-y-1"
			leave-active-class="transition-all duration-150 ease-in"
			leave-to-class="opacity-0 -translate-y-1"
		>
			<div
				v-if="errorMessage"
				class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
			>
				<div class="flex items-center gap-2">
					<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
					<span>{{ errorMessage }}</span>
				</div>
			</div>
		</Transition>

		<div class="input-group">
			<label class="input-label">Motivo<span class="text-danger">*</span></label>
			<textarea
				v-model="commentReject"
				name="commentReject"
				id="commentReject"
				:class="['textarea', 'min-h-35', { 'textarea--error': errorsReject.comment }]"
				placeholder="Debido a que..."
			></textarea>

			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-1"
				leave-active-class="transition-all duration-150 ease-in"
				leave-to-class="opacity-0 -translate-y-1"
			>
				<span v-if="errorsReject.comment" class="input-error">{{
					errorsReject.comment
				}}</span>
			</Transition>
		</div>

		<template #footer>
			<button class="btn btn--nothing uppercase" @click="closeRejectModal">Cancelar</button>
			<button class="btn uppercase" :disabled="loading" @click="handleRejection">
				{{ loading ? 'Confirmando...' : 'Confirmar' }}
			</button>
		</template>
	</Modal>

	<!-- Modal de Aprobación -->
	<Modal v-model="isApproveModalOpen" title="Aprobar" size="xl">
		<p class="mb-6 text-on-surface-variant">
			¿Estás seguro de que deseas <span class="font-bold">aprobar</span> este reporte?
		</p>

		<Transition
			enter-active-class="transition-all duration-200 ease-out"
			enter-from-class="opacity-0 -translate-y-1"
			leave-active-class="transition-all duration-150 ease-in"
			leave-to-class="opacity-0 -translate-y-1"
		>
			<div
				v-if="errorMessage"
				class="mb-4 rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-semibold text-danger"
			>
				<div class="flex items-center gap-2">
					<Icon icon="ion:alert-circle-outline" :width="20" :height="20" />
					<span>{{ errorMessage }}</span>
				</div>
			</div>
		</Transition>

		<div class="input-group">
			<label class="input-label">Comentario (OPCIONAL)</label>
			<textarea
				v-model="commentApprove"
				name="commentApprove"
				id="commentApprove"
				:class="['textarea', 'min-h-35', { 'textarea--error': errorsApprove.comment }]"
				placeholder="EJ. El reporte es correcto, proceder..."
			></textarea>

			<Transition
				enter-active-class="transition-all duration-200 ease-out"
				enter-from-class="opacity-0 -translate-y-1"
				leave-active-class="transition-all duration-150 ease-in"
				leave-to-class="opacity-0 -translate-y-1"
			>
				<span v-if="errorsApprove.comment" class="input-error">{{
					errorsApprove.comment
				}}</span>
			</Transition>
		</div>

		<template #footer>
			<button class="btn btn--nothing uppercase" @click="closeApproveModal">Cancelar</button>
			<button class="btn uppercase" :disabled="loading" @click="handleApproval">
				{{ loading ? 'Confirmando...' : 'Confirmar' }}
			</button>
		</template>
	</Modal>
</template>
