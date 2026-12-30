import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { brand, rounded, spacing } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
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
	title,
	description,
	retryLabel,
	onRetry,
	compact = false,
}: ErrorStateProps) {
	const styles = useStyles(createStyles);
	const { t } = useT();
	const resolvedTitle = title ?? t('common.errorStateTitle');
	const resolvedDescription =
		description !== undefined
			? description
			: t('common.errorStateDescription');
	const resolvedRetryLabel = retryLabel ?? t('common.retry');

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
					{resolvedTitle}
				</StyledText>
				{resolvedDescription ? (
					<StyledText
						variant="captionBold"
						muted
						style={{ textAlign: 'center' }}
					>
						{resolvedDescription}
					</StyledText>
				) : null}
			</View>
			{onRetry ? (
				<Button variant="danger" onPress={onRetry}>
					<Button.Text className="uppercase">
						{resolvedRetryLabel}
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
