import { api } from '@/services/api';
import { ApiSuccessResponse } from '@/types/common.types';
import {
	ApiDepartment,
	ApiDepartmentsListResponse,
	ApiUpdateDepartmentRequest,
} from '@/types/departments.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const departmentKeys = {
	all: ['departments'] as const,
	lists: () => [...departmentKeys.all, 'list'] as const,
	list: (params: DepartmentListParams) =>
		[...departmentKeys.lists(), params] as const,
	my: () => [...departmentKeys.all, 'my'] as const,
	view: (id: string) => [...departmentKeys.all, 'view', id] as const,
};

interface DepartmentListParams {
	page?: number;
	search?: string;
	isPublic?: boolean;
}

export function useListDepartments(params: DepartmentListParams = {}) {
	return useQuery({
		queryKey: departmentKeys.list(params),
		queryFn: async () => {
			const { data } = await api.get<ApiDepartmentsListResponse>(
				'/departments/list',
				{ params },
			);
			return data;
		},
		meta: {
			errorMessage: 'No se pudo cargar la lista de departamentos.',
		},
	});
}

export function useMyDepartments(enabled = true) {
	return useQuery({
		queryKey: departmentKeys.my(),
		queryFn: async () => {
			const { data } = await api.get<ApiDepartment[]>('/departments/my');
			return data;
		},
		enabled,
		meta: {
			errorMessage: 'No se pudieron cargar tus áreas asignadas.',
		},
	});
}

export function useViewDepartment(id: string) {
	return useQuery({
		queryKey: departmentKeys.view(id),
		queryFn: async () => {
			const { data } = await api.get<ApiDepartment>(
				`/departments/${id}/view`,
			);
			return data;
		},
		enabled: !!id,
		meta: {
			errorMessage: 'No se pudo cargar la información del Área.',
		},
	});
}

export function useUpdateDepartment(id: string) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (updatedData: ApiUpdateDepartmentRequest) => {
			const { data } = await api.patch<ApiSuccessResponse>(
				`/departments/${id}/edit`,
				updatedData,
			);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: departmentKeys.view(id),
			});
			queryClient.invalidateQueries({
				queryKey: departmentKeys.lists(),
			});
			queryClient.invalidateQueries({
				queryKey: departmentKeys.my(),
			});
		},
		meta: {
			errorMessage: 'No se pudo actualizar el departamento.',
		},
	});
}
