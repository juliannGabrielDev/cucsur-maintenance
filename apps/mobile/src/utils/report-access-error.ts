export type ReportDetailErrorKind = 'forbidden' | 'not-found' | 'error';

export interface ReportDetailErrorState {
	kind: ReportDetailErrorKind;
	title: string;
	description: string;
}

export interface RoleReportReturnRoute {
	href: string;
	label: string;
}

export function getHttpStatusFromError(error: unknown): number | null {
	if (!error || typeof error !== 'object') return null;
	const candidate = error as {
		statusCode?: unknown;
		status?: unknown;
		response?: { status?: unknown };
	};
	const raw =
		candidate.response?.status ?? candidate.statusCode ?? candidate.status;
	return typeof raw === 'number' ? raw : null;
}

export function getReportDetailErrorState(
	error: unknown,
): ReportDetailErrorState {
	const status = getHttpStatusFromError(error);
	if (status === 403) {
		return {
			kind: 'forbidden',
			title: 'Acceso restringido',
			description: 'Este reporte fue reasignado o ya no tienes acceso.',
		};
	}
	if (status === 404) {
		return {
			kind: 'not-found',
			title: 'Reporte no encontrado',
			description: 'El reporte solicitado no existe.',
		};
	}
	return {
		kind: 'error',
		title: 'No se pudo cargar el reporte',
		description: 'Ocurrió un problema de conexión con el servidor.',
	};
}

export function getRoleReportReturnRoute(
	role?: string | null,
): RoleReportReturnRoute {
	switch (role) {
		case 'MANAGER':
			return {
				href: '/(manager)/(tabs)/faults',
				label: 'Volver a Reportes',
			};
		case 'DEPARTMENT_HEAD':
			return {
				href: '/(head)/(tabs)',
				label: 'Volver a Reportes',
			};
		case 'TECHNICIAN':
			return {
				href: '/(technician)/(tabs)',
				label: 'Volver a Tareas',
			};
		default:
			return {
				href: '/(member)/(tabs)',
				label: 'Volver a Mis Reportes',
			};
	}
}
