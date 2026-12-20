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

		console.log(
			'[compressAndResizeImage] Estimated size (MB):',
			currentSizeInMb,
		);

		// If the photo is larger than 3MB, we automatically scale and compress it
		if (currentSizeInMb > 3) {
			// Pass 1: Resize to width 1600px, quality 0.7
			let manipResult = await manipulateAsync(
				currentUri,
				[{ resize: { width: 1600 } }],
				{ compress: 0.7, format: SaveFormat.JPEG },
			);
			currentUri = manipResult.uri;

			// Pass 2: If initial size was very large (> 6MB), resize down to 1200px, quality 0.5
			if (currentSizeInMb > 6) {
				manipResult = await manipulateAsync(
					currentUri,
					[{ resize: { width: 1200 } }],
					{ compress: 0.5, format: SaveFormat.JPEG },
				);
				currentUri = manipResult.uri;
			}

			// Pass 3: If initial size was extreme (> 10MB), scale to 800px, quality 0.4
			if (currentSizeInMb > 10) {
				manipResult = await manipulateAsync(
					currentUri,
					[{ resize: { width: 800 } }],
					{ compress: 0.4, format: SaveFormat.JPEG },
				);
				currentUri = manipResult.uri;
			}
		} else {
			// Optimize minor size images slightly to save upload speed (quality 0.8)
			const manipResult = await manipulateAsync(currentUri, [], {
				compress: 0.8,
				format: SaveFormat.JPEG,
			});
			currentUri = manipResult.uri;
		}
	} catch (err) {
		console.error('[compressAndResizeImage] Error compressing image:', err);
	}

	return currentUri;
};

export function useEvidenceImages(maxImages = 2) {
	const [evidenceImages, setEvidenceImages] = useState<string[]>([]);
	const [isProcessing, setIsProcessing] = useState(false);

	const pickFromGallery = async () => {
		if (evidenceImages.length >= maxImages) return;

		const permission =
			await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) return;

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
			} finally {
				setIsProcessing(false);
			}
		}
	};

	const takePhoto = async () => {
		if (evidenceImages.length >= maxImages) return;

		const permission = await ImagePicker.requestCameraPermissionsAsync();
		if (!permission.granted) return;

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
			} finally {
				setIsProcessing(false);
			}
		}
	};

	const removeEvidenceImage = (imageUri: string) => {
		setEvidenceImages((currentImages) =>
			currentImages.filter((uri) => uri !== imageUri),
		);
	};

	const clearEvidenceImages = () => {
		setEvidenceImages([]);
	};

	return {
		evidenceImages,
		isProcessing,
		pickFromGallery,
		takePhoto,
		removeEvidenceImage,
		clearEvidenceImages,
	};
}
