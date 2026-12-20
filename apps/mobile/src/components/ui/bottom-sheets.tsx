import { spacing, type ThemeColors } from '@/constants/theme';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import {
	BottomSheetModal,
	BottomSheetView,
	type BottomSheetMethods,
} from '@expo/ui/community/bottom-sheet';
import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import StyledText from '../common/styled-text';

export interface BottomSheetProps {
	isOpen: boolean;
	onClose: () => void;
	title?: string;
	snapPoints?: (string | number)[];
	children: ReactNode;
}

export default function BottomSheet({
	isOpen,
	onClose,
	title,
	snapPoints,
	children,
}: BottomSheetProps) {
	const sheetRef = useRef<BottomSheetMethods>(null);
	const styles = useStyles(createStyles);
	const { colors } = useThemeColors();

	useEffect(() => {
		if (isOpen) {
			sheetRef.current?.present();
		} else {
			sheetRef.current?.dismiss();
		}
	}, [isOpen]);

	return (
		<BottomSheetModal
			ref={sheetRef}
			snapPoints={snapPoints}
			onDismiss={onClose}
			enablePanDownToClose
			handleComponent={null}
			backgroundStyle={{ backgroundColor: colors.surfaceContainer }}
		>
			<BottomSheetView
				style={[styles.content, snapPoints && styles.contentFlex]}
			>
				<GestureHandlerRootView
					style={snapPoints ? styles.contentFlex : styles.gestureRoot}
				>
					{title && (
						<View style={styles.titleContainer}>
							<StyledText variant="super" style={styles.title}>
								{title}
							</StyledText>
						</View>
					)}
					{children}
				</GestureHandlerRootView>
			</BottomSheetView>
		</BottomSheetModal>
	);
}

const createStyles = (c: ThemeColors) =>
	StyleSheet.create({
		gestureRoot: {
			flexGrow: 0,
			gap: spacing.md,
		},
		titleContainer: {
			borderColor: c.outlineVariant,
			borderBottomWidth: 1,
			paddingBottom: spacing.sp3,
		},
		title: {
			textAlign: 'center',
		},
		content: {
			gap: spacing.md,
			padding: spacing.sp5,
			paddingBottom: spacing.xl,
		},
		contentFlex: {
			flex: 1,
			gap: spacing.md,
		},
	});
