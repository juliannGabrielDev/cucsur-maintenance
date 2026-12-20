import { create } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000';

/**
 * @description Resuelve URLs de archivos (ej. imágenes de evidencia) guardadas
 * por el backend contra la URL base de la API de la app. El backend almacena
 * URLs absolutas construidas con `BACKEND_URL` (p. ej. http://localhost:4000),
 * que no son alcanzables desde el dispositivo/emulador, así que se reescribe
 * únicamente el host conservando el path (p. ej. /uploads/files/...).
 */
export function resolveMediaUrl(url?: string | null): string | undefined {
	if (!url) return undefined;
	try {
		const parsed = new URL(url);
		if (!/^https?:$/.test(parsed.protocol)) return url;
		const base = new URL(API_URL);
		parsed.protocol = base.protocol;
		parsed.host = base.host;
		return parsed.toString();
	} catch {
		return url;
	}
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

api.interceptors.response.use(
	(response) => response,
	async (error) => {
		if (error.response?.status === 401) {
			await SecureStore.deleteItemAsync('token');
			await SecureStore.deleteItemAsync('user');
		}
		return Promise.reject(error);
	},
);
