import { Box } from '@/components/common/box';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import {
	fonts,
	fontSizes,
	rounded,
	spacing,
	ThemeColors,
} from '@/constants/theme';
import { useStyles } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

export interface StatCardProps {
	label: string;
	value: string | number;
	iconName: keyof typeof Ionicons.glyphMap;
	boxClassName?: string;
	style?: StyleProp<ViewStyle>;
	className?: string;
	isLoading?: boolean;
}

export function StatCardSkeleton({
	style,
	className,
}: {
	style?: StyleProp<ViewStyle>;
	className?: string;
}) {
	const styles = useStyles(createStyles);

	return (
		<View style={[styles.card, style]} className={className}>
			<View style={{ alignSelf: 'flex-start' }}>
				<Skeleton width={36} height={36} borderRadius={16} />
			</View>
			<View style={styles.valueContainer}>
				<Skeleton width={48} height={36} borderRadius={8} />
				<Skeleton width={60} height={14} borderRadius={4} />
			</View>
		</View>
	);
}

export default function StatCard({
	label,
	value,
	iconName,
	boxClassName = 'bg-primary',
	style,
	className,
	isLoading = false,
}: StatCardProps) {
	const styles = useStyles(createStyles);

	if (isLoading) {
		return <StatCardSkeleton style={style} className={className} />;
	}

	return (
		<View style={[styles.card, style]} className={className}>
			<View style={{ alignSelf: 'flex-start' }}>
				<Box
					contentClassName={`${boxClassName} p-2`}
					shadowOffset={0.5}
					borderRadius={16}
				>
					<Ionicons name={iconName} size={20} color="white" />
				</Box>
			</View>
			<View style={styles.valueContainer}>
				<StyledText style={styles.value}>{value}</StyledText>
				<StyledText
					variant="captionBold"
					muted
					uppercase
					style={{ marginBottom: 4 }}
				>
					{label}
				</StyledText>
			</View>
		</View>
	);
}

const createStyles = (c: ThemeColors) =>
	StyleSheet.create({
		card: {
			backgroundColor: c.surfaceContainer,
			flex: 1,
			gap: spacing.sp2,
			borderRadius: rounded.rnd3xl,
			padding: spacing.sp4,
		},
		valueContainer: {
			flexDirection: 'row',
			gap: spacing.sp2,
			alignItems: 'flex-end',
		},
		value: {
			fontFamily: fonts.super,
			fontSize: fontSizes.fz4xl.size,
			lineHeight: fontSizes.fz4xl.lineHeight,
		},
	});
