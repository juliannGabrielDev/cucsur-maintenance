import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { memo, useEffect } from 'react';
import {
	AccessibilityState,
	GestureResponderEvent,
	StyleProp,
	Text,
	useColorScheme,
	View,
	ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withSpring,
	withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// ============================================================================
// Constants & Types
// ============================================================================

const ANIM_CONFIG = {
	DURATION: 200,
	SPRING: { damping: 25, stiffness: 180 },
	OFFSET_Y: -4,
	OFFSET_X: -4,
} as const;

export interface DynamicTabButtonProps {
	icon:
		| keyof typeof Ionicons.glyphMap
		| ((props: {
				focused: boolean;
				color: string;
				size: number;
		  }) => React.ReactNode);
	label: string;
	path?: string;
	onPress?: (e: GestureResponderEvent) => void;
	accessibilityState?: AccessibilityState;
	style?: StyleProp<ViewStyle>;
	className?: string;
}

// ============================================================================
// Sub-Components
// ============================================================================

const ActiveTabButton = memo(
	({
		renderIcon,
		label,
		animatedStyle,
		gesture,
	}: {
		renderIcon: () => React.ReactNode;
		label: string;
		animatedStyle: any;
		gesture: any;
	}) => {
		return (
			<View
				accessible={true}
				accessibilityRole="tab"
				accessibilityLabel={label}
				accessibilityState={{ selected: true }}
				className="z-10 mt-auto h-full overflow-visible"
			>
				<View className="h-full w-full items-center justify-end">
					<View className="bg-shadow h-14 w-14 rounded-full">
						<GestureDetector gesture={gesture}>
							<Animated.View
								style={animatedStyle}
								className="bg-primary h-14 w-14 items-center justify-center rounded-full border-4 border-black shadow-sm dark:border-white"
							>
								{renderIcon()}
							</Animated.View>
						</GestureDetector>
					</View>

					<Text
						className="mt-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[10px] font-bold text-zinc-600 uppercase dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
						numberOfLines={1}
					>
						{label}
					</Text>
				</View>
			</View>
		);
	},
);

ActiveTabButton.displayName = 'ActiveTabButton';

const InactiveTabButton = memo(
	({
		renderIcon,
		label,
		animatedStyle,
		gesture,
	}: {
		renderIcon: () => React.ReactNode;
		label: string;
		animatedStyle: any;
		gesture: any;
	}) => {
		return (
			<GestureDetector gesture={gesture}>
				<Animated.View
					accessible={true}
					accessibilityRole="tab"
					accessibilityLabel={label}
					accessibilityState={{ selected: false }}
					style={animatedStyle}
					className="mt-auto items-center justify-end px-2 pb-1"
				>
					{renderIcon()}
					<Text
						className="mt-1 text-[10px] font-medium text-zinc-500 uppercase dark:text-zinc-400"
						numberOfLines={1}
					>
						{label}
					</Text>
				</Animated.View>
			</GestureDetector>
		);
	},
);

InactiveTabButton.displayName = 'InactiveTabButton';

// ============================================================================
// Main Component
// ============================================================================

export const DynamicTabButton = (props: DynamicTabButtonProps) => {
	const { icon, label, onPress, accessibilityState, style } = props;
	const focused = accessibilityState?.selected ?? false;

	const colorScheme = useColorScheme();
	const iconColor = colorScheme === 'dark' ? '#9ca3af' : '#6b7280';

	// Shared values para el estado de la animación
	const pressed = useSharedValue(0);
	const isFocused = useSharedValue(focused ? 1 : 0);

	// Sincronizar el prop 'focused' con el UI thread
	useEffect(() => {
		isFocused.value = withTiming(focused ? 1 : 0, {
			duration: ANIM_CONFIG.DURATION,
		});
	}, [focused, isFocused]);

	const handleHaptic = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
	};

	const handlePress = () => {
		if (onPress) {
			onPress({} as any);
		}
	};

	const tapGesture = Gesture.Tap()
		.runOnJS(false)
		.onBegin(() => {
			pressed.value = withSpring(1, ANIM_CONFIG.SPRING);
			scheduleOnRN(handleHaptic);
		})
		.onFinalize(() => {
			pressed.value = withSpring(0, ANIM_CONFIG.SPRING);
		})
		.onEnd(() => {
			scheduleOnRN(handlePress);
		});

	const animatedStyle = useAnimatedStyle(() => {
		// Elevación basada en si está enfocado
		const ty = interpolate(
			isFocused.value,
			[0, 1],
			[0, ANIM_CONFIG.OFFSET_Y],
		);
		const tx = interpolate(
			isFocused.value,
			[0, 1],
			[0, ANIM_CONFIG.OFFSET_X],
		);

		// Efecto de "hundimiento" al presionar (reduce el offset y la escala)
		const pressScale = interpolate(pressed.value, [0, 1], [1, 0.95]);
		const pressOffsetReduction = interpolate(
			pressed.value,
			[0, 1],
			[1, 0.5],
		);

		return {
			transform: [
				{ translateY: ty * pressOffsetReduction },
				{ translateX: tx * pressOffsetReduction },
				{ scale: pressScale },
			],
		};
	});

	const renderIcon = () => {
		if (typeof icon === 'function') {
			return icon({
				focused,
				color: focused ? 'white' : iconColor,
				size: focused ? 24 : 26,
			});
		}
		return (
			<Ionicons
				name={icon as any}
				size={focused ? 24 : 26}
				color={focused ? 'white' : iconColor}
			/>
		);
	};

	return (
		<View style={style} className="flex-1 items-center">
			{focused ? (
				<ActiveTabButton
					renderIcon={renderIcon}
					label={label}
					animatedStyle={animatedStyle}
					gesture={tapGesture}
				/>
			) : (
				<InactiveTabButton
					renderIcon={renderIcon}
					label={label}
					animatedStyle={animatedStyle}
					gesture={tapGesture}
				/>
			)}
		</View>
	);
};
