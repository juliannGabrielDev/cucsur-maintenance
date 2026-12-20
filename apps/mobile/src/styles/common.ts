import {
	fontSizes,
	rounded,
	spacing,
	type ThemeColors,
} from '@/constants/theme';
import { StyleSheet } from 'react-native';
import { EdgeInsets } from 'react-native-safe-area-context';

/**
 * Static styles
 */
export const commonStyles = StyleSheet.create({
	rowCenter: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	rowBetween: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
});

/**
 * Dynamic styles
 */
export const createSharedStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		title: {
			width: '100%',
			textAlign: 'center',
			fontSize: fontSizes.fz6xl.size,
			lineHeight: fontSizes.fz6xl.lineHeight,
		},
		subtitle: {
			width: '100%',
			textAlign: 'center',
		},
		divider: {
			height: 1,
			width: '100%',
			backgroundColor: colors.divider,
		},
		tag: {
			borderWidth: 2,
			borderColor: colors.outline,
			borderRadius: rounded.lg,
			flexDirection: 'row',
			gap: spacing.sp1_5,
			alignItems: 'center',
			paddingInline: spacing.sp2_5,
			paddingBlock: spacing.sp0_5,
		},
		card: {
			backgroundColor: colors.surfaceContainer,
			borderRadius: rounded.rnd3xl,
			padding: spacing.sp4,
		},
		filterSection: {
			gap: spacing.sp3,
			backgroundColor: colors.surfaceContainerHighest,
			paddingBlock: spacing.sp4,
			borderRadius: rounded.rnd3xl,
		},
		filterRow: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			alignItems: 'center',
			paddingInline: spacing.sp4,
			gap: spacing.sp2,
		},
		horizontalScrollContent: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
			paddingInline: spacing.sp4,
			marginRight: spacing.sp4,
		},
		filterChip: {
			minHeight: 40,
			paddingBlock: spacing.sp2,
			paddingInline: spacing.sp3,
		},
	});

/**
 * Dynamic screen styles
 */
export const createScreenStyles = (insets: EdgeInsets) =>
	StyleSheet.create({
		screen: {
			paddingTop: insets.top + 72,
			paddingBottom: insets.bottom + 12,
			paddingHorizontal: 20,
			gap: 20,
		},
	});
