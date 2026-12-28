import { ReportStatus } from '@/types/domain.types';
import { IN_ATTENTION_STATUS_PARAM } from '@/utils/manager-home';

export type ManagerQueueMode = 'active' | 'history';

export const ACTIVE_MANAGER_STATUSES: ReportStatus[] = [
	ReportStatus.PENDING_APPROVAL,
	ReportStatus.APPROVED,
	ReportStatus.ASSIGNED,
	ReportStatus.IN_PROGRESS,
	ReportStatus.RESOLVED,
];

export const HISTORY_MANAGER_STATUSES: ReportStatus[] = [
	ReportStatus.CLOSED,
	ReportStatus.CANCELLED,
	ReportStatus.REJECTED,
];

export function getManagerQueueStatuses(mode: ManagerQueueMode): ReportStatus[] {
	return mode === 'history' ? HISTORY_MANAGER_STATUSES : ACTIVE_MANAGER_STATUSES;
}

export function resolveQueueModeForStatus(
	status?: ReportStatus | typeof IN_ATTENTION_STATUS_PARAM,
): ManagerQueueMode {
	if (status && HISTORY_MANAGER_STATUSES.includes(status as ReportStatus)) {
		return 'history';
	}
	return 'active';
}

export function resolveManagerQueueStatusParam(
	mode: ManagerQueueMode,
	selectedStatus?: ReportStatus | typeof IN_ATTENTION_STATUS_PARAM,
): string {
	if (selectedStatus) {
		if (
			mode === 'active' &&
			(selectedStatus === IN_ATTENTION_STATUS_PARAM ||
				ACTIVE_MANAGER_STATUSES.includes(selectedStatus as ReportStatus))
		) {
			return selectedStatus;
		}
		if (
			mode === 'history' &&
			HISTORY_MANAGER_STATUSES.includes(selectedStatus as ReportStatus)
		) {
			return selectedStatus;
		}
	}

	return getManagerQueueStatuses(mode).join(',');
}
