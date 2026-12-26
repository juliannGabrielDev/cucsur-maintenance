import { api } from '@/services/api';
import {
	ApiNotificationsListResponse,
	ApiUnreadCountResponse,
	NotificationListParams,
} from '@/types/notification.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const notificationKeys = {
	all: ['notifications'] as const,
	lists: () => [...notificationKeys.all, 'lists'] as const,
	list: (params: NotificationListParams) =>
		[...notificationKeys.lists(), params] as const,
	unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
};

export function useNotifications(params: NotificationListParams = {}) {
	return useQuery({
		queryKey: notificationKeys.list(params),
		queryFn: async () => {
			const { data } = await api.get<ApiNotificationsListResponse>(
				'/notifications',
				{ params },
			);
			return data;
		},
		meta: {
			errorMessage: 'No se puede cargar la lista de notificaciones.',
		},
	});
}

export function useUnreadNotificationsCount() {
	return useQuery({
		queryKey: notificationKeys.unreadCount(),
		queryFn: async () => {
			const { data } = await api.get<ApiUnreadCountResponse>(
				'/notifications/unread-count',
			);
			return data;
		},
		meta: {
			errorMessage: 'No se pudo obtener el conteo de notificaciones.',
		},
	});
}

export function useMarkNotificationAsRead() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (id: string) => {
			const { data } = await api.patch(`/notifications/${id}/read`);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: notificationKeys.all });
		},
	});
}

export function useMarkAllNotificationsAsRead() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async () => {
			const { data } = await api.patch('/notifications/read-all');
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: notificationKeys.all });
		},
	});
}

export function useDeleteNotification() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (id: string) => {
			const { data } = await api.delete(`/notifications/${id}`);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: notificationKeys.all });
		},
	});
}

export function useClearAllNotifications() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async () => {
			const { data } = await api.delete('/notifications/all');
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: notificationKeys.all });
		},
	});
}
