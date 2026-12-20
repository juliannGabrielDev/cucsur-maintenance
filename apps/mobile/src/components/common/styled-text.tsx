import type { ThemeColors } from '@/constants/theme';
import { cn } from '@/lib/utils';
import { Text, type TextProps } from 'react-native';

/**
 * Variantes semánticas del sistema de diseño.
 * Cada una mapea a una combinación de familia tipográfica, tamaño y altura de línea.
 */
export type TextVariant =
	| 'super'
	| 'superBlack'
	| 'h1'
	| 'h2'
	| 'h3'
	| 'body'
	| 'bodyMedium'
	| 'bodySemiBold'
	| 'bodyBold'
	| 'label'
	| 'labelBold'
	| 'caption'
	| 'captionSemiBold'
	| 'captionBold';

export interface StyledTextProps extends TextProps {
	/** Variante tipográfica a utilizar. Por defecto 'body'. */
	variant?: TextVariant;
	/** Forzar un color específico de la paleta semántica del tema o un color hexadecimal. */
	color?: keyof ThemeColors | (string & {});
	/**
	 * Estilo predefinido de color:
	 * - 'solid': Color principal (foreground).
	 * - 'muted': Color secundario/tenue (mutedForeground).
	 * - 'brand': Color de marca (tint/primary).
	 */
	type?: 'solid' | 'muted' | 'brand';
	/** Atajo para type="muted". */
	muted?: boolean;
	/** Atajo para type="brand". */
	brand?: boolean;
	/** Atajo para type="solid". */
	solid?: boolean;
	/** Transforma el texto a mayúsculas. */
	uppercase?: boolean;
	/** Trunca el texto a 1 línea. */
	truncate?: boolean;
	/** Clases de Tailwind (Uniwind) adicionales. */
	className?: string;
}

const variantClasses: Record<TextVariant, string> = {
	super: 'font-super text-4xl',
	superBlack: 'font-super-black text-4xl',
	h1: 'font-super text-2xl',
	h2: 'font-display-bold text-xl',
	h3: 'font-display-bold text-lg',
	body: 'font-sans text-base',
	bodyMedium: 'font-sans-medium text-base',
	bodySemiBold: 'font-sans-semibold text-base',
	bodyBold: 'font-sans-bold text-base',
	label: 'font-sans-medium text-sm',
	labelBold: 'font-sans-bold text-sm',
	caption: 'font-sans text-xs',
	captionSemiBold: 'font-sans-semibold text-xs',
	captionBold: 'font-sans-bold text-xs',
};

/**
 * Componente base para texto con soporte para el sistema de diseño y temas usando Uniwind.
 *
 * Uso:
 *   <StyledText variant="h1">Título</StyledText>
 *   <StyledText variant="h2" muted>Subtítulo</StyledText>
 *   <StyledText variant="caption" className="text-brutalist-red">Texto custom</StyledText>
 */
export default function StyledText({
	variant = 'body',
	color,
	type,
	muted,
	brand,
	solid,
	uppercase,
	truncate,
	numberOfLines,
	className,
	style,
	...props
}: StyledTextProps) {
	// Determinar color base
	const colorClass = ((): string => {
		if (muted || type === 'muted') return 'text-on-surface-variant';
		if (brand || type === 'brand') return 'text-primary';
		if (solid || type === 'solid') return 'text-on-surface';
		if (color) {
			if (color.startsWith('#')) return `text-[${color}]`;
			return `text-${color}`;
		}
		return 'text-on-surface';
	})();

	return (
		<Text
			style={[truncate && { flexShrink: 1 }, style]}
			numberOfLines={numberOfLines ?? (truncate ? 1 : undefined)}
			ellipsizeMode={
				props.ellipsizeMode ?? (truncate ? 'tail' : undefined)
			}
			className={cn(
				variantClasses[variant],
				colorClass,
				uppercase && 'uppercase',
				className,
			)}
			{...props}
		/>
	);
}
