import { IconButton } from '@/components/common/icon-button';
import { spacing, ThemeColors } from '@/constants/theme';
import { useBlurTarget } from '@/context/blur-target-context';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { BlurView } from 'expo-blur';
import { Image, type ImageLoadEventData, type ImageSource } from 'expo-image';
import { useEffect, useState } from 'react';
import {
	Modal,
	Platform,
	Pressable,
	StyleSheet,
	useWindowDimensions,
	View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

interface EvidencePreviewModalProps {
	source?: ImageSource;
	onClose: () => void;
}

export function EvidencePreviewModal({
	source,
	onClose,
}: EvidencePreviewModalProps) {
	const styles = useStyles((c) => createStyles(c));
	const { isDark } = useThemeColors();
	const { t } = useT();
	const { width: windowWidth, height: windowHeight } = useWindowDimensions();
	const blurRef = useBlurTarget();
	const [aspect, setAspect] = useState<number | null>(null);

	useEffect(() => {
		if (source?.uri) {
			setAspect(null);
		}
	}, [source?.uri]);

	const maxPreviewWidth = windowWidth * 0.9;
	const maxPreviewHeight = windowHeight * 0.8;
	const previewWidth =
		aspect && aspect > 0
			? Math.min(maxPreviewWidth, maxPreviewHeight * aspect)
			: maxPreviewWidth;
	const previewHeight =
		aspect && aspect > 0
			? Math.min(maxPreviewHeight, maxPreviewWidth / aspect)
			: maxPreviewHeight * 0.6;

	const handleLoad = (event: ImageLoadEventData) => {
		const { width, height } = event.source;
		if (width > 0 && height > 0) {
			setAspect(width / height);
		}
	};


	return (
		<Modal
			transparent
			visible={!!source}
			animationType="fade"
			onRequestClose={onClose}
		>
			<GestureHandlerRootView style={styles.root}>
				<View style={styles.container}>
					<Pressable style={styles.backdrop} onPress={onClose}>
						<BlurView
							intensity={50}
							tint={isDark ? 'dark' : 'light'}
							blurMethod="dimezisBlurViewSdk31Plus"
							blurTarget={
								(Platform.OS as string) === 'android'
									? blurRef
									: undefined
							}
							style={styles.backdropBlur}
						/>
					</Pressable>

					<View style={styles.content}>
						<IconButton
							variant="nothing"
							size="sm"
							accessibilityRole="button"
							accessibilityLabel={t(
								'reports.evidence.closePreviewA11y',
							)}
							style={styles.closeButton}
							onPress={onClose}
						>
							<IconButton.Icon name="close" size={22} />
						</IconButton>

						{source && (
							<View className="shadow-brutalist-2 rounded-xl">
								<Image
									key={source.uri}
									source={source}
									accessibilityLabel={t(
										'reports.evidence.enlargedA11y',
									)}
									cachePolicy="none"
									style={[
										styles.image,
										{
											width: previewWidth,
											height: previewHeight,
										},
									]}
									contentFit="contain"
									onLoad={handleLoad}
								/>
							</View>
						)}
					</View>
				</View>
			</GestureHandlerRootView>
		</Modal>
	);
}

const createStyles = (c: ThemeColors) =>
	StyleSheet.create({
		root: {
			flex: 1,
		},
		container: {
			flex: 1,
		},
		backdrop: {
			position: 'absolute',
			top: 0,
			left: 0,
			right: 0,
			bottom: 0,
		},
		backdropBlur: {
			flex: 1,
		},
		content: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			padding: spacing.sp4,
		},
		closeButton: {
			position: 'absolute',
			top: spacing.sp6,
			right: spacing.sp5,
			zIndex: 20,
		},
		image: {
			borderRadius: 12,
			borderWidth: 2,
			borderColor: c.outline,
			backgroundColor: c.surfaceContainerHigh,
		},
	});
