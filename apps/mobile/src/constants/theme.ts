/**
 * Sistema de tokens de diseño — fuente única de verdad para el lenguaje visual de la app.
 *
 * Uso:
 *   import { colors, fonts } from '@/constants/theme';
 *   // Luego consúmelos a través de los hooks useThemeColors() / useStyles().
 */

// Colores de acento (independientes del tema) =================================
export const brand = {
	primary: '#3b82f6', // blue-500
	secondary: '#ff9f1c',
	danger: '#ff6b6b',
	cancel: '#71717a',
	brutalistBlue: '#3b82f6',
	brutalistGreen: '#55db9c', // green-400
	brutalistRed: '#ff6b6b',
	brutalistYellow: '#ffde59',
	brutalistTeal: '#2dd4bf',
	brutalistPurple: '#545AFF',
	brutalistCyan: '#00E0C6',
	brutalistOrange: '#FF9F1C',
	brutalistPink: '#FF6B9D',
} as const;

// Tokens de color semánticos por esquema de color =============================
export const light = {
	divider: '#e4e4e7', // zinc-200
	surfaceFieldFocus: '#eff6ff',
	shadow: '#3f3f46', // zinc-700
	dot: 'rgba(0, 0, 0, 0.3)',
	surfaceDim: '#ffffff',
	surface: '#f4f4f5', // zinc-100
	surfaceBright: '#ffffff',
	surfaceContainerLow: '#ffffff',
	inverseSurfaceContainerLow: '#09090b', // zinc-950
	surfaceContainer: '#ffffff',
	scHover: '#f4f4f5', // zinc-100
	inverseSurfaceContainer: '#101013',
	surfaceContainerHigh: '#fafafa', // zinc-50
	schHover: '#f4f4f5', // zinc-100
	inverseSurfaceContainerHigh: '#18181b', // zinc-900
	surfaceContainerHighest: '#e4e4e7', // zinc-200
	onSurface: '#27272a', // zinc-800
	inverseOnSurface: '#f4f4f5', // zinc-100
	onSurfaceVariant: '#52525b', // zinc-600
	outline: '#09090b', // zinc-950
	outlineVariant: '#a1a1aa', // zinc-400
	// Alias de conveniencia
	icon: '#687076',
	tabIconDefault: '#687076',
	tabIconSelected: '#3b82f6', // brand.primary
	tint: '#3b82f6',
} as const;

export const dark = {
	divider: '#27272a', // zinc-800
	surfaceFieldFocus: '#1d1d1e',
	shadow: '#d4d4d8', // zinc-300
	dot: 'rgba(255, 255, 255, 0.15)',
	surfaceDim: '#09090b', // zinc-950
	surface: '#18181b', // zinc-900
	surfaceBright: '#18181b', // zinc-900
	surfaceContainerLow: '#09090b', // zinc-950
	inverseSurfaceContainerLow: '#ffffff',
	surfaceContainer: '#101013',
	scHover: '#18181b', // zinc-900
	inverseSurfaceContainer: '#ffffff',
	surfaceContainerHigh: '#18181b', // zinc-900
	schHover: '#27272a', // zinc-800
	inverseSurfaceContainerHigh: '#fafafa', // zinc-50
	surfaceContainerHighest: '#27272a', // zinc-800
	onSurface: '#f4f4f5', // zinc-100
	inverseOnSurface: '#27272a', // zinc-800
	onSurfaceVariant: '#d4d4d8', // zinc-300
	outline: '#fafafa', // zinc-50
	outlineVariant: '#71717a', // zinc-500
	// Alias de conveniencia
	icon: '#9BA1A6',
	tabIconDefault: '#9BA1A6',
	tabIconSelected: '#ffffff',
	tint: '#ffffff',
} as const;

/**
 * Forma de los tokens de color semánticos.
 * Tanto light como dark cumplen esta interfaz.
 **/
export interface ThemeColors {
	surfaceFieldFocus: string;
	divider: string;
	shadow: string;
	dot: string;
	surfaceDim: string;
	surface: string;
	surfaceBright: string;
	surfaceContainerLow: string;
	inverseSurfaceContainerLow: string;
	surfaceContainer: string;
	scHover: string;
	inverseSurfaceContainer: string;
	surfaceContainerHigh: string;
	schHover: string;
	inverseSurfaceContainerHigh: string;
	surfaceContainerHighest: string;
	onSurface: string;
	inverseOnSurface: string;
	onSurfaceVariant: string;
	outline: string;
	outlineVariant: string;
	icon: string;
	tabIconDefault: string;
	tabIconSelected: string;
	tint: string;
}

export const colors: { light: ThemeColors; dark: ThemeColors } = {
	light,
	dark,
};

// Tokens tipográficos =========================================================
export const fonts = {
	super: 'Alan-Sans-ExtraBold',
	superBlack: 'Alan-Sans-Black',
	// Familia sans-serif (Inter)
	sans: 'Inter-Regular',
	sansMedium: 'Inter-Medium',
	sansSemibold: 'Inter-SemiBold',
	sansBold: 'Inter-Bold',
	// Familia display (Poppins)
	display: 'Poppins-Regular',
	displayMedium: 'Poppins-Medium',
	displaySemibold: 'Poppins-SemiBold',
	displayBold: 'Poppins-Bold',
	displayBlack: 'Poppins-Black',
} as const;

export type FontKeys = keyof typeof fonts;

// Escala de espaciado y tamaños (padding, margin, gap, etc) ===================
export const spacing = {
	xs: 4,
	sm: 8,
	md: 16,
	lg: 24,
	xl: 32,
	xxl: 48,
	sp0_5: 2,
	sp1: 4,
	sp1_5: 6,
	sp2: 8,
	sp2_5: 10,
	sp3: 12,
	sp4: 16,
	sp5: 20,
	sp6: 24,
	sp7: 28,
	sp8: 32,
	sp9: 36,
	sp10: 40,
	sp11: 44,
	sp12: 48,
} as const;

export const rounded = {
	md: 6,
	lg: 8,
	rnd3xl: 24,
};

// Escala de tamaños de fuente — equivalente a la escala de Tailwind ===========
// Cada entrada tiene { size, lineHeight } para usar ambos valores juntos.
export const fontSizes = {
	xs: { size: 12, lineHeight: 16 }, // text-xs
	sm: { size: 14, lineHeight: 20 }, // text-sm
	base: { size: 16, lineHeight: 24 }, // text-base
	lg: { size: 18, lineHeight: 28 }, // text-lg
	xl: { size: 20, lineHeight: 28 }, // text-xl
	fz2xl: { size: 24, lineHeight: 32 }, // text-2xl
	fz3xl: { size: 30, lineHeight: 36 }, // text-3xl
	fz4xl: { size: 36, lineHeight: 40 }, // text-4xl
	fz5xl: { size: 48, lineHeight: 48 }, // text-5xl
	fz6xl: { size: 60, lineHeight: 60 }, // text-6xl
	fz7xl: { size: 72, lineHeight: 72 }, // text-7xl
	fz8xl: { size: 96, lineHeight: 96 }, // text-8xl
	fz9xl: { size: 128, lineHeight: 128 }, // text-9xl
} as const;

export type FontSizeKey = keyof typeof fontSizes;
