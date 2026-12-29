export function getReportLocationLabel(isFault: boolean): string {
	return isFault ? 'Edificio / Aula' : 'Edificio / Área';
}

export function getEvidencePermissionMessage(
	source: 'camera' | 'gallery',
): string {
	if (source === 'camera') {
		return 'Permiso de cámara denegado. Habilita el acceso a la cámara en los ajustes de tu dispositivo para tomar fotos.';
	}
	return 'Permiso de galería denegado. Habilita el acceso a tus fotos en los ajustes de tu dispositivo para adjuntar evidencia.';
}

export interface ReportDraftSnapshot {
	category?: string;
	subject?: string;
	otherSubject?: string;
	description?: string;
	location?: string;
	evidenceCount?: number;
	impact?: string;
	defaultImpact?: string;
}

/**
 * Returns true when the user has entered or selected unsaved report content.
 * Pre-filled defaults (such as remembered sede or LOW impact) do not count as dirty.
 */
export function isReportFormDirty(draft: ReportDraftSnapshot): boolean {
	const defaultImpact = draft.defaultImpact ?? 'LOW';
	return Boolean(
		draft.category ||
			draft.subject?.trim() ||
			draft.otherSubject?.trim() ||
			draft.description?.trim() ||
			draft.location?.trim() ||
			(draft.evidenceCount ?? 0) > 0 ||
			(draft.impact && draft.impact !== defaultImpact),
	);
}

interface ApiErrorLike {
	response?: {
		status?: number;
		data?: {
			message?: unknown;
		};
	};
	status?: number;
	statusCode?: number;
}

function getErrorStatus(err: ApiErrorLike): number | undefined {
	if (typeof err.response?.status === 'number') return err.response.status;
	if (typeof err.statusCode === 'number') return err.statusCode;
	if (typeof err.status === 'number') return err.status;
	return undefined;
}

function getErrorMessage(err: ApiErrorLike): string | undefined {
	const raw = err.response?.data?.message;
	if (typeof raw === 'string' && raw.trim().length > 0) return raw.trim();
	if (Array.isArray(raw)) {
		const first = raw.find(
			(item) => typeof item === 'string' && item.trim().length > 0,
		);
		if (typeof first === 'string') return first.trim();
	}
	return undefined;
}

export function getReportSubmitErrorMessage(
	error: unknown,
	isFault: boolean,
): string {
	const label = isFault ? 'el reporte' : 'la solicitud';
	if (!error || typeof error !== 'object') {
		return `Ocurrió un error al enviar ${label}. Verifica los datos e inténtalo de nuevo.`;
	}

	const err = error as ApiErrorLike;
	const status = getErrorStatus(err);
	const serverMessage = getErrorMessage(err);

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
		return 'Las imágenes adjuntas superan el tamaño permitido. Intenta con fotos más ligeras.';
	}
	if (typeof status === 'number' && status >= 500) {
		return `No pudimos enviar ${label} por un problema temporal. Tus datos siguen guardados; inténtalo de nuevo.`;
	}
	if (status === undefined) {
		return `No pudimos conectar con el servicio para enviar ${label}. Revisa tu conexión e inténtalo de nuevo.`;
	}

	return `Ocurrió un error al enviar ${label}. Verifica los datos e inténtalo de nuevo.`;
}

/**
 * Resolves server evidence IDs for the given local URIs while reusing any IDs
 * already uploaded in a previous attempt, avoiding duplicate uploads on retry.
 */
export async function resolveEvidenceIdsWithCache(
	evidenceUris: string[],
	cache: Map<string, string>,
	uploadFn: (uris: string[]) => Promise<string[]>,
): Promise<string[]> {
	const pendingUris = evidenceUris.filter((uri) => !cache.has(uri));

	if (pendingUris.length > 0) {
		const uploadedIds = await uploadFn(pendingUris);
		pendingUris.forEach((uri, index) => {
			const id = uploadedIds[index];
			if (id) cache.set(uri, id);
		});
	}

	return evidenceUris
		.map((uri) => cache.get(uri))
		.filter((id): id is string => Boolean(id));
}
