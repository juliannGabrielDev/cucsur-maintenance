import type { ApiManagerReportStats, ApiReport } from '~/types/api';
import { Priority, ReportStatus, ReportType } from '~/types/domain.types';
import { STATUS_CONFIG } from '~/utils/labels';

export type ManagerScope = 'ALL' | ReportType;
export type ManagerPeriod = '' | '7d' | '1m' | '6m' | '1y';

export const PERIOD_LABELS: Record<Exclude<ManagerPeriod, ''>, string> = {
	'7d': 'Últimos 7 días',
	'1m': 'Último mes',
	'6m': 'Últimos 6 meses',
	'1y': 'Último año',
};

export const PERIOD_OPTIONS: Array<{ value: ManagerPeriod; label: string }> = [
	{ value: '', label: 'Todo el historial' },
	{ value: '7d', label: PERIOD_LABELS['7d'] },
	{ value: '1m', label: PERIOD_LABELS['1m'] },
	{ value: '6m', label: PERIOD_LABELS['6m'] },
	{ value: '1y', label: PERIOD_LABELS['1y'] },
];

export type ManagerDashboardSummary = {
	porAsignar: number;
	enAtencion: number;
	porVerificar: number;
	pendientesDeJefe: number;
	escalados: number;
	avgResolutionTime: number;
	faultsCountByKpi: {
		porAsignar: number;
		enAtencion: number;
		porVerificar: number;
		pendientesDeJefe: number;
	};
	servicesCountByKpi: {
		porAsignar: number;
		enAtencion: number;
		porVerificar: number;
		pendientesDeJefe: number;
	};
};

export function extractKpiCounts(stats?: ApiManagerReportStats | null) {
	return {
		porAsignar: stats?.byStatus?.[ReportStatus.APPROVED] ?? 0,
		enAtencion: stats?.inAttention ?? 0,
		porVerificar: stats?.byStatus?.[ReportStatus.RESOLVED] ?? 0,
		pendientesDeJefe: stats?.pendingApproval ?? 0,
		escalados: stats?.escalated ?? 0,
		resolved: stats?.resolved ?? 0,
		avgResolutionTime: stats?.avgResolutionTime ?? 0,
	};
}

export function combineManagerStats(
	faults?: ApiManagerReportStats | null,
	services?: ApiManagerReportStats | null,
): ManagerDashboardSummary {
	const f = extractKpiCounts(faults);
	const s = extractKpiCounts(services);

	const totalResolved = f.resolved + s.resolved;
	let avgResolutionTime = 0;
	if (totalResolved > 0) {
		avgResolutionTime =
			(f.avgResolutionTime * f.resolved + s.avgResolutionTime * s.resolved) / totalResolved;
	} else if (f.avgResolutionTime > 0 && s.avgResolutionTime > 0) {
		avgResolutionTime = (f.avgResolutionTime + s.avgResolutionTime) / 2;
	} else {
		avgResolutionTime = f.avgResolutionTime || s.avgResolutionTime || 0;
	}

	return {
		porAsignar: f.porAsignar + s.porAsignar,
		enAtencion: f.enAtencion + s.enAtencion,
		porVerificar: f.porVerificar + s.porVerificar,
		pendientesDeJefe: f.pendientesDeJefe + s.pendientesDeJefe,
		escalados: f.escalados + s.escalados,
		avgResolutionTime,
		faultsCountByKpi: {
			porAsignar: f.porAsignar,
			enAtencion: f.enAtencion,
			porVerificar: f.porVerificar,
			pendientesDeJefe: f.pendientesDeJefe,
		},
		servicesCountByKpi: {
			porAsignar: s.porAsignar,
			enAtencion: s.enAtencion,
			porVerificar: s.porVerificar,
			pendientesDeJefe: s.pendientesDeJefe,
		},
	};
}

export function formatResolutionTime(ms?: number | null): string {
	if (!ms || ms <= 0) return 'N/A';
	const minutes = ms / 60000;
	if (minutes < 60) return `${Math.round(minutes)}m`;
	const hours = minutes / 60;
	if (hours < 24) return `${hours.toFixed(1)}h`;
	const days = Math.floor(hours / 24);
	const remainingHours = Math.round(hours % 24);
	return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}

export function buildManagerQueueLink(params: {
	scope: ManagerScope;
	status: string;
	sede?: string;
	period?: ManagerPeriod;
	preferServices?: boolean;
}) {
	const useServices =
		params.scope === ReportType.SERVICE_REQUEST ||
		(params.scope === 'ALL' && Boolean(params.preferServices));
	const path = useServices ? '/manager/reports/services' : '/manager/reports/faults';

	const query: Record<string, string> = {
		status: params.status,
	};
	if (params.sede) query.sede = params.sede;
	if (params.period) query.period = params.period;

	return { path, query };
}

const PRIORITY_RANK: Record<string, number> = {
	[Priority.URGENT]: 4,
	[Priority.HIGH]: 3,
	[Priority.NORMAL]: 2,
	[Priority.LOW]: 1,
};

export function selectAttentionReports(
	reports: ApiReport[],
	nowMs = Date.now(),
	limit = 5,
): ApiReport[] {
	return reports
		.filter(
			(report) =>
				(report.status === ReportStatus.APPROVED && !report.assignedToId) ||
				report.status === ReportStatus.RESOLVED,
		)
		.sort((a, b) => {
			const aOverdue = a.slaDeadline ? new Date(a.slaDeadline).getTime() < nowMs : false;
			const bOverdue = b.slaDeadline ? new Date(b.slaDeadline).getTime() < nowMs : false;
			if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;

			const aPriority = PRIORITY_RANK[a.priority] ?? 0;
			const bPriority = PRIORITY_RANK[b.priority] ?? 0;
			if (aPriority !== bPriority) return bPriority - aPriority;

			return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
		})
		.slice(0, limit);
}

export function formatStatusFilterLabel(statusFilter: string): string {
	if (statusFilter === `${ReportStatus.ASSIGNED},${ReportStatus.IN_PROGRESS}`) {
		return 'En atención';
	}
	if (!statusFilter.includes(',')) {
		return STATUS_CONFIG[statusFilter as ReportStatus]?.label || statusFilter;
	}
	return statusFilter
		.split(',')
		.map((part) => STATUS_CONFIG[part.trim() as ReportStatus]?.label || part.trim())
		.join(', ');
}
