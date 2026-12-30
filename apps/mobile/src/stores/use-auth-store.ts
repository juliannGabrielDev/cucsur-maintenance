import {
	api,
	refreshAccessToken,
	setTokenUpdatedHandler,
	setUnauthorizedHandler,
} from '@/services/api';
import { User } from '@/types/auth.types';
import { resolveMobileDeviceLabel } from '@/utils/settings';
import { REFRESH_TOKEN_STORAGE_KEY } from '@/utils/token-refresh';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';
import { Platform } from 'react-native';
import { create } from 'zustand';

interface AuthState {
	user: User | null;
	token: string | null;
	isLoading: boolean;
	isAuthenticated: boolean;
	login: (credentials: { email: string; password: string }) => Promise<void>;
	logout: (logoutAll?: boolean) => Promise<void>;
	clearLocalSession: () => Promise<void>;
	restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
	user: null,
	token: null,
	isLoading: true,
	isAuthenticated: false,

	restoreSession: async () => {
		try {
			const storedToken = await SecureStore.getItemAsync('token');
			const storedRefreshToken = await SecureStore.getItemAsync(
				REFRESH_TOKEN_STORAGE_KEY,
			);
			const storedUser = await SecureStore.getItemAsync('user');

			if (storedToken && storedUser) {
				let isAccessValid = false;
				try {
					const decoded: { exp: number } = jwtDecode(storedToken);
					isAccessValid = decoded.exp > Date.now() / 1000;
				} catch {
					isAccessValid = false;
				}

				if (isAccessValid) {
					set({
						token: storedToken,
						user: JSON.parse(storedUser),
						isAuthenticated: true,
						isLoading: false,
					});
					return;
				}

				if (storedRefreshToken) {
					const freshToken = await refreshAccessToken();
					if (freshToken) {
						set({
							token: freshToken,
							user: JSON.parse(storedUser),
							isAuthenticated: true,
							isLoading: false,
						});
						return;
					}
				}
			}
		} catch (error) {
			console.error('Error restaurando sesión:', error);
		}

		await SecureStore.deleteItemAsync('token');
		await SecureStore.deleteItemAsync(REFRESH_TOKEN_STORAGE_KEY);
		await SecureStore.deleteItemAsync('user');

		set({
			user: null,
			token: null,
			isAuthenticated: false,
			isLoading: false,
		});
	},

	login: async (credentials) => {
		const deviceLabel = resolveMobileDeviceLabel({
			os: Platform.OS,
			modelName: Device.modelName,
			brand: Device.brand,
		});
		const { data } = await api.post('/auth/login', {
			...credentials,
			deviceLabel,
		});

		await SecureStore.setItemAsync('token', data.token);
		if (data.refreshToken) {
			await SecureStore.setItemAsync(
				REFRESH_TOKEN_STORAGE_KEY,
				data.refreshToken,
			);
		}
		await SecureStore.setItemAsync('user', JSON.stringify(data.user));

		set({
			user: data.user,
			token: data.token,
			isAuthenticated: true,
		});
	},

	clearLocalSession: async () => {
		try {
			await SecureStore.deleteItemAsync('token');
			await SecureStore.deleteItemAsync(REFRESH_TOKEN_STORAGE_KEY);
			await SecureStore.deleteItemAsync('user');
		} catch (error) {
			console.error('Error al limpiar credenciales locales:', error);
		} finally {
			set({
				user: null,
				token: null,
				isAuthenticated: false,
			});
		}
	},

	logout: async (logoutAll = false) => {
		try {
			const refreshToken = await SecureStore.getItemAsync(
				REFRESH_TOKEN_STORAGE_KEY,
			);
			if (refreshToken) {
				await api.post('/auth/logout', {
					refreshToken,
					...(logoutAll ? { logoutAll: true } : {}),
				});
			}
		} catch {
			// Best-effort revocation; always clear local credentials.
		} finally {
			await useAuthStore.getState().clearLocalSession();
		}
	},
}));

setTokenUpdatedHandler((token) => {
	useAuthStore.setState({ token });
});
setUnauthorizedHandler(() => useAuthStore.getState().clearLocalSession());
