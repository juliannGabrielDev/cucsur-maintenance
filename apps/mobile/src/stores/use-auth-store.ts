import { api, setUnauthorizedHandler } from '@/services/api';
import { User } from '@/types/auth.types';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';
import { create } from 'zustand';

interface AuthState {
	user: User | null;
	token: string | null;
	isLoading: boolean;
	isAuthenticated: boolean;
	login: (credentials: { email: string; password: string }) => Promise<void>;
	logout: () => Promise<void>;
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
			const storedUser = await SecureStore.getItemAsync('user');

			if (storedToken && storedUser) {
				const decoded: { exp: number } = jwtDecode(storedToken);
				const currentTime = Date.now() / 1000;

				if (decoded.exp > currentTime) {
					set({
						token: storedToken,
						user: JSON.parse(storedUser),
						isAuthenticated: true,
						isLoading: false,
					});
					return;
				}
			}
		} catch (error) {
			console.error('Error restaurando sesión:', error);
		}

		await SecureStore.deleteItemAsync('token');
		await SecureStore.deleteItemAsync('user');

		set({
			user: null,
			token: null,
			isAuthenticated: false,
			isLoading: false,
		});
	},

	login: async (credentials) => {
		const { data } = await api.post('/auth/login', credentials);

		await SecureStore.setItemAsync('token', data.token);
		await SecureStore.setItemAsync('user', JSON.stringify(data.user));

		set({
			user: data.user,
			token: data.token,
			isAuthenticated: true,
		});
	},

	logout: async () => {
		try {
			await SecureStore.deleteItemAsync('token');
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
}));

setUnauthorizedHandler(() => useAuthStore.getState().logout());
