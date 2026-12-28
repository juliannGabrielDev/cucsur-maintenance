export interface ApiErrorShape {
	statusCode?: number;
	status?: number;
	response?: {
		status?: number;
		data?: {
			message?: unknown;
		};
	};
	data?: {
		statusCode?: number;
		message?: unknown;
	};
	name?: string;
	message?: string;
}

function getHttpStatus(error: ApiErrorShape): number | undefined {
	if (typeof error.statusCode === 'number') return error.statusCode;
	if (typeof error.status === 'number') return error.status;
	if (typeof error.data?.statusCode === 'number') return error.data.statusCode;
	if (typeof error.response?.status === 'number') return error.response.status;
	return undefined;
}

function getServerMessage(error: ApiErrorShape): string | undefined {
	const raw = error.data?.message ?? error.response?.data?.message;
	if (typeof raw === 'string' && raw.trim().length > 0) {
		return raw.trim();
	}
	return undefined;
}

/**
 * Maps sign-in request failures to plain campus Spanish copy while distinguishing
 * authentication denials (401), access denials (403), rate limits (429), server
 * failures (5xx), and connectivity errors.
 */
export function getLoginErrorMessage(error: unknown): string {
	if (!error || typeof error !== 'object') {
		return 'No pudimos iniciar sesión. Inténtalo de nuevo.';
	}

	const err = error as ApiErrorShape;
	const status = getHttpStatus(err);
	const serverMessage = getServerMessage(err);

	if (status === 401) {
		return serverMessage ?? 'El correo electrónico o la contraseña son incorrectos.';
	}

	if (status === 403) {
		return serverMessage ?? 'No tienes permiso para iniciar sesión con esta cuenta.';
	}

	if (status === 429) {
		return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
	}

	if (typeof status === 'number' && status >= 500) {
		return 'No pudimos iniciar sesión por un problema temporal. Inténtalo de nuevo.';
	}

	if (status === undefined) {
		return 'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.';
	}

	return serverMessage ?? 'No pudimos iniciar sesión. Inténtalo de nuevo.';
}
