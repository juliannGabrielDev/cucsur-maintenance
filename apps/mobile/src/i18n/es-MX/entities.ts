export const entities = {
	// Users
	'users.card.areaLabel': 'Área',
	'users.card.noArea': 'Sin área',
	'users.detail.loadErrorTitle': 'No se pudo cargar el usuario',
	'users.detail.notFound': 'Usuario no encontrado',
	'users.detail.noDepartment': 'Sin Departamento',
	'users.detail.coordinates': 'Coordina: {names}',
	'users.detail.statusLabel': 'Estado',
	'users.detail.statusPlaceholder': 'Seleccionar estado...',
	'users.detail.newPasswordPlaceholder': 'Opcional (mínimo 6 caracteres)',
	'users.detail.saveError':
		'No se pudo actualizar la información de la cuenta. Inténtalo de nuevo.',
	'users.detail.deactivateTitle': 'Desactivar usuario',
	'users.detail.deactivateMessage':
		'¿Estás seguro de que deseas desactivar esta cuenta? El usuario dejará de poder acceder al sistema hasta que sea reactivado.',
	'users.detail.deactivateConfirm': 'Desactivar',

	// Departments
	'departments.card.assignedHead': 'Jefe Asignado',
	'departments.card.unassigned': 'Sin asignar',
	'departments.card.membersCount': '{count} Miembros',
	'departments.card.reportsCount': '{count} Reportes',
	'departments.card.pendingCount': '{count} pendientes',
	'departments.detail.loadErrorTitle': 'No se pudo cargar el área',
	'departments.detail.notFound': 'Área no encontrada',
	'departments.detail.membersCountLower': '{count} miembros',
	'departments.detail.reportsCountLower': '{count} reportes',
	'departments.detail.infoTitle': 'Información del Área',
	'departments.detail.nameLabel': 'Nombre',
	'departments.detail.visibilityLabel': 'Visibilidad',
	'departments.detail.visibilityPlaceholder': 'Seleccionar visibilidad...',
	'departments.detail.enrollmentCodeLabel': 'Código de inscripción',
	'departments.detail.requiresApprovalLabel': '¿Requiere aprobación?',
	'departments.detail.saveError':
		'No se pudo actualizar la información del área. Inténtalo de nuevo.',
} as const;
