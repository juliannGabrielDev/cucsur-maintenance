import { fontSizes, fonts, spacing, ThemeColors } from '@/constants/theme';
import { useStyles } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { memo } from 'react';
import {
	StyleSheet,
	View,
	type StyleProp,
	type TextStyle,
	type ViewProps,
	type ViewStyle,
} from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import StyledText from './styled-text';

export interface SectionTitleProps extends ViewProps {
	/** El título principal de la sección */
	title: string;
	/** Subtítulo opcional */
	subtitle?: string;
	/** Clase de Tailwind para el color del indicador vertical. Por defecto 'bg-primary'. */
	indicatorClassName?: string;
	/** Clases de Tailwind adicionales para el texto del título */
	titleClassName?: string;
	/** Clases de Tailwind adicionales para el texto del subtítulo */
	subtitleClassName?: string;
	/** Estilo StyleSheet para el indicador vertical */
	indicatorStyle?: StyleProp<ViewStyle>;
	/** Estilo StyleSheet adicional para el texto del título */
	titleStyle?: StyleProp<TextStyle>;
	/** Estilo StyleSheet adicional para el texto del subtítulo */
	subtitleStyle?: StyleProp<TextStyle>;
}

/**
 * Componente de título de sección con un indicador vertical, título principal y subtítulo opcional.
 *
 * Uso:
 * <SectionTitle
 *   title="Perfil"
 *   subtitle="Información personal y ajustes"
 *   indicatorClassName="bg-brutalist-cyan"
 *   style={{ marginBottom: 16 }}
 * />
 */
function SectionTitle({
	title,
	subtitle,
	indicatorClassName = 'bg-primary',
	style,
	titleClassName,
	subtitleClassName,
	indicatorStyle,
	titleStyle,
	subtitleStyle,
	className,
	...props
}: SectionTitleProps) {
	const styles = useStyles(createStyles);

	return (
		<Animated.View
			layout={LinearTransition.springify()}
			style={[styles.container, style]}
			className={className}
			accessibilityRole="header"
			{...props}
		>
			<View
				className={cn(indicatorClassName)}
				style={[styles.indicator, indicatorStyle]}
			/>

			<View style={styles.textContainer}>
				<StyledText
					solid
					style={[styles.title, titleStyle]}
					className={titleClassName}
				>
					{title}
				</StyledText>
				{subtitle && (
					<StyledText
						muted
						variant="captionBold"
						style={subtitleStyle}
						className={subtitleClassName}
					>
						{subtitle}
					</StyledText>
				)}
			</View>
		</Animated.View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
		},
		indicator: {
			width: spacing.sp1_5,
			height: spacing.sp8,
			borderRadius: 999,
		},
		textContainer: {
			flex: 1,
			justifyContent: 'center',
		},
		title: {
			fontFamily: fonts.displayBold,
			fontSize: fontSizes.lg.size,
			lineHeight: fontSizes.lg.lineHeight,
			letterSpacing: 0.45,
		},
	});

export default memo(SectionTitle);
