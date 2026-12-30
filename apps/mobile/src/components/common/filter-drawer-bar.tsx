import { Button } from '@/components/common/button';
import { FilterChip } from '@/components/common/filter-chip';
import StyledText from '@/components/common/styled-text';
import BottomSheet from '@/components/ui/bottom-sheets';
import { brand, rounded, type ThemeColors } from '@/constants/theme';
import { useHaptics } from '@/hooks/use-haptics';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles, useThemeColors } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
	FadeIn,
	FadeOut,
	LinearTransition,
	useAnimatedStyle,
	useSharedValue,
	withSequence,
	withSpring,
	withTiming,
	ZoomIn,
	ZoomOut,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface ActiveFilterItem {
	key: string;
	label: string;
	color?: string;
	textColor?: string;
	onRemove: () => void;
}

export interface FilterDrawerBarProps {
	activeFilters: ActiveFilterItem[];
	hasActiveFilters: boolean;
	onClearAll: () => void;
	sheetTitle: string;
	totalResults?: number;
	snapPoints?: (string | number)[];
	children: ReactNode;
}

/**
 * Compact filter trigger bar with dismissible active filter chips and a BottomSheet drawer.
 */
export function FilterDrawerBar({
	activeFilters,
	hasActiveFilters,
	onClearAll,
	sheetTitle,
	totalResults,
	snapPoints = ['82%'],
	children,
}: FilterDrawerBarProps) {
	const [isOpen, setIsOpen] = useState(false);
	const styles = useStyles(createStyles);
	const { colors } = useThemeColors();
	const haptics = useHaptics();
	const { t } = useT();

	const activeCount = activeFilters.length;
	const filterBtnScale = useSharedValue(1);
	const filterBadgeScale = useSharedValue(1);
	const prevCount = useRef(activeCount);

	useEffect(() => {
		if (prevCount.current === activeCount) return;

		if (activeCount > 0) {
			filterBtnScale.value = withSequence(
				withTiming(1.02, { duration: 50 }),
				withSpring(1, { damping: 26, stiffness: 420 }),
			);
			filterBadgeScale.value = withSequence(
				withTiming(1.1, { duration: 50 }),
				withSpring(1, { damping: 26, stiffness: 440 }),
			);
		} else {
			filterBtnScale.value = withSequence(
				withTiming(0.97, { duration: 45 }),
				withSpring(1, { damping: 26, stiffness: 420 }),
			);
		}

		prevCount.current = activeCount;
	}, [activeCount, filterBadgeScale, filterBtnScale]);

	const filterBtnAnimatedStyle = useAnimatedStyle(() => ({
		transform: [{ scale: filterBtnScale.value }],
	}));

	const filterBadgeAnimatedStyle = useAnimatedStyle(() => ({
		transform: [{ scale: filterBadgeScale.value }],
	}));

	return (
		<>
			<View style={styles.filterBar}>
				<AnimatedPressable
					layout={LinearTransition.springify()
						.damping(30)
						.stiffness(420)}
					onPressIn={() => {
						filterBtnScale.value = withSpring(0.96, {
							damping: 26,
							stiffness: 500,
						});
					}}
					onPressOut={() => {
						filterBtnScale.value = withSpring(1, {
							damping: 26,
							stiffness: 450,
						});
					}}
					onPress={() => {
						setIsOpen(true);
						haptics.light();
					}}
					accessibilityRole="button"
					className="shadow-brutalist-1"
					style={[styles.filterTriggerButton, filterBtnAnimatedStyle]}
				>
					<Ionicons
						name="options-outline"
						size={16}
						color={colors.onSurface}
					/>
					<StyledText
						variant="captionBold"
						style={{ color: colors.onSurface }}
					>
						{t('ui.filters')}
					</StyledText>
					{activeCount > 0 && (
						<Animated.View
							entering={ZoomIn.duration(100)}
							exiting={ZoomOut.duration(80)}
							style={[
								styles.filterCountBadge,
								filterBadgeAnimatedStyle,
							]}
						>
							<StyledText
								variant="captionBold"
								style={styles.filterCountBadgeText}
							>
								{activeCount}
							</StyledText>
						</Animated.View>
					)}
				</AnimatedPressable>

				{hasActiveFilters && (
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={styles.activeChipsContent}
						style={styles.activeChipsScroll}
					>
						{activeFilters.map((filter) => (
							<Animated.View
								key={filter.key}
								layout={LinearTransition.springify()
									.damping(30)
									.stiffness(420)}
								entering={ZoomIn.duration(100)}
								exiting={ZoomOut.duration(90)}
							>
								<FilterChip
									label={filter.label}
									icon="close"
									color={filter.color}
									textColor={filter.textColor}
									isSelected
									onPress={filter.onRemove}
								/>
							</Animated.View>
						))}

						<Animated.View
							layout={LinearTransition.springify()
								.damping(30)
								.stiffness(420)}
							entering={FadeIn.duration(100)}
							exiting={FadeOut.duration(80)}
						>
							<Pressable
								onPress={() => {
									onClearAll();
									haptics.light();
								}}
								accessibilityRole="button"
								style={styles.clearFiltersButton}
							>
								<StyledText variant="captionBold" muted>
									{t('ui.clearFilters')}
								</StyledText>
							</Pressable>
						</Animated.View>
					</ScrollView>
				)}
			</View>

			<BottomSheet
				isOpen={isOpen}
				onClose={() => setIsOpen(false)}
				title={sheetTitle}
				snapPoints={snapPoints}
			>
				<ScrollView
					showsVerticalScrollIndicator={false}
					contentContainerStyle={styles.sheetScrollContent}
				>
					{children}
				</ScrollView>

				<View style={styles.sheetFooter}>
					{hasActiveFilters && (
						<Button
							variant="nothing"
							className="flex-1"
							onPress={onClearAll}
						>
							<Button.Text>{t('ui.clearFilters')}</Button.Text>
						</Button>
					)}
					<Button
						variant="primary"
						className="flex-1"
						onPress={() => setIsOpen(false)}
					>
						<Button.Text>
							{totalResults !== undefined
								? t('ui.viewResults', { count: totalResults })
								: t('ui.apply')}
						</Button.Text>
					</Button>
				</View>
			</BottomSheet>
		</>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		filterBar: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
		},
		filterTriggerButton: {
			minHeight: 44,
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1_5,
			paddingInline: spacing.sp3,
			paddingBlock: spacing.sp2,
			borderRadius: rounded.rnd3xl,
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainer,
		},
		filterCountBadge: {
			minWidth: 20,
			height: 20,
			borderRadius: 10,
			backgroundColor: brand.primary,
			alignItems: 'center',
			justifyContent: 'center',
			paddingInline: spacing.sp1_5,
		},
		filterCountBadgeText: {
			color: '#ffffff',
		},
		activeChipsScroll: {
			flex: 1,
			borderRadius: rounded.md,
		},
		activeChipsContent: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
			paddingRight: spacing.sp2,
		},
		clearFiltersButton: {
			minHeight: 44,
			justifyContent: 'center',
			paddingInline: spacing.sp2,
		},
		sheetScrollContent: {
			gap: spacing.sp4,
			paddingBottom: spacing.sp4,
		},
		sheetFooter: {
			flexDirection: 'row',
			gap: spacing.sp3,
			paddingTop: spacing.sp5,
			borderTopWidth: 1,
			borderTopColor: colors.outlineVariant,
		},
	});
