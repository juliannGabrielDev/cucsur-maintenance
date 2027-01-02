import {
	AVATAR_OUTPUT_QUALITY,
	AVATAR_TARGET_SIZE,
	type AvatarPhotoLocale,
	validateAvatarAsset,
} from '@/utils/avatar-photo';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

export function useAvatarPhotoPicker(locale: AvatarPhotoLocale = 'es-MX') {
	const [previewUri, setPreviewUri] = useState<string | null>(null);
	const [isProcessing, setIsProcessing] = useState(false);
	const [photoError, setPhotoError] = useState<string | null>(null);
	const [photoWarning, setPhotoWarning] = useState<string | null>(null);

	const clearSelection = () => {
		setPreviewUri(null);
		setPhotoError(null);
		setPhotoWarning(null);
	};

	const clearError = () => {
		setPhotoError(null);
	};

	const processAsset = async (asset: ImagePicker.ImagePickerAsset) => {
		const { error, warning } = validateAvatarAsset(
			{
				mimeType: asset.mimeType,
				fileSize: asset.fileSize,
				width: asset.width,
				height: asset.height,
				uri: asset.uri,
			},
			locale,
		);
		if (error) {
			setPhotoError(error);
			return;
		}

		setIsProcessing(true);
		setPhotoError(null);
		setPhotoWarning(warning ?? null);
		try {
			const manipResult = await manipulateAsync(
				asset.uri,
				[
					{
						resize: {
							width: AVATAR_TARGET_SIZE,
							height: AVATAR_TARGET_SIZE,
						},
					},
				],
				{
					compress: AVATAR_OUTPUT_QUALITY,
					format: SaveFormat.JPEG,
				},
			);
			setPreviewUri(manipResult.uri);
		} catch {
			setPhotoError(
				locale === 'en'
					? 'Could not process the selected image. Please try another.'
					: 'No se pudo procesar la imagen seleccionada. Intenta con otra.',
			);
		} finally {
			setIsProcessing(false);
		}
	};

	const pickFromGallery = async () => {
		setPhotoError(null);
		const permission =
			await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) {
			setPhotoError(
				locale === 'en'
					? 'Gallery permission is required to choose a profile photo.'
					: 'Se requiere permiso para acceder a tu galería y elegir una foto.',
			);
			return;
		}

		const result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ['images'],
			allowsEditing: true,
			aspect: [1, 1],
			quality: 1,
		});

		if (!result.canceled && result.assets[0]) {
			await processAsset(result.assets[0]);
		}
	};

	const takePhoto = async () => {
		setPhotoError(null);
		const permission = await ImagePicker.requestCameraPermissionsAsync();
		if (!permission.granted) {
			setPhotoError(
				locale === 'en'
					? 'Camera permission is required to take a profile photo.'
					: 'Se requiere permiso de cámara para tomar tu foto de perfil.',
			);
			return;
		}

		const result = await ImagePicker.launchCameraAsync({
			mediaTypes: ['images'],
			allowsEditing: true,
			aspect: [1, 1],
			quality: 1,
		});

		if (!result.canceled && result.assets[0]) {
			await processAsset(result.assets[0]);
		}
	};

	return {
		previewUri,
		isProcessing,
		photoError,
		photoWarning,
		pickFromGallery,
		takePhoto,
		clearSelection,
		clearError,
	};
}
