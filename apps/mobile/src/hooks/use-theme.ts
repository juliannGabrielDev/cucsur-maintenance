/**
 * Patrón Fábrica de Estilos — hooks para estilos StyleSheet memoizados y conscientes del tema.
 *
 * ¿Por qué este enfoque?
 *   StyleSheet.create() compila los objetos de estilo una sola vez, y useMemo garantiza
 *   que la fábrica solo se vuelva a ejecutar cuando el esquema de color cambie realmente,
 *   no en cada renderizado. Esto elimina recálculos de estilos y evita la sobrecarga de
 *   serialización del bridge en cada re-render del componente.
 *
 * Ejemplo de uso:
 *   function createStyles(c: ThemeColors) {
 *     return StyleSheet.create({
 *       container: { flex: 1, backgroundColor: c.background },
 *       title:     { color: c.foreground, fontFamily: fonts.displayBold },
 *     })
 *   }
 *   const styles = useStyles(createStyles);
 */

import type { ThemeColors } from '@/constants/theme';
import { brand, colors, fontSizes, fonts, spacing } from '@/constants/theme';
import { useMemo } from 'react';
import {
	type ImageStyle,
	type TextStyle,
	type ViewStyle,
	useColorScheme,
} from 'react-native';

// ─── 1. Hook primitivo de colores ────────────────────────────────────────────

/**
 * Retorna los tokens de color semánticos resueltos para el esquema de color actual,
 * más una bandera de conveniencia `isDark`.
 */
export function useThemeColors(): { colors: ThemeColors; isDark: boolean } {
	const scheme = useColorScheme(); // 'light' | 'dark' | null (null = no determinado aún)
	const isDark = scheme === 'dark';
	return {
		isDark,
		colors: isDark ? colors.dark : colors.light,
	};
}

// ─── 2. Hook fábrica de estilos ─────────────────────────────────────────────

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

type StyleFactory<T extends NamedStyles<T>> = (
	themeColors: ThemeColors,
) => T;

/**
 * Recibe una función fábrica de estilos y retorna un objeto StyleSheet memoizado.
 *
 * La fábrica recibe los tokens de color del tema actual para que nunca escribas
 * valores hex directamente en los componentes. Los estilos solo se recalculan cuando
 * el esquema de color cambia (toggle isDark), no en cada renderizado.
 *
 * @param styleFactory  Función pura: (colors) => StyleSheet.create({ … })
 */
export function useStyles<T extends NamedStyles<T>>(
	styleFactory: StyleFactory<T>,
): T {
	const { colors: themeColors, isDark } = useThemeColors();

	return useMemo(
		() => styleFactory(themeColors),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[isDark], // la referencia de themeColors cambia con isDark; solo rastreamos isDark
	);
}

// Re-exportamos los tokens para que los componentes puedan importar todo desde un solo lugar
export { brand, colors, fontSizes, fonts, spacing };
export type { ThemeColors };
