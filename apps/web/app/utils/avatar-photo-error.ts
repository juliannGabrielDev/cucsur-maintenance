interface ApiErrorLike {
	statusCode?: number;
	status?: number;
	data?: {
		statusCode?: number;
		message?: unknown;
	};
	response?: {
		status?: number;
		data?: {
			message?: unknown;
		};
	};
}

const TECHNICAL_ENGLISH_PATTERNS = [
	/internal server error/i,
	/file too large/i,
	/unexpected field/i,
	/too many files/i,
	/bad request/i,
	/unauthorized/i,
	/forbidden/i,
	/not found/i,
];

function extractStatus(err: ApiErrorLike): number | undefined {
	if (typeof err.statusCode === 'number') return err.statusCode;
	if (typeof err.status === 'number') return err.status;
	if (typeof err.data?.statusCode === 'number') return err.data.statusCode;
	if (typeof err.response?.status === 'number') return err.response.status;
	return undefined;
}

function extractSafeMessage(err: ApiErrorLike): string | undefined {
	const raw = err.data?.message ?? err.response?.data?.message;
	const candidate =
		typeof raw === 'string'
			? raw.trim()
			: Array.isArray(raw)
				? raw.find((item): item is string => typeof item === 'string' && item.trim().length > 0)?.trim()
				: undefined;

	if (!candidate) return undefined;
	if (TECHNICAL_ENGLISH_PATTERNS.some((pattern) => pattern.test(candidate))) {
		return undefined;
	}
	return candidate;
}

export function getAvatarPhotoErrorMessage(
	error: unknown,
	action: 'upload' | 'delete' | 'avatar' = 'upload',
): string {
	const verb =
		action === 'delete'
			? 'eliminar tu foto de perfil'
			: action === 'avatar'
				? 'actualizar tu avatar'
				: 'subir tu foto de perfil';

	if (!error || typeof error !== 'object') {
		return `No se pudo ${verb}. Intenta nuevamente.`;
	}

	const err = error as ApiErrorLike;
	const status = extractStatus(err);
	const serverMessage = extractSafeMessage(err);

	if (status === 413) {
		return 'La imagen supera el tamaño permitido (máx. 2 MB). Selecciona una foto más ligera.';
	}

	if (status === 401 || status === 403) {
		return 'Tu sesión expiró o no tienes permisos para realizar esta acción. Inicia sesión e intenta nuevamente.';
	}

	if (status === 400 || status === 422) {
		return serverMessage ?? `La imagen no es válida. No se pudo ${verb}.`;
	}

	if (typeof status === 'number' && status >= 500) {
		return `Ocurrió un problema temporal en el servidor al ${verb}. Tu avatar actual no cambió; intenta nuevamente en unos minutos.`;
	}

	if (status === undefined) {
		return `No pudimos conectar con el servidor para ${verb}. Revisa tu conexión e intenta nuevamente.`;
	}

	return serverMessage ?? `No se pudo ${verb}. Intenta nuevamente.`;
}
