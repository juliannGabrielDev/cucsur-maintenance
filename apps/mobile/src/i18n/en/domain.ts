import type { domain as esDomain } from '../es-MX/domain';

export const domain: Record<keyof typeof esDomain, string> = {
	// Roles
	'roles.MANAGER': 'Manager',
	'roles.MEMBER': 'Member',
	'roles.DEPARTMENT_HEAD': 'Department Head',
	'roles.TECHNICIAN': 'Technician',
	'roleTags.MANAGER': 'Admin',
	'roleTags.MEMBER': 'Member',
	'roleTags.DEPARTMENT_HEAD': 'Head',
	'roleTags.TECHNICIAN': 'Tech',

	// Statuses
	'status.PENDING_APPROVAL': 'Pending',
	'status.APPROVED': 'Approved',
	'status.REJECTED': 'Rejected',
	'status.ASSIGNED': 'Assigned',
	'status.IN_PROGRESS': 'In Progress',
	'status.RESOLVED': 'Resolved',
	'status.CLOSED': 'Closed',
	'status.CANCELLED': 'Cancelled',

	// Priority
	'priority.LOW': 'Low',
	'priority.NORMAL': 'Normal',
	'priority.HIGH': 'High',
	'priority.URGENT': 'Urgent',

	// Impact
	'impact.LOW': 'No Impact',
	'impact.MEDIUM': 'Partial Impact',
	'impact.HIGH': 'Stops Operations',

	// Campus
	'campus.CUCSUR_AUTLAN': 'Main Campus',
	'campus.CUCSUR_ANONAS': 'Las Anonas',
	'campus.CUCSUR_EL_GRULLO': 'Arts Building',
	'campus.CUCSUR_POSGRADOS': 'Graduate School',
	'campus.CASA_UNIVERSITARIA_AUTLAN': 'Casa Universitaria',
	'campus.CAMPO_TORTUGUERO': 'Turtle Camp',
	'campus.LAS_URRACAS': 'Las Urracas',
	'campus.CUCSUR_ZONAS_COSTERAS': 'Coastal Zones',

	// Categories
	'categories.ELECTRICAL': 'Electrical',
	'categories.PLUMBING': 'Plumbing',
	'categories.AC': 'HVAC',
	'categories.COMPUTER': 'IT / Computers',
	'categories.FURNITURE': 'Furniture',
	'categories.OTHER': 'Other',
	'categories.WATER': 'Water',
	'categories.CLEANING': 'Cleaning',
	'categories.SUPPLIES': 'Supplies',
	'categories.FURNITURE_LOAN': 'Furniture',

	// Technician specialties
	'specialties.ELECTRICAL': 'Electrician',
	'specialties.PLUMBING': 'Plumber',
	'specialties.HVAC': 'HVAC',
	'specialties.COMPUTER': 'IT Support',
	'specialties.CLEANING': 'Custodial',
	'specialties.GARDENING': 'Gardening',
	'specialties.GENERAL': 'General Maintenance',

	// Department visibility, user status, report types
	'visibility.true': 'Public',
	'visibility.false': 'Private',
	'userStatus.true': 'Active',
	'userStatus.false': 'Inactive',
	'reportTypes.FAULT': 'FAULTS',
	'reportTypes.SERVICE_REQUEST': 'SERVICES',
};
