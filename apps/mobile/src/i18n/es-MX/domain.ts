export const domain = {
	// Roles
	'roles.MANAGER': 'Manager',
	'roles.MEMBER': 'Miembro',
	'roles.DEPARTMENT_HEAD': 'Jefe de Área',
	'roles.TECHNICIAN': 'Técnico',
	'roleTags.MANAGER': 'Admin',
	'roleTags.MEMBER': 'Miembro',
	'roleTags.DEPARTMENT_HEAD': 'Jefe',
	'roleTags.TECHNICIAN': 'Técnico',

	// Statuses
	'status.PENDING_APPROVAL': 'Pendiente',
	'status.APPROVED': 'Aprobado',
	'status.REJECTED': 'Rechazado',
	'status.ASSIGNED': 'Asignado',
	'status.IN_PROGRESS': 'En Progreso',
	'status.RESOLVED': 'Resuelto',
	'status.CLOSED': 'Cerrado',
	'status.CANCELLED': 'Cancelado',

	// Priority
	'priority.LOW': 'Baja',
	'priority.NORMAL': 'Normal',
	'priority.HIGH': 'Alta',
	'priority.URGENT': 'Urgente',

	// Impact
	'impact.LOW': 'No Afecta',
	'impact.MEDIUM': 'Afecta Parcialmente',
	'impact.HIGH': 'Detiene la operación',

	// Campus
	'campus.CUCSUR_AUTLAN': 'Sede Principal',
	'campus.CUCSUR_ANONAS': 'Las Anonas',
	'campus.CUCSUR_EL_GRULLO': 'Edificio de Lic. en Artes',
	'campus.CUCSUR_POSGRADOS': 'Posgrados',
	'campus.CASA_UNIVERSITARIA_AUTLAN': 'Casa Universitaria',
	'campus.CAMPO_TORTUGUERO': 'Campo Tortuguero',
	'campus.LAS_URRACAS': 'Las Urracas',
	'campus.CUCSUR_ZONAS_COSTERAS': 'Zonas Costeras',

	// Categories
	'categories.ELECTRICAL': 'Eléctrica',
	'categories.PLUMBING': 'Plomería',
	'categories.AC': 'Climatización',
	'categories.COMPUTER': 'Cómputo',
	'categories.FURNITURE': 'Mobiliario',
	'categories.OTHER': 'Otro',
	'categories.WATER': 'Agua',
	'categories.CLEANING': 'Limpieza',
	'categories.SUPPLIES': 'Materiales',
	'categories.FURNITURE_LOAN': 'Mobiliario',

	// Technician specialties
	'specialties.ELECTRICAL': 'Electricista',
	'specialties.PLUMBING': 'Fontanero',
	'specialties.HVAC': 'Climatización',
	'specialties.COMPUTER': 'Soporte Técnico',
	'specialties.CLEANING': 'Intendencia',
	'specialties.GARDENING': 'Jardinería',
	'specialties.GENERAL': 'Mantenimiento General',

	// Department visibility, user status, report types
	'visibility.true': 'Público',
	'visibility.false': 'Privado',
	'userStatus.true': 'Activo',
	'userStatus.false': 'Inactivo',
	'reportTypes.FAULT': 'FALLAS',
	'reportTypes.SERVICE_REQUEST': 'SERVICIOS',
} as const;
