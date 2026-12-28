import { ReportStatus } from '@/types/domain.types';

export interface ReopenHistoryEntry {
	status: ReportStatus;
	comment: string | null;
	createdAt: string;
	changedBy?: { name: string } | null;
}

export function getLatestReopenReason<T extends ReopenHistoryEntry>(
	status: ReportStatus,
	statusHistory?: T[] | null,
): T | null {
	if (status !== ReportStatus.IN_PROGRESS || !statusHistory || statusHistory.length < 2) {
		return null;
	}

	const chronological = [...statusHistory].sort(
		(a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
	);

	let latestReopen: T | null = null;
	for (let i = 1; i < chronological.length; i++) {
		const previous = chronological[i - 1];
		const current = chronological[i];
		if (
			previous?.status === ReportStatus.RESOLVED &&
			current?.status === ReportStatus.IN_PROGRESS
		) {
			latestReopen = current;
		}
	}

	return latestReopen?.comment?.trim() ? latestReopen : null;
}
