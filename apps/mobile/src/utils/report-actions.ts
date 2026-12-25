import { ReportStatus, ReportType, Role } from '@/types/domain.types';

export interface ReportActionSubject {
	type: ReportType;
	status: ReportStatus;
	createdById?: string | null;
	assignedToId?: string | null;
}

export interface ReportActionActor {
	id?: string | null;
	role?: Role | null;
}

export interface ReportActionPermissions {
	canApprove: boolean;
	canReject: boolean;
	canStart: boolean;
	canResolve: boolean;
	canClose: boolean;
	canReopen: boolean;
	canCancel: boolean;
	canAssign: boolean;
	canReassign: boolean;
	canAddWorkLog: boolean;
	canEditPriority: boolean;
}

const TERMINAL_STATUSES = new Set<ReportStatus>([
	ReportStatus.CLOSED,
	ReportStatus.CANCELLED,
	ReportStatus.REJECTED,
]);

export function getReportActionPermissions(
	report: ReportActionSubject,
	user?: ReportActionActor | null,
): ReportActionPermissions {
	const role = user?.role ?? null;
	const userId = user?.id ?? null;

	const isManager = role === Role.MANAGER;
	const isHead = role === Role.DEPARTMENT_HEAD;
	const isTechnician = role === Role.TECHNICIAN;
	const isCreator = Boolean(userId && report.createdById === userId);
	const isAssignedTechnician =
		isTechnician && Boolean(userId && report.assignedToId === userId);

	return {
		canApprove:
			report.status === ReportStatus.PENDING_APPROVAL &&
			report.type === ReportType.FAULT &&
			(isManager || isHead),
		canReject:
			(isHead && report.status === ReportStatus.PENDING_APPROVAL) ||
			(isManager &&
				(report.status === ReportStatus.PENDING_APPROVAL ||
					report.status === ReportStatus.APPROVED)),
		canStart:
			report.status === ReportStatus.ASSIGNED &&
			(isManager || isAssignedTechnician),
		canResolve:
			report.status === ReportStatus.IN_PROGRESS &&
			(isManager || isAssignedTechnician),
		canClose: report.status === ReportStatus.RESOLVED && isManager,
		canReopen: report.status === ReportStatus.RESOLVED && isManager,
		canCancel: isManager
			? report.status === ReportStatus.PENDING_APPROVAL ||
				report.status === ReportStatus.APPROVED
			: report.status === ReportStatus.PENDING_APPROVAL && isCreator,
		canAssign:
			!report.assignedToId &&
			isManager &&
			report.status === ReportStatus.APPROVED,
		canReassign:
			Boolean(report.assignedToId) &&
			isManager &&
			(report.status === ReportStatus.APPROVED ||
				report.status === ReportStatus.ASSIGNED ||
				report.status === ReportStatus.IN_PROGRESS),
		canAddWorkLog:
			isAssignedTechnician &&
			(report.status === ReportStatus.ASSIGNED ||
				report.status === ReportStatus.IN_PROGRESS),
		canEditPriority: isManager && !TERMINAL_STATUSES.has(report.status),
	};
}
