import { Button } from '@/components/common/button';
import { ThemeColors, useStyles } from '@/hooks/use-theme';
import * as Haptics from 'expo-haptics';
import { cloneElement, isValidElement, ReactNode, useEffect } from 'react';
import {
	NativeScrollEvent,
	NativeSyntheticEvent,
	StyleSheet,
	View,
	ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withSpring,
	withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const PULL_THRESHOLD = 75;
const REFRESH_HEIGHT = 65;

interface PullToRefreshProps {
	children: ReactNode;
	refreshing: boolean;
	onRefresh: () => void | Promise<void>;
	style?: ViewStyle;
	className?: string;
}

export function PullToRefresh({
	children,
	refreshing,
	onRefresh,
	style,
	className,
}: PullToRefreshProps) {
	const styles = useStyles((c) => createStyles(c));
	const reduceMotion = useReducedMotion();
	const translateY = useSharedValue(0);
	const scrollY = useSharedValue(0);
	const startY = useSharedValue(0);
	const isDecided = useSharedValue(false);
	const hasTriggeredHaptic = useSharedValue(false);

	const triggerHaptic = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
	};

	const executeRefresh = () => {
		onRefresh();
	};

	const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
		scrollY.value = event.nativeEvent.contentOffset.y;
	};

	const panGesture = Gesture.Pan()
		.manualActivation(true)
		.onTouchesDown((event) => {
			if (event.changedTouches.length > 0) {
				startY.value = event.changedTouches[0].y;
			}
			isDecided.value = false;
		})
		.onTouchesMove((event, stateManager) => {
			if (isDecided.value) return;

			if (refreshing || scrollY.value > 1) {
				isDecided.value = true;
				stateManager.fail();
				return;
			}

			const currentY = event.changedTouches[0]?.y ?? startY.value;
			const deltaY = currentY - startY.value;

			if (deltaY > 8) {
				isDecided.value = true;
				stateManager.activate();
			} else if (deltaY < -8) {
				isDecided.value = true;
				stateManager.fail();
			}
		})
		.onUpdate((event) => {
			if (refreshing) return;
			if (event.translationY > 0) {
				const pulledDistance = Math.min(event.translationY * 0.5, 120);
				translateY.value = pulledDistance;

				if (
					pulledDistance >= PULL_THRESHOLD &&
					!hasTriggeredHaptic.value
				) {
					hasTriggeredHaptic.value = true;
					scheduleOnRN(triggerHaptic);
				} else if (
					pulledDistance < PULL_THRESHOLD &&
					hasTriggeredHaptic.value
				) {
					hasTriggeredHaptic.value = false;
				}
			} else {
				translateY.value = 0;
				hasTriggeredHaptic.value = false;
			}
		})
		.onEnd(() => {
			if (refreshing) return;
			hasTriggeredHaptic.value = false;
			if (translateY.value >= PULL_THRESHOLD) {
				translateY.value = reduceMotion
					? REFRESH_HEIGHT
					: withSpring(REFRESH_HEIGHT, {
							damping: 15,
							stiffness: 150,
						});
				scheduleOnRN(executeRefresh);
			} else {
				translateY.value = reduceMotion
					? 0
					: withTiming(0, { duration: 250 });
			}
		});

	useEffect(() => {
		if (!refreshing) {
			translateY.value = reduceMotion
				? 0
				: withTiming(0, { duration: 300 });
		} else {
			translateY.value = reduceMotion
				? REFRESH_HEIGHT
				: withSpring(REFRESH_HEIGHT, {
						damping: 15,
						stiffness: 150,
					});
		}
	}, [refreshing, reduceMotion, translateY]);

	const indicatorAnimatedStyle = useAnimatedStyle(() => {
		const progress = Math.min(translateY.value / PULL_THRESHOLD, 1);
		return {
			transform: [
				{ translateY: translateY.value * 0.8 },
				{ scale: Math.max(0.1, progress) },
			],
			opacity: progress,
		};
	});

	const contentAnimatedStyle = useAnimatedStyle(() => {
		return {
			transform: [{ translateY: translateY.value }],
		};
	});

	return (
		<GestureDetector gesture={panGesture}>
			<View style={[styles.container, style]} className={className}>
				{/* Custom Brutalist Circle Spinner */}
				<Animated.View
					style={[styles.indicatorWrapper, indicatorAnimatedStyle]}
				>
					<View style={styles.shadowBox}>
						<View style={styles.circleContainer}>
							<Button.Spinner
								size={24}
								color={styles.spinnerIcon.color}
							/>
						</View>
					</View>
				</Animated.View>

				{/* Children Content */}
				<Animated.View style={[{ flex: 1 }, contentAnimatedStyle]}>
					{isValidElement(children)
						? cloneElement(children as any, {
								onScroll: (
									e: NativeSyntheticEvent<NativeScrollEvent>,
								) => {
									handleScroll(e);
									if (
										(children as any).props &&
										(children as any).props.onScroll
									) {
										(children as any).props.onScroll(e);
									}
								},
								scrollEventThrottle: 16,
							})
						: children}
				</Animated.View>
			</View>
		</GestureDetector>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			position: 'relative',
			overflow: 'hidden',
		},
		indicatorWrapper: {
			position: 'absolute',
			top: 10,
			left: 0,
			right: 0,
			alignItems: 'center',
			zIndex: 99,
		},
		shadowBox: {
			backgroundColor: colors.shadow,
			borderRadius: 24,
		},
		circleContainer: {
			width: 48,
			height: 48,
			borderRadius: 24,
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainer,
			alignItems: 'center',
			justifyContent: 'center',
			transform: [{ translateX: -3 }, { translateY: -3 }],
		},
		spinnerIcon: {
			color: colors.onSurface,
		},
	});
