import { ReportStatus, ReportType, Role } from '~/types/domain.types';
import type { ApiReport } from '~/types/reports.types';

export type ReportGuidanceTone = 'info' | 'warning' | 'success' | 'danger' | 'neutral';

export type ReportGuidance = {
	owner: string;
	nextAction: string;
	isFinal?: boolean;
	tone: ReportGuidanceTone;
	recoveryCta?: {
		label: string;
		to: string;
	};
};

export function getNewReportPath(type: ReportType, role?: Role | string): string {
	const isFault = type === ReportType.FAULT;

	switch (role) {
		case Role.MANAGER:
			return isFault ? '/manager/reports/faults/new' : '/manager/reports/services/new';
		case Role.DEPARTMENT_HEAD:
			return isFault ? '/head/reports/new-fault' : '/head/reports/new-service';
		case Role.TECHNICIAN:
			return isFault ? '/technician/reports/new-fault' : '/technician/reports/new-service';
		case Role.MEMBER:
		default:
			return isFault ? '/member/reports/new-fault' : '/member/reports/new-service';
	}
}

export function getReportGuidance(
	report: Pick<
		ApiReport,
		'status' | 'type' | 'createdById' | 'assignedToId' | 'assignedTo' | 'queuePreview'
	>,
	role?: Role | string,
	currentUserId?: string | null,
): ReportGuidance {
	const isManager = role === Role.MANAGER;
	const isHead = role === Role.DEPARTMENT_HEAD;
	const isTechnician = role === Role.TECHNICIAN;
	const isMember = role === Role.MEMBER;
	const isCreator = Boolean(currentUserId && report.createdById === currentUserId);
	const isAssignedToMe = Boolean(
		isTechnician && currentUserId && report.assignedToId === currentUserId,
	);
	const assignedOwner = report.assignedTo?.name
		? `Técnico asignado (${report.assignedTo.name})`
		: 'Técnico asignado';

	switch (report.status) {
		case ReportStatus.PENDING_APPROVAL:
			return {
				owner: 'Jefe de Departamento',
				nextAction: isHead
					? 'Revisa el reporte y aprueba o rechaza indicando el motivo.'
					: isManager
						? 'Esperando revisión del Jefe de Departamento o escalación automática por SLA.'
						: 'Esperando revisión del Jefe de Departamento. Puedes cancelar mientras siga pendiente.',
				tone: 'warning',
			};

		case ReportStatus.APPROVED:
			if (report.queuePreview) {
				return {
					owner: 'Servicios Generales',
					nextAction:
						'Falla disponible en tu especialidad. Servicios Generales asignará a un técnico.',
					tone: 'info',
				};
			}
			return {
				owner: 'Servicios Generales',
				nextAction: isManager
					? report.assignedToId
						? 'Revisa la asignación actual o continúa el seguimiento operativo.'
						: 'Asigna un técnico activo para atender este reporte.'
					: 'En cola de asignación de Servicios Generales.',
				tone: 'info',
			};

		case ReportStatus.ASSIGNED:
			return {
				owner: assignedOwner,
				nextAction: isAssignedToMe
					? 'Inicia el trabajo cuando estés listo y registra avances en la bitácora.'
					: isManager
						? 'Esperando que el técnico inicie la atención. Puedes reasignar si es necesario.'
						: 'Esperando que el técnico asignado inicie la atención.',
				tone: 'info',
			};

		case ReportStatus.IN_PROGRESS:
			return {
				owner: assignedOwner,
				nextAction: isAssignedToMe
					? 'Registra avances en la bitácora y marca como resuelto al finalizar.'
					: isManager
						? 'El técnico está trabajando en este reporte. Revisa la bitácora para seguimiento.'
						: 'El técnico está atendiendo este reporte.',
				tone: 'info',
			};

		case ReportStatus.RESOLVED:
			return {
				owner: 'Servicios Generales',
				nextAction: isManager
					? 'Verifica la solución para cerrar el reporte o reábrelo indicando el motivo.'
					: 'Pendiente de verificación por Servicios Generales.',
				tone: 'success',
			};

		case ReportStatus.CLOSED:
			return {
				owner: 'Sin acción pendiente',
				nextAction:
					'Este reporte fue verificado y cerrado. Se conserva en el historial para consulta.',
				isFinal: true,
				tone: 'neutral',
			};

		case ReportStatus.CANCELLED:
			return {
				owner: 'Sin acción pendiente',
				nextAction:
					'Este reporte fue cancelado. Se conserva en el historial para consulta.',
				isFinal: true,
				tone: 'neutral',
			};

		case ReportStatus.REJECTED: {
			const canSubmitNew = isMember || isCreator;
			return {
				owner: 'Sin acción pendiente (estado definitivo)',
				nextAction: canSubmitNew
					? 'El rechazo es definitivo y este reporte no puede reabrirse. Si el problema persiste, envía uno nuevo.'
					: 'El rechazo es definitivo. La persona solicitante deberá crear un nuevo reporte si aún lo requiere.',
				isFinal: true,
				tone: 'danger',
				recoveryCta: canSubmitNew
					? {
							label:
								report.type === ReportType.SERVICE_REQUEST
									? 'Solicitar nuevo servicio'
									: 'Reportar nueva falla',
							to: getNewReportPath(report.type, role),
						}
					: undefined,
			};
		}

		default:
			return {
				owner: 'Servicios Generales',
				nextAction: 'Consulta el historial para conocer el estado actual del reporte.',
				tone: 'neutral',
			};
	}
}
