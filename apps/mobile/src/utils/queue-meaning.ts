import { ReportStatus, Role } from '@/types/domain.types';

export const SPECIALTY_PREVIEW_LABEL = 'Vista previa · Sin asignar';

export interface SpecialtyPreviewSubject {
	status: ReportStatus;
	queuePreview?: boolean;
	assignedToId?: string | null;
	createdById?: string | null;
}

export interface SpecialtyPreviewActor {
	id?: string | null;
	role?: Role | null;
}

export function isTechnicianSpecialtyPreview(
	report: SpecialtyPreviewSubject,
	user?: SpecialtyPreviewActor | null,
): boolean {
	if (user?.role !== Role.TECHNICIAN) return false;
	if (report.queuePreview) return true;
	return (
		Boolean(user.id) &&
		report.status === ReportStatus.APPROVED &&
		!report.assignedToId &&
		report.createdById !== user.id
	);
}
