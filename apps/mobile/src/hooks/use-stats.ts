import { api } from '@/services/api';
import type { Campus } from '@/types/domain.types';
import {
	ApiDepartmentsStats,
	ApiReportsStats,
	ApiUsersStats,
} from '@/types/stats.types';
import { useQuery } from '@tanstack/react-query';

export type ReportStatsQueryOptions = {
	departmentId?: string;
	sede?: Campus;
	period?: '7d' | '1m' | '6m' | '1y';
	enabled?: boolean;
};

function normalizeReportStatsOptions(
	departmentIdOrOptions?: string | ReportStatsQueryOptions,
): ReportStatsQueryOptions {
	if (typeof departmentIdOrOptions === 'string') {
		return { departmentId: departmentIdOrOptions };
	}
	return departmentIdOrOptions ?? {};
}

// ==========================================
// get departments stats
// ==========================================
export const useDepartmentsStats = () => {
	return useQuery({
		queryKey: ['departments-stats'],
		queryFn: async () => {
			const response: { data: ApiDepartmentsStats } =
				await api.get<ApiDepartmentsStats>('/departments/stats');
			return response.data;
		},
		meta: {
			errorMessage:
				'No se pudo obtener las estadísticas de los departamentos.',
		},
	});
};

// ==========================================
// get users stats
// ==========================================
export const useUsersStats = <T extends ApiUsersStats = ApiUsersStats>(
	departmentId?: string,
) => {
	return useQuery<T>({
		queryKey: ['users-stats', departmentId ?? null],
		queryFn: async () => {
			const response: { data: T } = await api.get<T>('/users/stats', {
				params: departmentId ? { departmentId } : undefined,
			});
			return response.data;
		},
		meta: {
			errorMessage:
				'No se pudo obtener las estadísticas de los usuarios.',
		},
	});
};

// ==========================================
// get faults stats
// ==========================================
export const useFaultsStats = <
	T extends ApiReportsStats = ApiReportsStats,
>(
	departmentIdOrOptions?: string | ReportStatsQueryOptions,
) => {
	const { departmentId, sede, period, enabled = true } =
		normalizeReportStatsOptions(departmentIdOrOptions);
	const params = {
		...(departmentId ? { departmentId } : {}),
		...(sede ? { sede } : {}),
		...(period ? { period } : {}),
	};

	return useQuery<T>({
		queryKey: [
			'faults-stats',
			departmentId ?? null,
			sede ?? null,
			period ?? null,
		],
		enabled,
		queryFn: async () => {
			const response: { data: T } = await api.get<T>(
				'/reports/faults/stats',
				{
					params: Object.keys(params).length > 0 ? params : undefined,
				},
			);
			return response.data;
		},
		meta: {
			errorMessage:
				'No se pudo obtener las estadísticas de las fallas de mantenimiento.',
		},
	});
};

// ==========================================
// get services stats
// ==========================================
export const useServicesStats = <
	T extends ApiReportsStats = ApiReportsStats,
>(
	departmentIdOrOptions?: string | ReportStatsQueryOptions,
) => {
	const { departmentId, sede, period, enabled = true } =
		normalizeReportStatsOptions(departmentIdOrOptions);
	const params = {
		...(departmentId ? { departmentId } : {}),
		...(sede ? { sede } : {}),
		...(period ? { period } : {}),
	};

	return useQuery<T>({
		queryKey: [
			'services-stats',
			departmentId ?? null,
			sede ?? null,
			period ?? null,
		],
		enabled,
		queryFn: async () => {
			const response: { data: T } = await api.get<T>(
				'/reports/services/stats',
				{
					params: Object.keys(params).length > 0 ? params : undefined,
				},
			);
			return response.data;
		},
		meta: {
			errorMessage:
				'No se pudo obtener las estadísticas de los servicios.',
		},
	});
};
