import type { entities as esEntities } from '../es-MX/entities';

export const entities: Record<keyof typeof esEntities, string> = {
	// Users
	'users.card.areaLabel': 'Area',
	'users.card.noArea': 'No area',
	'users.detail.loadErrorTitle': 'Could not load user',
	'users.detail.notFound': 'User not found',
	'users.detail.noDepartment': 'No Department',
	'users.detail.coordinates': 'Heads: {names}',
	'users.detail.statusLabel': 'Status',
	'users.detail.statusPlaceholder': 'Select status...',
	'users.detail.newPasswordPlaceholder': 'Optional (minimum 6 characters)',
	'users.detail.saveError':
		'Could not update account information. Please try again.',
	'users.detail.deactivateTitle': 'Deactivate user',
	'users.detail.deactivateMessage':
		'Are you sure you want to deactivate this account? The user will no longer be able to sign in until reactivated.',
	'users.detail.deactivateConfirm': 'Deactivate',

	// Departments
	'departments.card.assignedHead': 'Assigned Head',
	'departments.card.unassigned': 'Unassigned',
	'departments.card.membersCount': '{count} Members',
	'departments.card.reportsCount': '{count} Reports',
	'departments.card.pendingCount': '{count} pending',
	'departments.detail.loadErrorTitle': 'Could not load area',
	'departments.detail.notFound': 'Area not found',
	'departments.detail.membersCountLower': '{count} members',
	'departments.detail.reportsCountLower': '{count} reports',
	'departments.detail.infoTitle': 'Area Information',
	'departments.detail.nameLabel': 'Name',
	'departments.detail.visibilityLabel': 'Visibility',
	'departments.detail.visibilityPlaceholder': 'Select visibility...',
	'departments.detail.enrollmentCodeLabel': 'Enrollment code',
	'departments.detail.requiresApprovalLabel': 'Requires approval?',
	'departments.detail.saveError':
		'Could not update area information. Please try again.',
};
