export const AVATAR_TARGET_SIZE = 512;
export const AVATAR_OUTPUT_QUALITY = 0.82;
export const MAX_AVATAR_RAW_BYTES = 15 * 1024 * 1024;
export const AVATAR_MIN_DIMENSION = 128;

export const AVATAR_PHOTO_PATH_REGEX =
	/^\/users\/[a-z0-9-]+\/avatar-photo(\?v=[a-f0-9-]+)?$/i;

const DISALLOWED_MIME_TYPES = new Set([
	'image/svg+xml',
	'image/gif',
]);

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

export type AvatarPhotoAssetInput = {
	mimeType?: string | null;
	fileSize?: number | null;
	width?: number | null;
	height?: number | null;
	uri?: string | null;
};

export type AvatarPhotoLocale = 'es-MX' | 'en';

export function isValidAvatarPhotoUrl(url?: string | null): url is string {
	return typeof url === 'string' && AVATAR_PHOTO_PATH_REGEX.test(url);
}

export function validateAvatarAsset(
	asset: AvatarPhotoAssetInput,
	locale: AvatarPhotoLocale = 'es-MX',
): { error?: string; warning?: string } {
	const isEn = locale === 'en';
	const mime = asset.mimeType?.toLowerCase() ?? '';

	if (DISALLOWED_MIME_TYPES.has(mime)) {
		if (mime === 'image/svg+xml') {
			return {
				error: isEn
					? 'SVG images are not allowed. Use JPG, PNG, or WEBP.'
					: 'No se permiten imágenes SVG. Usa JPG, PNG o WEBP.',
			};
		}
		return {
			error: isEn
				? 'GIF images are not allowed. Use JPG, PNG, or WEBP.'
				: 'No se permiten imágenes GIF. Usa JPG, PNG o WEBP.',
		};
	}

	if (mime && !mime.startsWith('image/')) {
		return {
			error: isEn
				? 'Unsupported format. Select a JPG, PNG, or WEBP image.'
				: 'Formato no compatible. Selecciona una imagen JPG, PNG o WEBP.',
		};
	}

	if (typeof asset.fileSize === 'number' && asset.fileSize <= 0) {
		return {
			error: isEn
				? 'The selected file is empty.'
				: 'El archivo seleccionado está vacío.',
		};
	}

	if (
		typeof asset.fileSize === 'number' &&
		asset.fileSize > MAX_AVATAR_RAW_BYTES
	) {
		return {
			error: isEn
				? 'The image exceeds the 15 MB maximum limit.'
				: 'La imagen supera el límite máximo de 15 MB.',
		};
	}

	if (
		typeof asset.width === 'number' &&
		typeof asset.height === 'number' &&
		asset.width > 0 &&
		asset.height > 0 &&
		Math.min(asset.width, asset.height) < AVATAR_MIN_DIMENSION
	) {
		return {
			warning: isEn
				? 'This image is small and may look slightly blurry.'
				: 'La imagen es pequeña y podría verse ligeramente borrosa.',
		};
	}

	return {};
}

interface ApiErrorLike {
	status?: number;
	response?: {
		status?: number;
		data?: {
			message?: unknown;
		};
	};
}

function extractSafeServerMessage(err: ApiErrorLike): string | undefined {
	const raw = err.response?.data?.message;
	const candidate =
		typeof raw === 'string'
			? raw.trim()
			: Array.isArray(raw)
				? raw
						.find(
							(item): item is string =>
								typeof item === 'string' &&
								item.trim().length > 0,
						)
						?.trim()
				: undefined;
	if (!candidate) return undefined;
	if (TECHNICAL_ENGLISH_PATTERNS.some((p) => p.test(candidate))) {
		return undefined;
	}
	return candidate;
}

export function getAvatarPhotoErrorMessage(
	error: unknown,
	action: 'upload' | 'delete' | 'avatar' = 'upload',
	locale: AvatarPhotoLocale = 'es-MX',
): string {
	const isEn = locale === 'en';
	const verbEs =
		action === 'delete'
			? 'eliminar tu foto de perfil'
			: action === 'avatar'
				? 'actualizar tu avatar'
				: 'subir tu foto de perfil';
	const verbEn =
		action === 'delete'
			? 'delete your profile photo'
			: action === 'avatar'
				? 'update your avatar'
				: 'upload your profile photo';

	if (!error || typeof error !== 'object') {
		return isEn
			? `Could not ${verbEn}. Please try again.`
			: `No se pudo ${verbEs}. Intenta nuevamente.`;
	}

	const err = error as ApiErrorLike;
	const status = err.response?.status ?? err.status;
	const serverMessage = extractSafeServerMessage(err);

	if (status === 413) {
		return isEn
			? 'The image exceeds the maximum size (2 MB). Choose a smaller photo.'
			: 'La imagen supera el tamaño permitido (máx. 2 MB). Selecciona una foto más ligera.';
	}

	if (status === 401 || status === 403) {
		return isEn
			? 'Your session expired or you do not have permission. Sign in and try again.'
			: 'Tu sesión expiró o no tienes permisos para realizar esta acción. Inicia sesión e intenta nuevamente.';
	}

	if (status === 400 || status === 422) {
		if (!isEn && serverMessage) return serverMessage;
		return isEn
			? `The image is not valid. Could not ${verbEn}.`
			: `La imagen no es válida. No se pudo ${verbEs}.`;
	}

	if (typeof status === 'number' && status >= 500) {
		return isEn
			? `A temporary server problem prevented us from trying to ${verbEn}. Your current avatar was kept.`
			: `Ocurrió un problema temporal en el servidor al ${verbEs}. Tu avatar actual no cambió; intenta nuevamente en unos minutos.`;
	}

	if (status === undefined) {
		return isEn
			? `Could not connect to the server to ${verbEn}. Check your connection and try again.`
			: `No pudimos conectar con el servidor para ${verbEs}. Revisa tu conexión e intenta nuevamente.`;
	}

	return (
		(!isEn ? serverMessage : undefined) ??
		(isEn
			? `Could not ${verbEn}. Please try again.`
			: `No se pudo ${verbEs}. Intenta nuevamente.`)
	);
}
