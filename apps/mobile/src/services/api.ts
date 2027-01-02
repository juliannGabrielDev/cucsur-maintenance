import {
	REFRESH_TOKEN_STORAGE_KEY,
	createSingleFlightRefresh,
	shouldAttemptRefresh,
} from '@/utils/token-refresh';
import { create, type InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000/api';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
	_retry?: boolean;
}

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

export function avatarPhotoSource(path?: string | null, token?: string | null) {
	if (
		!path ||
		!token ||
		!/^\/users\/[a-z0-9-]+\/avatar-photo(\?v=[a-f0-9-]+)?$/i.test(path)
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

const refreshClient = create({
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
let onTokenUpdated: ((token: string) => void) | null = null;

export function setUnauthorizedHandler(
	handler: (() => void | Promise<void>) | null,
) {
	onUnauthorized = handler;
}

export function setTokenUpdatedHandler(
	handler: ((token: string) => void) | null,
) {
	onTokenUpdated = handler;
}

async function clearStoredAuth(): Promise<void> {
	await Promise.all([
		SecureStore.deleteItemAsync('token'),
		SecureStore.deleteItemAsync(REFRESH_TOKEN_STORAGE_KEY),
		SecureStore.deleteItemAsync('user'),
	]);
}

export const refreshAccessToken = createSingleFlightRefresh(async () => {
	const refreshToken = await SecureStore.getItemAsync(
		REFRESH_TOKEN_STORAGE_KEY,
	);
	if (!refreshToken) {
		return null;
	}

	const { data } = await refreshClient.post<{
		token: string;
		refreshToken?: string;
	}>('/auth/refresh', { refreshToken });

	if (!data?.token) {
		return null;
	}

	await SecureStore.setItemAsync('token', data.token);
	if (data.refreshToken) {
		await SecureStore.setItemAsync(
			REFRESH_TOKEN_STORAGE_KEY,
			data.refreshToken,
		);
	}
	onTokenUpdated?.(data.token);
	return data.token;
});

async function handleHardUnauthorized(): Promise<void> {
	await clearStoredAuth();
	if (onUnauthorized) {
		await onUnauthorized();
	}
}

api.interceptors.response.use(
	(response) => response,
	async (error) => {
		const config = error.config as RetriableRequestConfig | undefined;
		const status = error.response?.status as number | undefined;

		if (shouldAttemptRefresh(status, config?.url, config?._retry)) {
			config!._retry = true;
			const newToken = await refreshAccessToken();

			if (newToken) {
				if (config!.headers) {
					config!.headers.Authorization = `Bearer ${newToken}`;
				}
				return api.request(config!);
			}

			await handleHardUnauthorized();
			return Promise.reject(error);
		}

		if (status === 401 && config?._retry) {
			await handleHardUnauthorized();
		}

		return Promise.reject(error);
	},
);
