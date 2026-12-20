import { api } from '@/services/api';
import {
	ApiNotificationsListResponse,
	NotificationListParams,
} from '@/types/notification.types';
import { useQuery } from '@tanstack/react-query';

export const notificationKeys = {
	all: ['notifications'] as const,
	lists: () => [...notificationKeys.all, 'lists'] as const,
	list: (params: NotificationListParams) =>
		[...notificationKeys.lists(), params] as const,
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
