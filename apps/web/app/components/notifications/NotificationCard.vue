<script setup lang="ts">
	import { getCategoryConfig, ROLE_ROUTE_MAP } from '#imports';
	import { computed } from 'vue';
	import { formatDateTime } from '~/lib/utils';
	import { useAuthStore } from '~/stores/auth';
	import type { NotificationReportSummary } from '~/types/notifications.types';

	const authStore = useAuthStore();
	const { markAsRead } = useNotifications();

	const props = defineProps<{
		id: string;
		message: string;
		createAt: string;
		read: boolean;
		reportId: string | null;
		report?: NotificationReportSummary | null;
	}>();

	const emit = defineEmits<{
		contextmenu: [event: MouseEvent];
	}>();

	const reportHref = computed(() => {
		const prefix = authStore.userRole ? ROLE_ROUTE_MAP[authStore.userRole] : 'member';
		const targetId = props.reportId || props.report?.id;
		return targetId ? `/${prefix}/reports/${targetId}` : `/${prefix}/notifications`;
	});

	const handleNotificationClick = async (id: string, read: boolean) => {
		if (read) return;

		try {
			await markAsRead(id);
		} catch (error) {
			console.error('Error al marcar la notificación como leída:', error);
		}
	};

	const reportCategoryConfig = computed(() => getCategoryConfig(props.report?.category));
</script>

<template>
	<nuxt-link
		:to="reportHref"
		@click="handleNotificationClick(id, read)"
		@contextmenu="emit('contextmenu', $event)"
	>
		<div class="notification-item">
			<div class="notification-item__content">
				<span class="text-caption mb-2">{{ formatDateTime(createAt) }}</span>

				<p class="text-body-bold mb-1">{{ message }}</p>

				<div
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

				<span class="text-label text-on-surface-variant underline">Ver detalles</span>
			</div>
			<div class="notification-item__actions">
				<div :class="['size-2 rounded-full', read ? '' : 'bg-primary']"></div>
			</div>
		</div>
	</nuxt-link>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.notification-item {
		@apply flex cursor-pointer gap-3 rounded-3xl bg-surface-container p-6 shadow-sm hover:bg-sch-hover;
	}
	.notification-item__content {
		@apply flex flex-1 flex-col items-start;
	}
</style>
