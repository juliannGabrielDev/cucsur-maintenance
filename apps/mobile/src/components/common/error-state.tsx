import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { brand, rounded, spacing } from '@/constants/theme';
import { useStyles, type ThemeColors } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

export interface ErrorStateProps {
	title?: string;
	description?: string;
	retryLabel?: string;
	onRetry?: () => void;
	compact?: boolean;
}

export function ErrorState({
	title = 'Algo salió mal',
	description = 'Ocurrió un problema de conexión con el servidor.',
	retryLabel = 'Reintentar',
	onRetry,
	compact = false,
}: ErrorStateProps) {
	const styles = useStyles(createStyles);

	return (
		<View
			accessibilityRole="alert"
			style={[styles.container, compact && styles.containerCompact]}
		>
			<Ionicons
				name="alert-circle-outline"
				size={compact ? 32 : 48}
				color={brand.danger}
			/>
			<View style={styles.messageContainer}>
				<StyledText
					variant={compact ? 'bodyBold' : 'h3'}
					style={[styles.title, { textAlign: 'center' }]}
				>
					{title}
				</StyledText>
				{description ? (
					<StyledText
						variant="captionBold"
						muted
						style={{ textAlign: 'center' }}
					>
						{description}
					</StyledText>
				) : null}
			</View>
			{onRetry ? (
				<Button variant="danger" onPress={onRetry}>
					<Button.Text className="uppercase">
						{retryLabel}
					</Button.Text>
				</Button>
			) : null}
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp3,
			paddingVertical: spacing.sp8,
			paddingHorizontal: spacing.sp4,
			borderWidth: 2,
			borderStyle: 'dashed',
			borderColor: brand.danger,
			borderRadius: rounded.lg,
			backgroundColor: colors.surfaceContainerHigh,
		},
		containerCompact: {
			paddingVertical: spacing.sp4,
			gap: spacing.sp2,
		},
		messageContainer: {
			alignItems: 'center',
			gap: spacing.sp1,
		},
		title: {
			color: brand.danger,
		},
	});
