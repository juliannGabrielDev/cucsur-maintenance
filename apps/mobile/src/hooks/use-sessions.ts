import { api } from '@/services/api';
import { REFRESH_TOKEN_STORAGE_KEY } from '@/utils/token-refresh';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';

export interface ActiveSessionItem {
	familyId: string;
	deviceLabel: string | null;
	createdAt: string;
	expiresAt: string;
	isCurrent: boolean;
}

export const sessionKeys = {
	all: ['auth', 'sessions'] as const,
};

export function useActiveSessions(enabled: boolean) {
	return useQuery({
		queryKey: sessionKeys.all,
		enabled,
		queryFn: async () => {
			const refreshToken = await SecureStore.getItemAsync(
				REFRESH_TOKEN_STORAGE_KEY,
			);
			const { data } = await api.get<{ sessions: ActiveSessionItem[] }>(
				'/auth/sessions',
				{
					headers: refreshToken
						? { 'x-refresh-token': refreshToken }
						: undefined,
				},
			);
			return data.sessions ?? [];
		},
	});
}

export function useRevokeSession() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (familyId: string) => {
			const { data } = await api.delete<{ success: boolean }>(
				`/auth/sessions/${encodeURIComponent(familyId)}`,
			);
			return data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
		},
		meta: {
			errorMessage: 'No se pudo cerrar la sesión seleccionada.',
		},
	});
}
