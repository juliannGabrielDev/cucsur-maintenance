import { io, type Socket } from 'socket.io-client';
import { ref } from 'vue';
import { useAuthStore } from '~/stores/auth';
import type {
	NotificationItem,
	NotificationsPaginationResponse,
	UnreadCountResponse,
} from '~/types/notifications.types';
import { ROLE_ROUTE_MAP } from '~/utils/labels';
import { useToast } from './useToast';

// Shared singleton state across components
let socket: Socket | null = null;
const realTimeNotifications = ref<NotificationItem[]>([]);
const latestNotification = ref<NotificationItem | null>(null);
const unreadCount = ref<number>(0);

export const useNotifications = () => {
	const nuxtApp = useNuxtApp();
	const { $api } = nuxtApp;
	const authStore = useAuthStore();
	const { showToast } = useToast();

	const connect = (token: string) => {
		if (import.meta.server) return;

		// If socket exists and is connected with the same auth, keep it
		if (socket && socket.connected) return;

		if (socket) {
			socket.disconnect();
			socket = null;
		}

		const config = useRuntimeConfig();
		const socketUrl = new URL(config.public.apiBase).origin;
		socket = io(socketUrl, {
			auth: { token },
			transports: ['websocket'],
		});

		socket.off('notification');
		socket.on('notification', (newNotification: NotificationItem) => {
			realTimeNotifications.value.unshift(newNotification);
			latestNotification.value = newNotification;
			unreadCount.value++; // Increment unread counter

			// Show toast with action to view
			showToast({
				message: newNotification.message,
				duration: 5,
				actionLabel: 'Ver',
				onAction: () => {
					if (!newNotification.read && newNotification.id) {
						markAsRead(newNotification.id).catch(() => {});
					}
					const role = authStore.userRole;
					const rolePrefix = role ? ROLE_ROUTE_MAP[role] : 'member';
					const targetReportId = newNotification.reportId || newNotification.report?.id;
					const targetPath = targetReportId
						? `/${rolePrefix}/reports/${targetReportId}`
						: `/${rolePrefix}/notifications`;
					nuxtApp.runWithContext(() => navigateTo(targetPath));
				},
			});
		});
	};

	const disconnect = () => {
		if (socket) {
			socket.disconnect();
			socket = null;
		}
	};

	// --- API Endpoints ---

	/**
	 * GET /api/notifications
	 * Lista paginada de notificaciones (?page=1&limit=10)
	 */
	const fetchNotifications = async (
		page = 1,
		limit = 10,
	): Promise<NotificationsPaginationResponse> => {
		return await $api<NotificationsPaginationResponse>('/notifications', {
			query: { page, limit },
		});
	};

	/**
	 * GET /api/notifications/:id
	 * Ver una notificación en detalle
	 */
	const fetchNotificationById = async (id: string): Promise<NotificationItem> => {
		return await $api<NotificationItem>(`/notifications/${id}`);
	};

	/**
	 * PATCH /api/notifications/:id/read
	 * Marcar una notificación como leída con actualización optimista
	 */
	const markAsRead = async (id: string): Promise<NotificationItem> => {
		const found = realTimeNotifications.value.find((n) => n.id === id);
		const wasUnread = found ? !found.read : true;

		// 1. Optimistic update
		if (found) {
			found.read = true;
		}
		if (wasUnread && unreadCount.value > 0) {
			unreadCount.value--;
		}

		try {
			const updated = await $api<NotificationItem>(`/notifications/${id}/read`, {
				method: 'PATCH',
			});
			return updated;
		} catch (error) {
			// Revert changes if request fails
			if (found) {
				found.read = false;
			}
			if (wasUnread) {
				unreadCount.value++;
			}
			throw error;
		}
	};

	/**
	 * PATCH /api/notifications/read-all
	 * Marcar todas como leídas
	 */
	const markAllAsRead = async (): Promise<{ success: boolean; updated: number }> => {
		const res = await $api<{ success: boolean; updated: number }>('/notifications/read-all', {
			method: 'PATCH',
		});

		// Synchronize local list and reset counter
		realTimeNotifications.value.forEach((n) => {
			n.read = true;
		});
		unreadCount.value = 0;

		return res;
	};

	/**
	 * DELETE /api/notifications/:id
	 * Eliminar una notificación
	 */
	const deleteNotification = async (id: string): Promise<NotificationItem> => {
		const found = realTimeNotifications.value.find((n) => n.id === id);
		const wasUnread = found ? !found.read : false;

		const res = await $api<NotificationItem>(`/notifications/${id}`, {
			method: 'DELETE',
		});

		// Remove from local list and update unread count if it was unread
		realTimeNotifications.value = realTimeNotifications.value.filter((n) => n.id !== id);
		if (wasUnread && unreadCount.value > 0) {
			unreadCount.value--;
		}

		return res;
	};

	/**
	 * DELETE /api/notifications/all
	 * Vaciar todas las notificaciones
	 */
	const deleteAllNotifications = async (): Promise<{ count: number }> => {
		const res = await $api<{ count: number }>('/notifications/all', {
			method: 'DELETE',
		});

		realTimeNotifications.value = [];
		unreadCount.value = 0;

		return res;
	};

	/**
	 * GET /api/notifications/unread-count
	 * Obtener y sincronizar el contador de la campana
	 */
	const fetchUnreadCount = async (): Promise<number> => {
		const res = await $api<UnreadCountResponse>('/notifications/unread-count');
		unreadCount.value = res.count;
		return unreadCount.value;
	};

	return {
		// Socket & State
		connect,
		disconnect,
		notifications: realTimeNotifications,
		latestNotification,
		unreadCount,

		// Endpoints & Actions
		fetchNotifications,
		fetchNotificationById,
		markAsRead,
		markAllAsRead,
		deleteNotification,
		deleteAllNotifications,
		fetchUnreadCount,
	};
};
