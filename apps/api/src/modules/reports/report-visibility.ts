import { ForbiddenException } from '@nestjs/common';
import { Prisma, Report, Role } from '@prisma/client';
import type { ActiveUser } from '@/interface/active-user.interface';

export function fullReportScope(
	user: Pick<ActiveUser, 'id' | 'role'>,
): Prisma.ReportWhereInput {
	switch (user.role) {
		case Role.MANAGER:
			return {};
		case Role.MEMBER:
			return { createdById: user.id };
		case Role.DEPARTMENT_HEAD:
			return { department: { headUserId: user.id } };
		case Role.TECHNICIAN:
			return {
				OR: [{ assignedToId: user.id }, { createdById: user.id }],
			};
		default:
			throw new ForbiddenException(
				'No tiene permisos para ver reportes.',
			);
	}
}

export function isSpecialtyQueuePreview(
	user: ActiveUser,
	report: Pick<Report, 'assignedToId' | 'createdById'>,
) {
	return (
		user.role === Role.TECHNICIAN &&
		report.assignedToId !== user.id &&
		report.createdById !== user.id
	);
}

export function specialtyQueuePreview(
	report: Pick<
		Report,
		| 'id'
		| 'type'
		| 'category'
		| 'subject'
		| 'sede'
		| 'location'
		| 'status'
		| 'priority'
		| 'impact'
		| 'createdAt'
		| 'updatedAt'
		| 'slaDeadline'
		| 'departmentId'
	> & {
		department: { id: string; name: string } | null;
	},
) {
	const {
		id,
		type,
		category,
		subject,
		sede,
		location,
		status,
		priority,
		impact,
		createdAt,
		updatedAt,
		slaDeadline,
		departmentId,
		department,
	} = report;
	return {
		id,
		type,
		category,
		subject,
		sede,
		location,
		status,
		priority,
		impact,
		createdAt,
		updatedAt,
		slaDeadline,
		departmentId,
		department,
		queuePreview: true,
		description: '',
		createdById: null,
		createdBy: null,
		assignedToId: null,
		assignedTo: null,
		evidenceUrls: [],
		statusHistory: [],
		workLogs: [],
	};
}
