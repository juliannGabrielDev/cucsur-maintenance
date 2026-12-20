import { rounded } from '@/constants/theme';
import { useHaptics } from '@/hooks/use-haptics';
import {
	spacing,
	ThemeColors,
	useStyles,
	useThemeColors,
} from '@/hooks/use-theme';
import { createSharedStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withSpring,
} from 'react-native-reanimated';
import StyledText from './styled-text';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface FilterChipProps {
	label: string;
	icon?: IoniconName;
	color?: string;
	textColor?: string;
	isSelected: boolean;
	onPress: () => void;
}

export function FilterChip({
	label,
	icon,
	color,
	textColor,
	isSelected,
	onPress,
}: FilterChipProps) {
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const { colors } = useThemeColors();
	const haptics = useHaptics();
	const pressScale = useSharedValue(1);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ scale: pressScale.value }],
	}));

	const backgroundColor = isSelected
		? (color ?? colors.inverseSurfaceContainerHigh)
		: colors.surfaceContainer;
	const foregroundColor = isSelected
		? (textColor ?? colors.inverseOnSurface)
		: colors.onSurface;

	return (
		<AnimatedPressable
			onPressIn={() => {
				pressScale.value = withSpring(0.96, {
					damping: 26,
					stiffness: 500,
				});
			}}
			onPressOut={() => {
				pressScale.value = withSpring(1, {
					damping: 26,
					stiffness: 450,
				});
			}}
			onPress={() => {
				onPress();
				haptics.light();
			}}
			accessibilityRole="button"
			accessibilityState={{ selected: isSelected }}
			className={isSelected ? 'shadow-brutalist-1' : undefined}
			style={[
				sharedStyles.tag,
				sharedStyles.filterChip,
				{ backgroundColor },
				animatedStyle,
			]}
		>
			{icon && <Ionicons name={icon} size={14} color={foregroundColor} />}
			<StyledText
				variant="captionSemiBold"
				style={{ color: foregroundColor }}
			>
				{label}
			</StyledText>
		</AnimatedPressable>
	);
}

export function FilterChipGroup({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	const styles = useStyles((c) => createStyles(c));

	return (
		<View style={{ gap: spacing.sp2 }}>
			<StyledText variant="labelBold" muted>
				{label}
			</StyledText>
			<View style={styles.filterSection}>{children}</View>
		</View>
	);
}

export function FilterChipRow({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	return (
		<ScrollView
			horizontal
			showsHorizontalScrollIndicator={false}
			contentContainerStyle={sharedStyles.horizontalScrollContent}
		>
			<StyledText
				variant="captionBold"
				muted
				className="mr-1 self-center"
			>
				{label}
			</StyledText>
			{children}
		</ScrollView>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		filterSection: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: spacing.sp3,
			backgroundColor: colors.surfaceContainerHighest,
			padding: spacing.sp4,
			borderRadius: rounded.rnd3xl,
		},
	});
