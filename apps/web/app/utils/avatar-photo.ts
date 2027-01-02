export const MAX_AVATAR_RAW_BYTES = 15 * 1024 * 1024;
export const MAX_AVATAR_UPLOAD_BYTES = 2 * 1024 * 1024;
export const AVATAR_TARGET_SIZE = 512;
export const AVATAR_MIN_DIMENSION = 128;
export const AVATAR_OUTPUT_QUALITY = 0.82;
export const AVATAR_MIN_ZOOM = 1;
export const AVATAR_MAX_ZOOM = 2.5;

export const AVATAR_ALLOWED_TYPES = new Set([
	'image/jpeg',
	'image/png',
	'image/webp',
]);

export const AVATAR_PHOTO_PATH_REGEX =
	/^\/users\/[a-z0-9-]+\/avatar-photo(\?v=[a-f0-9-]+)?$/i;

export type AvatarCrop = {
	zoom: number;
	offsetX: number;
	offsetY: number;
};

export const DEFAULT_AVATAR_CROP: AvatarCrop = {
	zoom: 1,
	offsetX: 0,
	offsetY: 0,
};

export function clampAvatarCrop(crop: AvatarCrop): AvatarCrop {
	const zoom = Number.isFinite(crop.zoom)
		? Math.min(Math.max(crop.zoom, AVATAR_MIN_ZOOM), AVATAR_MAX_ZOOM)
		: AVATAR_MIN_ZOOM;
	const offsetX = Number.isFinite(crop.offsetX)
		? Math.min(Math.max(crop.offsetX, -1), 1)
		: 0;
	const offsetY = Number.isFinite(crop.offsetY)
		? Math.min(Math.max(crop.offsetY, -1), 1)
		: 0;
	return { zoom, offsetX, offsetY };
}

/**
 * Single source of truth for both the circular CSS preview and the 512x512 canvas export.
 * Guarantees the image always covers the entire square viewport (zero blank edges) and
 * that pan/zoom offsets match identically between preview and output.
 */
export function computeAvatarCropGeometry(
	naturalWidth: number,
	naturalHeight: number,
	crop: AvatarCrop,
) {
	const safe = clampAvatarCrop(crop);
	const baseSide = Math.min(naturalWidth, naturalHeight);
	const cropSide = baseSide / safe.zoom;

	const maxShiftX = Math.max(0, (naturalWidth - cropSide) / 2);
	const maxShiftY = Math.max(0, (naturalHeight - cropSide) / 2);

	// Positive offsetX moves the image RIGHT in the preview, so the sampled source window shifts LEFT.
	const sx = (naturalWidth - cropSide) / 2 - safe.offsetX * maxShiftX;
	const sy = (naturalHeight - cropSide) / 2 - safe.offsetY * maxShiftY;

	// Express the same window as percentage dimensions/position relative to the square viewport.
	const widthPct = (naturalWidth / cropSide) * 100;
	const heightPct = (naturalHeight / cropSide) * 100;
	const leftPct = (-sx / cropSide) * 100;
	const topPct = (-sy / cropSide) * 100;

	return {
		sx,
		sy,
		cropSide,
		maxShiftX,
		maxShiftY,
		widthPct,
		heightPct,
		leftPct,
		topPct,
		previewStyle: {
			position: 'absolute' as const,
			maxWidth: 'none',
			maxHeight: 'none',
			width: `${widthPct}%`,
			height: `${heightPct}%`,
			left: `${leftPct}%`,
			top: `${topPct}%`,
		},
	};
}

export function isValidAvatarPhotoUrl(url?: string | null): url is string {
	return typeof url === 'string' && AVATAR_PHOTO_PATH_REGEX.test(url);
}

export function validateAvatarPhotoFile(file: File): string | null {
	if (!file || file.size <= 0) {
		return 'El archivo seleccionado está vacío.';
	}

	if (!AVATAR_ALLOWED_TYPES.has(file.type)) {
		if (file.type === 'image/svg+xml') {
			return 'No se permiten imágenes SVG. Usa JPG, PNG o WEBP.';
		}
		if (file.type === 'image/gif') {
			return 'No se permiten imágenes GIF. Usa JPG, PNG o WEBP.';
		}
		return 'Formato no compatible. Selecciona una imagen JPG, PNG o WEBP.';
	}

	if (file.size > MAX_AVATAR_RAW_BYTES) {
		return 'La imagen supera el límite máximo de 15 MB.';
	}

	return null;
}

export function loadImageFromFile(
	file: File,
): Promise<{ img: HTMLImageElement; objectUrl: string }> {
	return new Promise((resolve, reject) => {
		const objectUrl = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => resolve({ img, objectUrl });
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			reject(
				new Error(
					'No se pudo leer la imagen. Puede estar dañada o en un formato no soportado por tu navegador (como HEIC).',
				),
			);
		};
		img.src = objectUrl;
	});
}

export async function renderOptimizedAvatarPhoto(
	img: HTMLImageElement,
	crop: AvatarCrop = DEFAULT_AVATAR_CROP,
): Promise<{ blob: Blob; file: File; warning?: string }> {
	const naturalWidth = img.naturalWidth || img.width;
	const naturalHeight = img.naturalHeight || img.height;

	if (!naturalWidth || !naturalHeight) {
		throw new Error('La imagen no tiene dimensiones válidas.');
	}

	const warning =
		Math.min(naturalWidth, naturalHeight) < AVATAR_MIN_DIMENSION
			? 'La imagen es pequeña y podría verse ligeramente borrosa.'
			: undefined;

	const canvas = document.createElement('canvas');
	canvas.width = AVATAR_TARGET_SIZE;
	canvas.height = AVATAR_TARGET_SIZE;
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		throw new Error('No se pudo inicializar el editor de imagen.');
	}

	const { sx, sy, cropSide } = computeAvatarCropGeometry(
		naturalWidth,
		naturalHeight,
		crop,
	);

	ctx.clearRect(0, 0, AVATAR_TARGET_SIZE, AVATAR_TARGET_SIZE);
	ctx.drawImage(
		img,
		sx,
		sy,
		cropSide,
		cropSide,
		0,
		0,
		AVATAR_TARGET_SIZE,
		AVATAR_TARGET_SIZE,
	);

	const encode = (mimeType: 'image/webp' | 'image/jpeg') =>
		new Promise<Blob | null>((resolve) => {
			canvas.toBlob((blob) => resolve(blob), mimeType, AVATAR_OUTPUT_QUALITY);
		});

	let blob = await encode('image/webp');
	let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
	if (!blob || blob.type !== 'image/webp') {
		blob = await encode('image/jpeg');
		mimeType = 'image/jpeg';
	}

	if (!blob) {
		throw new Error('No se pudo procesar la imagen seleccionada.');
	}

	if (blob.size > MAX_AVATAR_UPLOAD_BYTES) {
		throw new Error(
			'La imagen optimizada supera el límite de 2 MB. Intenta con otra foto.',
		);
	}

	const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
	const file = new File([blob], `avatar.${ext}`, { type: mimeType });

	return { blob, file, warning };
}
