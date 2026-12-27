export type ManagerHomeScope = 'ALL' | 'FAULT' | 'SERVICE_REQUEST';
export type ManagerHomePeriod = '' | '7d' | '1m' | '6m' | '1y';

export const MANAGER_HOME_PERIOD_LABELS: Record<
	Exclude<ManagerHomePeriod, ''>,
	string
> = {
	'7d': 'Últimos 7 días',
	'1m': 'Último mes',
	'6m': 'Últimos 6 meses',
	'1y': 'Último año',
};

export const MANAGER_HOME_PERIOD_OPTIONS: Array<{
	value: Exclude<ManagerHomePeriod, ''>;
	label: string;
}> = [
	{ value: '7d', label: MANAGER_HOME_PERIOD_LABELS['7d'] },
	{ value: '1m', label: MANAGER_HOME_PERIOD_LABELS['1m'] },
	{ value: '6m', label: MANAGER_HOME_PERIOD_LABELS['6m'] },
	{ value: '1y', label: MANAGER_HOME_PERIOD_LABELS['1y'] },
];

export const VALID_CAMPUSES = new Set([
	'CUCSUR_AUTLAN',
	'CUCSUR_ANONAS',
	'CUCSUR_EL_GRULLO',
	'CUCSUR_POSGRADOS',
	'CASA_UNIVERSITARIA_AUTLAN',
	'CAMPO_TORTUGUERO',
	'LAS_URRACAS',
	'CUCSUR_ZONAS_COSTERAS',
]);

export const VALID_REPORT_STATUSES = new Set([
	'PENDING_APPROVAL',
	'APPROVED',
	'REJECTED',
	'ASSIGNED',
	'IN_PROGRESS',
	'RESOLVED',
	'CLOSED',
	'CANCELLED',
]);

export const IN_ATTENTION_STATUS_PARAM = 'ASSIGNED,IN_PROGRESS' as const;

export type ManagerHomeStatsInput = {
	total?: number;
	pendingApproval?: number;
	inAttention?: number;
	escalated?: number;
	resolved?: number;
	byStatus?: Record<string, number>;
	avgResolutionTime?: number;
};

export type ManagerHomeSummary = {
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

export type ManagerAttentionCandidate = {
	id: string;
	status: string;
	priority?: string;
	assignedToId?: string | null;
	slaDeadline?: string | null;
	createdAt: string;
};

function extractCounts(stats?: ManagerHomeStatsInput | null) {
	return {
		porAsignar: stats?.byStatus?.APPROVED ?? 0,
		enAtencion: stats?.inAttention ?? 0,
		porVerificar: stats?.byStatus?.RESOLVED ?? 0,
		pendientesDeJefe: stats?.pendingApproval ?? 0,
		escalados: stats?.escalated ?? 0,
		resolved: stats?.resolved ?? 0,
		avgResolutionTime: stats?.avgResolutionTime ?? 0,
	};
}

export function combineManagerHomeStats(
	faults?: ManagerHomeStatsInput | null,
	services?: ManagerHomeStatsInput | null,
): ManagerHomeSummary {
	const f = extractCounts(faults);
	const s = extractCounts(services);

	const totalResolved = f.resolved + s.resolved;
	let avgResolutionTime = 0;
	if (totalResolved > 0) {
		avgResolutionTime =
			(f.avgResolutionTime * f.resolved +
				s.avgResolutionTime * s.resolved) /
			totalResolved;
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

const PRIORITY_RANK: Record<string, number> = {
	URGENT: 4,
	HIGH: 3,
	NORMAL: 2,
	LOW: 1,
};

export function selectAttentionReports<T extends ManagerAttentionCandidate>(
	reports: T[],
	nowMs = Date.now(),
	limit = 5,
): T[] {
	return reports
		.filter(
			(report) =>
				(report.status === 'APPROVED' && !report.assignedToId) ||
				report.status === 'RESOLVED',
		)
		.sort((a, b) => {
			const aOverdue = a.slaDeadline
				? new Date(a.slaDeadline).getTime() < nowMs
				: false;
			const bOverdue = b.slaDeadline
				? new Date(b.slaDeadline).getTime() < nowMs
				: false;
			if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;

			const aPriority = a.priority ? (PRIORITY_RANK[a.priority] ?? 0) : 0;
			const bPriority = b.priority ? (PRIORITY_RANK[b.priority] ?? 0) : 0;
			if (aPriority !== bPriority) return bPriority - aPriority;

			return (
				new Date(a.createdAt).getTime() -
				new Date(b.createdAt).getTime()
			);
		})
		.slice(0, limit);
}

export function buildManagerTabRoute(options: {
	scope: ManagerHomeScope;
	status: string;
	sede?: string;
	period?: ManagerHomePeriod;
	preferServices?: boolean;
}) {
	const useServices =
		options.scope === 'SERVICE_REQUEST' ||
		(options.scope === 'ALL' && Boolean(options.preferServices));
	const pathname = useServices
		? ('/(manager)/(tabs)/services' as const)
		: ('/(manager)/(tabs)/faults' as const);

	const params: Record<string, string> = {
		status: options.status,
	};
	if (options.sede) params.sede = options.sede;
	if (options.period) params.period = options.period;

	return { pathname, params };
}

function firstParam(raw?: string | string[]): string | undefined {
	if (Array.isArray(raw)) return raw[0];
	return raw;
}

export function parseManagerTabStatusParam(
	raw?: string | string[],
): string | undefined {
	const value = firstParam(raw)?.trim();
	if (!value) return undefined;
	if (value === IN_ATTENTION_STATUS_PARAM) return IN_ATTENTION_STATUS_PARAM;
	if (VALID_REPORT_STATUSES.has(value)) return value;
	return undefined;
}

export function parseManagerTabSedeParam(
	raw?: string | string[],
): string | undefined {
	const value = firstParam(raw)?.trim();
	if (!value) return undefined;
	return VALID_CAMPUSES.has(value) ? value : undefined;
}

export function parseManagerTabPeriodParam(
	raw?: string | string[],
): Exclude<ManagerHomePeriod, ''> | undefined {
	const value = firstParam(raw)?.trim();
	if (value === '7d' || value === '1m' || value === '6m' || value === '1y') {
		return value;
	}
	return undefined;
}
