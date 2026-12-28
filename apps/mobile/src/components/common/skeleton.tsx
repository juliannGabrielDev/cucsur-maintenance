import { useThemeColors } from '@/hooks/use-theme';
import { useEffect, useState } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export interface SkeletonProps {
	width?: number | `${number}%`;
	height?: number;
	borderRadius?: number;
	style?: StyleProp<ViewStyle>;
	className?: string;
}

export default function Skeleton({
	width = '100%',
	height = 20,
	borderRadius = 8,
	style,
	className = '',
}: SkeletonProps) {
	const { colors } = useThemeColors();
	const reduceMotion = useReducedMotion();
	const [opacity] = useState(() => new Animated.Value(reduceMotion ? 0.55 : 0.3));

	useEffect(() => {
		if (reduceMotion) {
			opacity.stopAnimation();
			opacity.setValue(0.55);
			return;
		}

		const animation = Animated.loop(
			Animated.sequence([
				Animated.timing(opacity, {
					toValue: 0.8,
					duration: 800,
					useNativeDriver: true,
				}),
				Animated.timing(opacity, {
					toValue: 0.3,
					duration: 800,
					useNativeDriver: true,
				}),
			]),
		);

		animation.start();

		return () => animation.stop();
	}, [opacity, reduceMotion]);

	return (
		<Animated.View
			accessibilityElementsHidden={true}
			importantForAccessibility="no-hide-descendants"
			className={className}
			style={[
				{
					width,
					height,
					borderRadius,
					backgroundColor: colors.surfaceContainerHighest,
					opacity,
				},
				style,
			]}
		/>
	);
}
