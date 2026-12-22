import { create } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000/api';

export function evidenceImageSource(path?: string | null, token?: string | null) {
	if (
		!path ||
		!token ||
		!/^\/upload\/evidence\/[a-z0-9-]+\/[a-f0-9-]{36}$/.test(path)
	) {
		return undefined;
	}
	return {
		uri: API_URL.replace(/\/+$/, '') + path,
		headers: { Authorization: `Bearer ${token}` },
	};
}

export const api = create({
	baseURL: API_URL,
	headers: {
		'Content-Type': 'application/json',
	},
	timeout: 10000,
});

api.interceptors.request.use(
	async (config) => {
		const token = await SecureStore.getItemAsync('token');
		if (token && config.headers) {
			config.headers.Authorization = `Bearer ${token}`;
		}
		return config;
	},
	(error) => Promise.reject(error),
);

let onUnauthorized: (() => void | Promise<void>) | null = null;

export function setUnauthorizedHandler(
	handler: (() => void | Promise<void>) | null,
) {
	onUnauthorized = handler;
}

api.interceptors.response.use(
	(response) => response,
	async (error) => {
		if (error.response?.status === 401) {
			await SecureStore.deleteItemAsync('token');
			await SecureStore.deleteItemAsync('user');
			if (onUnauthorized) {
				await onUnauthorized();
			}
		}
		return Promise.reject(error);
	},
);
