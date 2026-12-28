import type { AccessibilityRole, AccessibilityState } from 'react-native';

export interface ButtonA11yInput {
	disabled?: boolean;
	accessibilityRole?: AccessibilityRole;
	accessibilityState?: AccessibilityState;
}

export function getButtonAccessibilityProps({
	disabled = false,
	accessibilityRole,
	accessibilityState,
}: ButtonA11yInput): {
	accessible: true;
	accessibilityRole: AccessibilityRole;
	accessibilityState: AccessibilityState;
} {
	return {
		accessible: true,
		accessibilityRole: accessibilityRole ?? 'button',
		accessibilityState: {
			...accessibilityState,
			disabled: Boolean(disabled || accessibilityState?.disabled),
		},
	};
}

export interface BoxA11yInput {
	isPressable: boolean;
	accessibilityRole?: AccessibilityRole;
	accessibilityState?: AccessibilityState;
}

export function getBoxAccessibilityProps({
	isPressable,
	accessibilityRole,
	accessibilityState,
}: BoxA11yInput):
	| {
			accessible: true;
			accessibilityRole: AccessibilityRole;
			accessibilityState?: AccessibilityState;
	  }
	| Record<string, never> {
	if (!isPressable) {
		return {};
	}
	return {
		accessible: true,
		accessibilityRole: accessibilityRole ?? 'button',
		...(accessibilityState ? { accessibilityState } : {}),
	};
}

/**
 * Scales line height with OS fontScale so wrapped lines and per-line native
 * underlines never overlap at enlarged accessibility font sizes (e.g. 200%).
 */
export function getScalableLineHeight(
	baseFontSize: number,
	fontScale: number,
	ratio = 1.7,
): number {
	const safeScale = Number.isFinite(fontScale) && fontScale > 0 ? fontScale : 1;
	const safeSize = Number.isFinite(baseFontSize) && baseFontSize > 0 ? baseFontSize : 14;
	return Math.ceil(safeSize * safeScale * ratio);
}
