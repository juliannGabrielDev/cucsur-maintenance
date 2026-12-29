import { api } from '@/services/api';
import { departmentKeys } from './use-departments';
import {
	Campus,
	ImpactLevel,
	Priority,
	ReportCategory,
	ReportStatus,
	ReportType,
	ServiceCategory,
} from '@/types/domain.types';
import type {
	ApiCreateReportRequest,
	ApiCreateReportResponse,
	ApiCreateWorkLogRequest,
	ApiCreateWorkLogResponse,
	ApiReport,
	ApiReportsResponse,
} from '@/types/reports.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { resolveEvidenceIdsWithCache } from '@/utils/report-form';

export const reportKeys = {
	all: ['reports'] as const,
	lists: () => [...reportKeys.all, 'list'] as const,
	list: (params: ReportsListParams) =>
		[...reportKeys.lists(), params] as const,
	view: (id: string) => [...reportKeys.all, 'view', id] as const,
};

export async function uploadEvidenceImages(uris: string[]): Promise<string[]> {
	if (uris.length === 0) return [];

	const formData = new FormData();
	uris.forEach((uri, index) => {
		const filename = uri.split('/').pop() || `evidence_${index}.jpg`;
		formData.append('files', {
			uri,
			name: filename,
			type: 'image/jpeg',
		} as any);
	});

	const { data } = await api.post<{ ids: string[] }>(
		'/upload',
		formData,
		{
			headers: {
				'Content-Type': 'multipart/form-data',
			},
		},
	);

	return data.ids;
}

export async function createReport(
	payload: ApiCreateReportRequest,
): Promise<ApiCreateReportResponse> {
	const { data } = await api.post<ApiCreateReportResponse>(
		'/reports/create',
		payload,
	);
	return data;
}

export function useCreateReport() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({
			data,
			evidenceUris = [],
			uploadedEvidenceIds,
		}: {
			data: Omit<ApiCreateReportRequest, 'evidenceIds'>;
			evidenceUris?: string[];
			uploadedEvidenceIds?: Map<string, string>;
		}) => {
			const evidenceIds = uploadedEvidenceIds
				? await resolveEvidenceIdsWithCache(
						evidenceUris,
						uploadedEvidenceIds,
						uploadEvidenceImages,
					)
				: await uploadEvidenceImages(evidenceUris);

			return createReport({
				...data,
				evidenceIds,
			});
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: reportKeys.all });
		},
		meta: {
			errorMessage: 'No se pudo crear el reporte.',
		},
	});
}

interface ReportsListParams {
	page?: number;
	limit?: number;
	search?: string;
	type?: ReportType;
	status?: ReportStatus | string;
	category?: ReportCategory;
	sede?: Campus;
	priority?: Priority;
	impact?: ImpactLevel;
	departmentId?: string;
	period?: string;
	startDate?: string;
	endDate?: string;
}

export function useListReports(
	params: ReportsListParams = {
		type: ReportType.FAULT,
	},
) {
	const isServiceCategory =
		!!params.category &&
		Object.values(ServiceCategory).includes(
			params.category as ServiceCategory,
		);
	const queryParams =
		!params.type && isServiceCategory
			? { ...params, type: ReportType.SERVICE_REQUEST }
			: params;

	return useQuery({
		queryKey: reportKeys.list(queryParams),
		queryFn: async () => {
			const { data } = await api.get<ApiReportsResponse>(
				'/reports/list',
				{ params: queryParams },
			);
			return data;
		},
		meta: {
			errorMessage: 'No se pudo cargar la lista de reportes.',
		},
	});
}

export function useViewReport(id: string) {
	return useQuery({
		queryKey: reportKeys.view(id),
		queryFn: async () => {
			const { data } = await api.get<ApiReport>(`/reports/${id}/view`);
			return data;
		},
		meta: {
			errorMessage: 'No se pudo cargar el reporte.',
		},
	});
}

export type ReportTransitionStatus =
	| 'IN_PROGRESS'
	| 'RESOLVED'
	| 'CLOSED'
	| 'REOPENED'
	| 'CANCELLED'
	| 'APPROVED'
	| 'REJECTED';

const TRANSITION_ENDPOINTS: Record<ReportTransitionStatus, string> = {
	IN_PROGRESS: '/start',
	RESOLVED: '/resolve',
	CLOSED: '/close',
	REOPENED: '/reopen',
	CANCELLED: '/cancel',
	APPROVED: '/approve',
	REJECTED: '/reject',
};

export function useReportTransition(id: string) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({
			status,
			comment,
		}: {
			status: ReportTransitionStatus;
			comment?: string;
		}) => {
			const { data } = await api.patch<ApiReport>(
				`/reports/${id}${TRANSITION_ENDPOINTS[status]}`,
				comment ? { comment } : undefined,
			);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: reportKeys.view(id) });
			queryClient.invalidateQueries({ queryKey: reportKeys.all });
			queryClient.invalidateQueries({ queryKey: departmentKeys.my() });
			queryClient.invalidateQueries({ queryKey: ['faults-stats'] });
			queryClient.invalidateQueries({ queryKey: ['services-stats'] });
		},
		meta: {
			errorMessage: 'No se pudo actualizar el reporte.',
		},
	});
}

export function useAddWorkLog(id: string) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (
			payload: ApiCreateWorkLogRequest,
		): Promise<ApiCreateWorkLogResponse> => {
			const { data } = await api.post<ApiCreateWorkLogResponse>(
				`/reports/${id}/logs`,
				payload,
			);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: reportKeys.view(id) });
		},
		meta: {
			errorMessage: 'No se pudo agregar el registro de trabajo.',
		},
	});
}

/**
 * Asigna (o reasigna) un técnico a un reporte.
 */
export function useAssignReport(id: string) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({
			assignedToId,
			comment,
			isReassign = false,
		}: {
			assignedToId: string;
			comment?: string;
			isReassign?: boolean;
		}) => {
			const endpoint = isReassign ? 'reassign' : 'assign';
			const { data } = await api.patch<ApiReport>(
				`/reports/${id}/${endpoint}`,
				comment ? { assignedToId, comment } : { assignedToId },
			);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: reportKeys.view(id) });
			queryClient.invalidateQueries({ queryKey: reportKeys.all });
			queryClient.invalidateQueries({ queryKey: departmentKeys.my() });
			queryClient.invalidateQueries({ queryKey: ['faults-stats'] });
			queryClient.invalidateQueries({ queryKey: ['services-stats'] });
		},
		meta: {
			errorMessage: 'No se pudo asignar el técnico.',
		},
	});
}

/**
 * Actualiza la prioridad de un reporte (solo Manager).
 */
export function useUpdateReportPriority(id: string) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (priority: Priority) => {
			const { data } = await api.patch<ApiReport>(
				`/reports/${id}/priority`,
				{ priority },
			);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: reportKeys.view(id) });
			queryClient.invalidateQueries({ queryKey: reportKeys.all });
		},
		meta: {
			errorMessage: 'No se pudo actualizar la prioridad.',
		},
	});
}
