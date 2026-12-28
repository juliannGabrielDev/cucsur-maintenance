import { ReportStatus } from '~/types/domain.types';
import type { ApiStatusHistoryItem } from '~/types/reports.types';

export function getLatestReopenEntry(
	statusHistory?: ApiStatusHistoryItem[] | null,
): ApiStatusHistoryItem | null {
	if (!statusHistory || statusHistory.length < 2) return null;

	const chronological = [...statusHistory].sort(
		(a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
	);

	let latestReopen: ApiStatusHistoryItem | null = null;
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

	return latestReopen;
}

export function isReopenedReport(report?: {
	status?: ReportStatus | string;
	isReopened?: boolean;
	statusHistory?: ApiStatusHistoryItem[] | null;
} | null): boolean {
	if (!report || report.status !== ReportStatus.IN_PROGRESS) return false;
	return Boolean(report.isReopened || getLatestReopenEntry(report.statusHistory));
}
