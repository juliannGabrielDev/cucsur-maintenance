import { getEvidencePermissionMessage } from '@/utils/report-form';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

// Automatic compression/resizing logic
const compressAndResizeImage = async (
	uri: string,
	assetSize?: number,
): Promise<string> => {
	let currentUri = uri;

	try {
		let currentSizeInMb = assetSize ? assetSize / (1024 * 1024) : 0;

		// Fallback: If asset.fileSize wasn't provided, estimate via fetch without .blob()
		if (!currentSizeInMb) {
			const res = await fetch(currentUri);
			const contentLength = res.headers.get('content-length');
			if (contentLength) {
				currentSizeInMb = parseInt(contentLength, 10) / (1024 * 1024);
			}
		}

		// If the photo is larger than 3MB, we automatically scale and compress it
		if (currentSizeInMb > 3) {
			let manipResult = await manipulateAsync(
				currentUri,
				[{ resize: { width: 1600 } }],
				{ compress: 0.7, format: SaveFormat.JPEG },
			);
			currentUri = manipResult.uri;

			if (currentSizeInMb > 6) {
				manipResult = await manipulateAsync(
					currentUri,
					[{ resize: { width: 1200 } }],
					{ compress: 0.5, format: SaveFormat.JPEG },
				);
				currentUri = manipResult.uri;
			}

			if (currentSizeInMb > 10) {
				manipResult = await manipulateAsync(
					currentUri,
					[{ resize: { width: 800 } }],
					{ compress: 0.4, format: SaveFormat.JPEG },
				);
				currentUri = manipResult.uri;
			}
		} else {
			const manipResult = await manipulateAsync(currentUri, [], {
				compress: 0.8,
				format: SaveFormat.JPEG,
			});
			currentUri = manipResult.uri;
		}
	} catch (err) {
		console.error('[compressAndResizeImage] Error compressing image:', err);
		throw new Error('No se pudo procesar la imagen seleccionada.');
	}

	return currentUri;
};

export function useEvidenceImages(maxImages = 2) {
	const [evidenceImages, setEvidenceImages] = useState<string[]>([]);
	const [isProcessing, setIsProcessing] = useState(false);
	const [evidenceError, setEvidenceError] = useState<string | null>(null);

	const clearEvidenceError = () => {
		setEvidenceError(null);
	};

	const pickFromGallery = async () => {
		if (evidenceImages.length >= maxImages) return;
		setEvidenceError(null);

		const permission =
			await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) {
			setEvidenceError(getEvidencePermissionMessage('gallery'));
			return;
		}

		const result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ['images'],
			allowsMultipleSelection: true,
			selectionLimit: maxImages - evidenceImages.length,
			quality: 1,
		});

		if (!result.canceled) {
			setIsProcessing(true);
			try {
				const processedUris = await Promise.all(
					result.assets.map((asset) =>
						compressAndResizeImage(asset.uri, asset.fileSize),
					),
				);
				setEvidenceImages((currentImages) => {
					const merged = [...currentImages, ...processedUris];
					return merged.slice(0, maxImages);
				});
			} catch {
				setEvidenceError(
					'No se pudo procesar una imagen de la galería. Intenta con otra.',
				);
			} finally {
				setIsProcessing(false);
			}
		}
	};

	const takePhoto = async () => {
		if (evidenceImages.length >= maxImages) return;
		setEvidenceError(null);

		const permission = await ImagePicker.requestCameraPermissionsAsync();
		if (!permission.granted) {
			setEvidenceError(getEvidencePermissionMessage('camera'));
			return;
		}

		const result = await ImagePicker.launchCameraAsync({
			mediaTypes: ['images'],
			quality: 1,
		});

		if (!result.canceled && result.assets[0]) {
			setIsProcessing(true);
			try {
				const processedUri = await compressAndResizeImage(
					result.assets[0].uri,
					result.assets[0].fileSize,
				);
				setEvidenceImages((currentImages) => {
					const merged = [...currentImages, processedUri];
					return merged.slice(0, maxImages);
				});
			} catch {
				setEvidenceError(
					'No se pudo procesar la foto tomada. Intenta nuevamente.',
				);
			} finally {
				setIsProcessing(false);
			}
		}
	};

	const removeEvidenceImage = (imageUri: string) => {
		setEvidenceError(null);
		setEvidenceImages((currentImages) =>
			currentImages.filter((uri) => uri !== imageUri),
		);
	};

	const clearEvidenceImages = () => {
		setEvidenceError(null);
		setEvidenceImages([]);
	};

	return {
		evidenceImages,
		evidenceError,
		clearEvidenceError,
		isProcessing,
		pickFromGallery,
		takePhoto,
		removeEvidenceImage,
		clearEvidenceImages,
	};
}
