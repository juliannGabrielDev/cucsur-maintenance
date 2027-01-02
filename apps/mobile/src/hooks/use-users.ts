import { api } from '@/services/api';
import { useAuthStore } from '@/stores/use-auth-store';
import { ApiSuccessResponse } from '@/types/common.types';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import {
	ApiUpdateAccountRequest,
	ApiUpdateAvatarRequest,
	ApiUpdateProfileRequest,
	ApiUser,
	ApiUsersListResponse,
} from '@/types/users.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';

const userKeys = {
	all: ['users'] as const,
	lists: () => [...userKeys.all, 'list'] as const,
	list: (params: UserListParams) => [...userKeys.lists(), params] as const,
	view: (id: string) => [...userKeys.all, 'view', id] as const,
};

export interface UserListParams {
	page?: number;
	search?: string;
	role?: Role;
	departmentId?: string;
	isActive?: boolean;
	specialty?: TechnicianSpecialty;
	specianty?: TechnicianSpecialty;
}

export function useListUsers(params: UserListParams = {}) {
	const queryParams = {
		...params,
		specialty: params.specialty ?? params.specianty,
	};

	return useQuery({
		queryKey: userKeys.list(queryParams),
		queryFn: async () => {
			const { data } = await api.get<ApiUsersListResponse>(
				'/users/list',
				{
					params: queryParams,
				},
			);
			return data;
		},
		meta: {
			errorMessage: 'No se pudo cargar la lista de usuarios.',
		},
	});
}

export function useViewUser(id: string) {
	return useQuery({
		queryKey: userKeys.view(id),
		queryFn: async () => {
			const { data } = await api.get<ApiUser>(`/users/${id}/view`);
			return data;
		},
		meta: {
			errorMessage: 'No se pudo cargar la información del usuario.',
		},
	});
}

export const useUpdateMyProfile = () => {
	return useMutation({
		mutationFn: async (updatedData: ApiUpdateProfileRequest) => {
			const { data } = await api.patch<ApiUser>(
				'/users/me/edit',
				updatedData,
			);
			return data;
		},
		onSuccess: async (updatedUser) => {
			await SecureStore.setItemAsync('user', JSON.stringify(updatedUser));

			useAuthStore.setState({ user: updatedUser });
		},
		meta: {
			errorMessage: 'No se pudo actualizar tu perfil.',
		},
	});
};

export const useCancelPendingEmailChange = () => {
	return useMutation({
		mutationFn: async () => {
			const { data } = await api.post<ApiSuccessResponse>(
				'/users/me/cancel-email-change',
			);
			return data;
		},
		onSuccess: async () => {
			const current = useAuthStore.getState().user;
			if (current) {
				const updated = { ...current, pendingEmail: null };
				await SecureStore.setItemAsync('user', JSON.stringify(updated));
				useAuthStore.setState({ user: updated });
			}
		},
		meta: {
			errorMessage: 'No se pudo cancelar el cambio de correo.',
		},
	});
};

export const useUpdateMyAvatar = () => {
	return useMutation({
		mutationFn: async (avatarData: ApiUpdateAvatarRequest) => {
			const { data } = await api.patch<ApiUser>(
				'/users/me/avatar',
				avatarData,
			);
			return data;
		},
		onSuccess: async (updatedUser) => {
			await SecureStore.setItemAsync('user', JSON.stringify(updatedUser));

			useAuthStore.setState({ user: updatedUser });
		},
		meta: {
			errorMessage: 'No se pudo actualizar tu perfil.',
		},
	});
};

export const useUploadMyAvatarPhoto = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (uri: string) => {
			const formData = new FormData();
			formData.append('file', {
				uri,
				name: 'avatar.jpg',
				type: 'image/jpeg',
			} as any);

			const { data } = await api.put<ApiUser>(
				'/users/me/avatar-photo',
				formData,
				{
					headers: {
						'Content-Type': 'multipart/form-data',
					},
				},
			);
			return data;
		},
		onSuccess: async (updatedUser) => {
			await SecureStore.setItemAsync('user', JSON.stringify(updatedUser));
			useAuthStore.setState({ user: updatedUser });
			queryClient.invalidateQueries({ queryKey: userKeys.all });
		},
	});
};

export const useDeleteMyAvatarPhoto = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async () => {
			const { data } = await api.delete<{ avatarPhotoUrl: null }>(
				'/users/me/avatar-photo',
			);
			return data;
		},
		onSuccess: async () => {
			const current = useAuthStore.getState().user;
			if (current) {
				const updated = { ...current, avatarPhotoUrl: null };
				await SecureStore.setItemAsync('user', JSON.stringify(updated));
				useAuthStore.setState({ user: updated });
			}
			queryClient.invalidateQueries({ queryKey: userKeys.all });
		},
	});
};

export const useUpdateUserAccount = (id: string) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (updatedData: ApiUpdateAccountRequest) => {
			const { data } = await api.patch<ApiSuccessResponse>(
				`/users/${id}/edit`,
				updatedData,
			);
			return data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: userKeys.view(id),
			});
			queryClient.invalidateQueries({
				queryKey: userKeys.lists(),
			});
		},
		meta: {
			errorMessage: 'No se pudo actualizar la cuenta del usuario.',
		},
	});
};
