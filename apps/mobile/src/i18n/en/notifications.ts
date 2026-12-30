import type { notifications as esNotifications } from '../es-MX/notifications';

export const notifications: Record<keyof typeof esNotifications, string> = {
	'notifications.title': 'Notifications',
	'notifications.subtitle': 'Alerts and updates about your reports',
	'notifications.subtitleUnread':
		'{count} unread · Alerts and updates about your reports',
	'notifications.markAll': 'Mark all',
	'notifications.clearAll': 'Clear all',
	'notifications.loadErrorTitle': 'Could not load notifications',
	'notifications.loadErrorDescription':
		'A connection problem occurred with the server.',
	'notifications.emptyTitle': 'All caught up.',
	'notifications.emptySubtitle':
		'You have no pending notifications right now.\nWe will let you know when something important happens.',
	'notifications.actionFailedTitle': 'Could not complete action',
	'notifications.markReadError': 'Could not mark notification as read.',
	'notifications.markAllError': 'Could not mark notifications as read.',
	'notifications.deleteError': 'Could not delete notification.',
	'notifications.clearAllAlertTitle': 'Clear notifications',
	'notifications.clearAllAlertMessage':
		'All your notifications will be deleted. This action cannot be undone.',
	'notifications.clearAllError': 'Could not delete notifications.',
	'notifications.viewDetails': 'View details',
	'notifications.systemNotice': 'System notice',
	'notifications.markAsReadA11y': 'Mark as read',
	'notifications.readShort': 'Read',
	'notifications.unreadA11y': 'Unread',
	'notifications.deleteA11y': 'Delete notification',
};
