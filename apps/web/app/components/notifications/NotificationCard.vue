<script setup lang="ts">
	import { getCategoryConfig, ROLE_ROUTE_MAP } from '#imports';
	import { Icon } from '@iconify/vue';
	import { computed } from 'vue';
	import { formatDateTime } from '~/lib/utils';
	import { useAuthStore } from '~/stores/auth';
	import type { NotificationReportSummary } from '~/types/notifications.types';

	const authStore = useAuthStore();

	const props = defineProps<{
		id: string;
		message: string;
		createAt: string;
		read: boolean;
		reportId: string | null;
		report?: NotificationReportSummary | null;
		busy?: boolean;
	}>();

	const emit = defineEmits<{
		contextmenu: [event: MouseEvent];
		markRead: [id: string];
		delete: [id: string];
	}>();

	const targetReportId = computed(() => props.reportId || props.report?.id || null);

	const reportHref = computed(() => {
		if (!targetReportId.value) return null;
		const prefix = authStore.userRole ? ROLE_ROUTE_MAP[authStore.userRole] : 'member';
		return `/${prefix}/reports/${targetReportId.value}`;
	});

	const handleNavigate = () => {
		if (!props.read) {
			emit('markRead', props.id);
		}
	};

	const reportCategoryConfig = computed(() => getCategoryConfig(props.report?.category));
</script>

<template>
	<article class="notification-item" @contextmenu="emit('contextmenu', $event)">
		<div class="notification-item__content">
			<span class="text-caption mb-2">{{ formatDateTime(createAt) }}</span>

			<p class="text-body-bold mb-1">{{ message }}</p>

			<div
				v-if="report || reportCategoryConfig"
				class="mb-3 flex items-center gap-2 rounded-xl bg-blue-100 p-2 dark:bg-blue-950"
			>
				<Chip
					v-if="reportCategoryConfig"
					:icon="reportCategoryConfig.icon"
					:bg-color="reportCategoryConfig.color"
					:text-color="reportCategoryConfig.textColor"
				/>
				<p v-if="report" class="text-label">{{ report.subject }}</p>
			</div>

			<div class="mt-1 flex w-full flex-wrap items-center justify-between gap-3">
				<NuxtLink
					v-if="reportHref"
					:to="reportHref"
					class="text-label text-on-surface-variant underline hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
					@click="handleNavigate"
				>
					Ver detalles
				</NuxtLink>
				<span v-else class="text-caption text-on-surface-variant">Aviso del sistema</span>

				<div class="flex flex-wrap items-center gap-2">
					<button
						v-if="!read"
						type="button"
						class="notification-item__btn"
						:disabled="busy"
						aria-label="Marcar como leída"
						@click="emit('markRead', id)"
					>
						<Icon icon="ion:checkmark-done" :width="16" :height="16" />
						<span>Marcar como leída</span>
					</button>
					<button
						type="button"
						class="notification-item__btn notification-item__btn--danger"
						:disabled="busy"
						aria-label="Eliminar notificación"
						@click="emit('delete', id)"
					>
						<Icon icon="ion:trash-outline" :width="16" :height="16" />
						<span>Eliminar</span>
					</button>
				</div>
			</div>
		</div>
		<div class="notification-item__actions">
			<div
				:class="['size-2 rounded-full', read ? '' : 'bg-primary']"
				:aria-label="read ? 'Leída' : 'Sin leer'"
				role="img"
			></div>
		</div>
	</article>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.notification-item {
		@apply flex gap-3 rounded-3xl bg-surface-container p-6 shadow-sm transition-colors hover:bg-sch-hover;
	}
	.notification-item__content {
		@apply flex flex-1 flex-col items-start;
	}
	.notification-item__btn {
		@apply inline-flex cursor-pointer items-center gap-1 rounded-xl border border-outline-variant bg-surface-container-high px-2.5 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-sc-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50;
	}
	.notification-item__btn--danger {
		@apply text-danger hover:bg-danger/10;
	}
</style>
