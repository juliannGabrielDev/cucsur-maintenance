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
import { useHaptics } from '@/hooks/use-haptics';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

export interface StatCardProps {
	label: string;
	value: string | number;
	iconName: keyof typeof Ionicons.glyphMap;
	iconColor?: string;
	boxClassName?: string;
	style?: StyleProp<ViewStyle>;
	className?: string;
	isLoading?: boolean;
	onPress?: () => void;
	caption?: string;
	accessibilityHint?: string;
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
	iconColor = 'white',
	boxClassName = 'bg-primary',
	style,
	className,
	isLoading = false,
	onPress,
	caption,
	accessibilityHint,
}: StatCardProps) {
	const styles = useStyles(createStyles);
	const { colors } = useThemeColors();
	const haptics = useHaptics();

	if (isLoading) {
		return <StatCardSkeleton style={style} className={className} />;
	}

	const content = (
		<>
			<View style={styles.headerRow}>
				<Box
					contentClassName={`${boxClassName} p-2`}
					shadowOffset={0.5}
					borderRadius={16}
				>
					<Ionicons name={iconName} size={20} color={iconColor} />
				</Box>
				{onPress ? (
					<Ionicons
						name="chevron-forward"
						size={18}
						color={colors.onSurfaceVariant}
					/>
				) : null}
			</View>
			<View style={styles.valueContainer}>
				<StyledText style={styles.value}>{value}</StyledText>
				<StyledText
					variant="captionBold"
					muted
					uppercase
					style={styles.label}
				>
					{label}
				</StyledText>
			</View>
			{caption ? (
				<StyledText variant="caption" muted>
					{caption}
				</StyledText>
			) : null}
		</>
	);

	if (onPress) {
		return (
			<Pressable
				onPress={() => {
					haptics.light();
					onPress();
				}}
				accessibilityRole="button"
				accessibilityLabel={`${label}: ${value}`}
				accessibilityHint={accessibilityHint}
				style={({ pressed }) => [
					styles.card,
					pressed && styles.cardPressed,
					style,
				]}
				className={className}
			>
				{content}
			</Pressable>
		);
	}

	return (
		<View style={[styles.card, style]} className={className}>
			{content}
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
		cardPressed: {
			opacity: 0.9,
			transform: [{ scale: 0.98 }],
		},
		headerRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
		},
		valueContainer: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: spacing.sp2,
			alignItems: 'flex-end',
		},
		value: {
			fontFamily: fonts.super,
			fontSize: fontSizes.fz4xl.size,
			lineHeight: fontSizes.fz4xl.lineHeight,
		},
		label: {
			marginBottom: 4,
			flexShrink: 1,
		},
	});
