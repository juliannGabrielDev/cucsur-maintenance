import { getBoxAccessibilityProps } from '@/utils/a11y';
import { cn } from '@/lib/utils';
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
	View,
	type StyleProp,
	type ViewProps,
	type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type ShadowDepth = 0 | 0.5 | 1 | 2 | 3;

export interface BoxProps extends ViewProps {
	children: ReactNode;
	/** Estilo adicional para la superficie interior (background, padding, etc.) */
	contentStyle?: StyleProp<ViewStyle>;
	/** Clases Tailwind (UniWind) para la superficie interior. */
	contentClassName?: string;
	/** Radio de borde en px. Por defecto 12 (equivale a rounded-xl). */
	borderRadius?: number;
	/** Ancho del borde de la superficie. Por defecto 2. */
	borderWidth?: number;
	/** Estilo del borde de la superficie. Por defecto 'solid'. */
	borderStyle?: ViewStyle['borderStyle'];
	/** Profundidad de la sombra offset (0 = sin sombra). Por defecto 1. */
	shadowOffset?: ShadowDepth;
	/** Clase Tailwind para el color de la sombra primaria. Por defecto 'bg-shadow'. */
	shadowColor?: string;
	/** Activa una segunda capa de sombra para mayor profundidad. */
	withDoubleShadow?: boolean;
	/** Clase Tailwind para el color de la sombra secundaria. Por defecto 'bg-zinc-400'. */
	doubleShadowColor?: string;
	/** Clase Tailwind para el color del borde. Por defecto 'border-outline'. */
	borderColor?: string;
	/** Si se provee, la tarjeta se vuelve presionable con animación brutalista. */
	onPress?: () => void;
}

// Desplazamiento en px de la sombra primaria según profundidad
const OFFSET_MAP: Record<ShadowDepth, number> = {
	0: 0,
	0.5: 2,
	1: 4,
	2: 8,
	3: 12,
};
// Desplazamiento en px de la sombra secundaria (más alejada)
const SECONDARY_OFFSET_MAP: Record<ShadowDepth, number> = {
	0: 0,
	0.5: 4,
	1: 8,
	2: 12,
	3: 16,
};

/*
 * Componente de tarjeta con estilo brutalista, soporte para temas y animación al presionar.
 *
 * Uso:
 * <Box
 *   contentStyle={{ backgroundColor: '#fff', padding: 16 }}
 *   borderRadius={16}
 *   shadowOffset={2}
 *   withDoubleShadow
 *   onPress={() => console.log('Tarjeta presionada')}
 * >
 *   <Text>Contenido de la tarjeta</Text>
 * </Box>
 */
export function Box({
	children,
	contentStyle,
	contentClassName,
	borderRadius = 24,
	borderWidth = 2,
	borderStyle = 'solid',
	shadowOffset = 1,
	shadowColor = 'bg-shadow',
	withDoubleShadow = false,
	doubleShadowColor = 'bg-zinc-400',
	borderColor = 'border-outline',
	onPress,
	className,
	style,
	...props
}: BoxProps) {
	const primaryOffset = OFFSET_MAP[shadowOffset];
	const secondaryOffset = SECONDARY_OFFSET_MAP[shadowOffset];
	const hasShadow = shadowOffset > 0;
	const pressAmount = primaryOffset;

	const offset = useSharedValue(0);
	const reduceMotion = useReducedMotion();

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: offset.get() }, { translateY: offset.get() }],
	}));

	const handleHaptic = () =>
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

	const tap = Gesture.Tap()
		.enabled(!!onPress)
		.runOnJS(false)
		.maxDeltaX(10)
		.maxDeltaY(10)
		.onBegin(() => {
			offset.set(
				reduceMotion
					? pressAmount
					: withTiming(pressAmount, { duration: 100 }),
			);
			scheduleOnRN(handleHaptic);
		})
		.onFinalize(() => {
			offset.set(reduceMotion ? 0 : withTiming(0, { duration: 150 }));
		})
		.onEnd(() => {
			if (onPress) scheduleOnRN(onPress);
		});

	const a11yProps = getBoxAccessibilityProps({
		isPressable: Boolean(onPress),
		accessibilityRole: props.accessibilityRole,
		accessibilityState: props.accessibilityState,
	});

	const shadowLayerBase: ViewStyle = {
		position: 'absolute',
		width: '100%',
		height: '100%',
		borderRadius,
		// @ts-ignore — propiedad iOS
		borderCurve: 'continuous',
	};

	const content = (
		<Animated.View
			className={cn('relative', className)}
			style={style}
			{...props}
			{...a11yProps}
		>
			{/* Sombra secundaria (más profunda) */}
			{withDoubleShadow && hasShadow && (
				<View
					className={doubleShadowColor}
					style={[
						shadowLayerBase,
						{
							top: secondaryOffset,
							left: secondaryOffset,
						},
					]}
				/>
			)}

			{/* Sombra primaria */}
			{hasShadow && (
				<View
					className={shadowColor}
					style={[
						shadowLayerBase,
						{
							top: primaryOffset,
							left: primaryOffset,
						},
					]}
				/>
			)}

			{/* Superficie (se anima al hacer press) */}
			<Animated.View
				className={cn(
					'bg-surface-container overflow-hidden p-4',
					borderColor,
					contentClassName,
				)}
				style={[
					onPress ? animatedStyle : undefined,
					{
						borderWidth,
						borderStyle,
						borderRadius,
						// @ts-ignore — propiedad iOS
						borderCurve: 'continuous',
					},
					contentStyle,
				]}
			>
				{children}
			</Animated.View>
		</Animated.View>
	);

	if (!onPress) return content;
	return <GestureDetector gesture={tap}>{content}</GestureDetector>;
}
