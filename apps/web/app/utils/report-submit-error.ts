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

function extractStatus(err: ApiErrorLike): number | undefined {
	if (typeof err.statusCode === 'number') return err.statusCode;
	if (typeof err.status === 'number') return err.status;
	if (typeof err.data?.statusCode === 'number') return err.data.statusCode;
	if (typeof err.response?.status === 'number') return err.response.status;
	return undefined;
}

function extractMessage(err: ApiErrorLike): string | undefined {
	const raw = err.data?.message ?? err.response?.data?.message;
	if (typeof raw === 'string' && raw.trim().length > 0) return raw.trim();
	if (Array.isArray(raw)) {
		const first = raw.find((item) => typeof item === 'string' && item.trim().length > 0);
		if (typeof first === 'string') return first.trim();
	}
	return undefined;
}

/**
 * Formats report/service submission errors in plain Spanish without leaking
 * technical jargon or relying on blocking browser alert() dialogs.
 */
export function getReportSubmitErrorMessage(
	error: unknown,
	kind: 'fault' | 'service' = 'fault',
): string {
	const label = kind === 'service' ? 'la solicitud' : 'el reporte';
	if (!error || typeof error !== 'object') {
		return `Ocurrió un error al enviar ${label}. Verifica los datos e inténtalo de nuevo.`;
	}

	const err = error as ApiErrorLike;
	const status = extractStatus(err);
	const serverMessage = extractMessage(err);

	if (status === 400) {
		return (
			serverMessage ??
			`No se pudo enviar ${label}. Revisa los campos marcados e inténtalo de nuevo.`
		);
	}
	if (status === 403) {
		return `No tienes permiso para enviar ${label} con esta cuenta.`;
	}
	if (status === 413) {
		return 'Las imágenes adjuntas superan el tamaño permitido. Intenta con archivos más ligeros.';
	}
	if (typeof status === 'number' && status >= 500) {
		return `No pudimos enviar ${label} por un problema temporal. Tus datos siguen guardados; inténtalo de nuevo.`;
	}
	if (status === undefined) {
		return `No pudimos conectar con el servicio para enviar ${label}. Revisa tu conexión e inténtalo de nuevo.`;
	}

	return `Ocurrió un error al enviar ${label}. Verifica los datos e inténtalo de nuevo.`;
}
