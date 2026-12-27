import { ReportStatus } from '@/types/domain.types';

export interface RejectionHistoryEntry {
	status: ReportStatus;
	comment: string | null;
	createdAt: string;
	changedBy?: { name: string } | null;
}

export function getLatestRejectionReason<T extends RejectionHistoryEntry>(
	status: ReportStatus,
	statusHistory?: T[] | null,
): T | null {
	if (status !== ReportStatus.REJECTED || !statusHistory?.length) return null;
	const rejectedEntries = statusHistory
		.filter((entry) => entry.status === ReportStatus.REJECTED && entry.comment?.trim())
		.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
	return rejectedEntries[0] ?? null;
}
