import StyledText from '@/components/common/styled-text';
import { fonts, spacing, useStyles } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

export interface EmptyStateProps {
	icon?: ComponentProps<typeof Ionicons>['name'];
	title: string;
	description?: string;
}

export function EmptyState({
	icon = 'folder-open-outline',
	title,
	description,
}: EmptyStateProps) {
	const styles = useStyles(createStyles);

	return (
		<View style={styles.container}>
			<Ionicons name={icon} size={64} color="#9ca3af" />
			<View style={styles.messageContainer}>
				<StyledText
					variant="h1"
					style={{ textAlign: 'center', fontFamily: fonts.super }}
					muted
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
		</View>
	);
}

const createStyles = () =>
	StyleSheet.create({
		container: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp4,
			paddingBlock: spacing.sp12,
		},
		messageContainer: {
			alignItems: 'center',
			gap: spacing.sp1,
			paddingInline: spacing.sp4,
		},
	});
