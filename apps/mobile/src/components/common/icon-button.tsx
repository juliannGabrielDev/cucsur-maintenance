import { ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { createContext, useContext, type ReactNode } from 'react';
import {
	View,
	type StyleProp,
	type TextStyle,
	type ViewProps,
	type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import StyledText from './styled-text';

// Tipos
export type IconButtonVariant =
	| 'primary'
	| 'secondary'
	| 'alert'
	| 'danger'
	| 'success'
	| 'outline'
	| 'ghost'
	| 'nothing';

export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps extends ViewProps {
	children?: ReactNode;
	variant?: IconButtonVariant;
	size?: IconButtonSize;
	disabled?: boolean;
	/** Efecto 'hundido' (sin sombra). */
	selected?: boolean;
	onPress?: () => void;
	borderRadius?: number;
	shadowOffset?: 0 | 0.5 | 1 | 2 | 3;
	/** Clases de Tailwind adicionales para la superficie interior. */
	contentClassName?: string;
	contentStyle?: StyleProp<ViewStyle>;
}

// Contexto para componentes compuestos
type IconButtonContextType = {
	variant: IconButtonVariant;
	size: IconButtonSize;
	disabled: boolean;
};
const IconButtonContext = createContext<IconButtonContextType>({
	variant: 'primary',
	size: 'md',
	disabled: false,
});

const ICON_BUTTON_SIZES: Record<IconButtonSize, number> = {
	sm: 40,
	md: 48,
	lg: 56,
};

const SHADOW_OFFSET_MAP: Record<0 | 0.5 | 1 | 2 | 3, number> = {
	0: 0,
	0.5: 2,
	1: 4,
	2: 8,
	3: 12,
};

// Colores de fondo por variante (clases de Uniwind para colores de marca)
const VARIANT_BG_CLASS: Record<IconButtonVariant, string> = {
	primary: 'bg-primary',
	secondary: 'bg-brutalist-orange',
	alert: 'bg-brutalist-yellow',
	danger: 'bg-red-400',
	success: 'bg-brutalist-teal',
	outline: 'bg-transparent',
	ghost: 'bg-transparent',
	nothing: 'bg-surface-container-high',
};

// Color de primer plano por variante
function getVariantColor(variant: IconButtonVariant, colors: ThemeColors) {
	if (
		variant === 'outline' ||
		variant === 'ghost' ||
		variant === 'nothing' ||
		variant === 'success'
	) {
		return colors.onSurface;
	}
	if (variant === 'alert') return '#18181b';
	return '#ffffff';
}

/*
 * Componente IconButton.
 *
 * Uso:
 *   <IconButton variant="primary" size="sm" onPress={() => {}}>
 *     <IconButton.Icon name="chevron-back" />
 *   </IconButton>
 *
 *   <IconButton variant="danger" size="sm" selected>
 *     <IconButton.Label>1</IconButton.Label>
 *   </IconButton>
 *
 * El componente IconButton es el contenedor que maneja la animación, la sombra
 * y el estado de habilitado. IconButton.Icon e IconButton.Label son componentes
 * hijos que consumen el contexto para adaptar su estilo según la variante.
 */
function IconButtonRoot({
	children,
	variant = 'primary',
	size = 'md',
	disabled = false,
	selected = false,
	onPress,
	borderRadius,
	shadowOffset = 1,
	contentClassName,
	contentStyle,
	className,
	style,
	...props
}: IconButtonProps) {
	const resolvedSize = ICON_BUTTON_SIZES[size];
	const resolvedRadius = borderRadius ?? resolvedSize * 0.4;
	const shadowDepth = SHADOW_OFFSET_MAP[selected ? 0 : shadowOffset];

	const offset = useSharedValue(0);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateX: offset.get() - shadowDepth },
			{ translateY: offset.get() - shadowDepth },
		],
	}));

	const handlePress = () => {
		if (disabled || !onPress) return;
		onPress();
	};

	const handleHaptic = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
	};

	const tap = Gesture.Tap()
		.enabled(!disabled)
		.runOnJS(false)
		.onBegin(() => {
			offset.set(withTiming(shadowDepth, { duration: 100 }));
			scheduleOnRN(handleHaptic);
		})
		.onFinalize(() => {
			offset.set(withTiming(0, { duration: 150 }));
		})
		.onEnd(() => {
			scheduleOnRN(handlePress);
		});

	return (
		<IconButtonContext.Provider value={{ variant, size, disabled }}>
			<GestureDetector gesture={tap}>
				<Animated.View
					className={cn(
						'relative',
						disabled && 'opacity-50',
						className,
					)}
					style={[
						{ width: resolvedSize, height: resolvedSize },
						style,
					]}
					{...props}
				>
					{/* Bloque de sombra */}
					<View
						className="bg-shadow"
						style={{
							width: resolvedSize,
							height: resolvedSize,
							borderRadius: resolvedRadius,
						}}
					>
						{/* Superficie animada */}
						<Animated.View
							style={[
								animatedStyle,
								{
									width: resolvedSize,
									height: resolvedSize,
									borderRadius: resolvedRadius,
								},
								contentStyle,
							]}
							className={cn(
								'border-outline items-center justify-center border-2',
								(!contentClassName ||
									!/\bbg-/.test(contentClassName)) &&
									VARIANT_BG_CLASS[variant],
								contentClassName,
							)}
						>
							{children}
						</Animated.View>
					</View>
				</Animated.View>
			</GestureDetector>
		</IconButtonContext.Provider>
	);
}

// IconButtonIcon ==============================================================
function IconButtonIcon({
	name,
	size,
	color,
}: {
	name: keyof typeof Ionicons.glyphMap;
	size?: number;
	color?: string;
}) {
	const { variant, size: btnSize } = useContext(IconButtonContext);
	const { colors } = useThemeColors();
	const resolvedSize = size ?? ICON_BUTTON_SIZES[btnSize] * 0.4;
	const resolvedColor = color ?? getVariantColor(variant, colors);

	return <Ionicons name={name} size={resolvedSize} color={resolvedColor} />;
}

// IconButtonLabel =============================================================
function IconButtonLabel({
	children,
	color,
	style,
	className,
}: {
	children: ReactNode;
	color?: string;
	style?: StyleProp<TextStyle>;
	className?: string;
}) {
	const { variant } = useContext(IconButtonContext);
	const { colors } = useThemeColors();
	const resolvedColor = color ?? getVariantColor(variant, colors);

	return (
		<StyledText
			variant="labelBold"
			style={[{ color: resolvedColor }, style]}
			className={className}
		>
			{children}
		</StyledText>
	);
}

// ponytail: Compound component created using Object.assign for clean type inference.
export const IconButton = Object.assign(IconButtonRoot, {
	Icon: IconButtonIcon,
	Label: IconButtonLabel,
	Text: IconButtonLabel,
});
