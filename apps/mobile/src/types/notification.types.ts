export interface NotificationListParams {
	page?: number;
	limit?: number;
}

export interface NotificationItem {
	id: string;
	message: string;
	read: boolean;
	createdAt: string;
	userId: string;
	reportId?: string | null;
	report?: {
		id: string;
	} | null;
}

export interface ApiNotificationsListResponse {
	data: NotificationItem[];
	meta: {
		total: number;
		page: number;
		limit: number;
		lastPage: number;
		hasNextPage: boolean;
		hasPreviousPage: boolean;
	};
}
