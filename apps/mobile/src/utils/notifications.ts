export type NotificationTarget =
	| { kind: 'report'; href: string }
	| { kind: 'system' };

export function getNotificationTarget(
	reportId?: string | null,
): NotificationTarget {
	const trimmed = typeof reportId === 'string' ? reportId.trim() : '';
	if (!trimmed) {
		return { kind: 'system' };
	}
	return { kind: 'report', href: `/reports/${trimmed}` };
}

export function getNotificationsEmptyHomeRoute(role?: string | null): string {
	switch (role) {
		case 'MANAGER':
			return '/(manager)/(tabs)/faults';
		case 'DEPARTMENT_HEAD':
			return '/(head)/(tabs)';
		case 'TECHNICIAN':
			return '/(technician)/(tabs)';
		default:
			return '/(member)/(tabs)';
	}
}

export function hasUnreadNotifications(
	unreadCount?: number,
	items: Array<{ read?: boolean }> = [],
): boolean {
	if (typeof unreadCount === 'number' && unreadCount > 0) {
		return true;
	}
	return items.some((item) => !item.read);
}

export function getNotificationReportBannerColors(isDark: boolean): {
	backgroundColor: string;
} {
	return {
		backgroundColor: isDark ? '#172554' : '#DBEAFE',
	};
}
