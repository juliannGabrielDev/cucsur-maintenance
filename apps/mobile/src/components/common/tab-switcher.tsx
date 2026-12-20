import StyledText from '@/components/common/styled-text';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useHaptics } from '@/hooks/use-haptics';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
	createContext,
	useContext,
	type ComponentProps,
	type ReactNode,
} from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface TabSwitcherProps<
	TValue extends string = string,
> extends ViewProps {
	/** Valor de la pestaña seleccionada actualmente. */
	value: TValue;
	/** Callback al cambiar de pestaña. */
	onValueChange: (value: TValue) => void;
	children: ReactNode;
}

export interface TabSwitcherTabProps {
	/** Valor que identifica esta pestaña. */
	value: string;
	/** Etiqueta de la pestaña. */
	label: string;
	/** Icono opcional de Ionicons. */
	icon?: IoniconName;
	disabled?: boolean;
}

// Contexto para componentes compuestos
type TabSwitcherContextType = {
	value: string;
	onValueChange: (value: string) => void;
};
const TabSwitcherContext = createContext<TabSwitcherContextType>({
	value: '',
	onValueChange: () => {},
});

/*
 * Componente TabSwitcher.
 *
 * Uso:
 *   <TabSwitcher value={activeTab} onValueChange={setActiveTab}>
 *     <TabSwitcher.Tab value="history" label="Historial" icon="git-branch-outline" />
 *     <TabSwitcher.Tab value="worklogs" label="Bitácora" icon="journal-outline" />
 *   </TabSwitcher>
 *
 * El componente TabSwitcher es el contenedor que expone el valor seleccionado
 * a través de contexto. TabSwitcher.Tab son los botones pill que consumen el
 * contexto para adaptar su estilo según la pestaña activa.
 */
function TabSwitcherRoot<TValue extends string = string>({
	value,
	onValueChange,
	children,
	style,
	className,
	...props
}: TabSwitcherProps<TValue>) {
	const styles = useStyles((c) => createStyles(c));

	return (
		<TabSwitcherContext.Provider
			value={{
				value,
				onValueChange: onValueChange as (value: string) => void,
			}}
		>
			<View
				className={cn('shadow-sm', className)}
				style={[styles.container, style]}
				{...props}
			>
				{children}
			</View>
		</TabSwitcherContext.Provider>
	);
}

// TabSwitcherTab ==============================================================
function TabSwitcherTab({
	value,
	label,
	icon,
	disabled = false,
}: TabSwitcherTabProps) {
	const styles = useStyles((c) => createStyles(c));
	const { colors } = useThemeColors();
	const haptics = useHaptics();
	const { value: selectedValue, onValueChange } =
		useContext(TabSwitcherContext);

	const isActive = selectedValue === value;
	const foreground = isActive ? '#ffffff' : colors.onSurfaceVariant;

	// Profundidad de sombra (2px en reposo, sin sombra al estar activo/sunkeado)
	const shadowDepth = isActive ? 0 : 2;
	const offset = useSharedValue(0);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateX: offset.get() - shadowDepth },
			{ translateY: offset.get() - shadowDepth },
		],
	}));

	const handlePress = () => {
		if (disabled) return;
		haptics.selection();
		onValueChange(value);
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
		<GestureDetector gesture={tap}>
			<Animated.View
				accessibilityRole="tab"
				accessibilityState={{ selected: isActive, disabled }}
				style={[disabled && styles.disabled]}
			>
				{/* Bloque de sombra */}
				<View className="bg-shadow" style={styles.shadowBlock}>
					{/* Superficie animada */}
					<Animated.View
						style={[
							animatedStyle,
							styles.tab,
							isActive && styles.tabActive,
						]}
					>
						{icon && (
							<Ionicons
								name={icon}
								size={16}
								color={foreground}
							/>
						)}
						<StyledText
							variant="captionBold"
							uppercase
							style={{ color: foreground }}
						>
							{label}
						</StyledText>
					</Animated.View>
				</View>
			</Animated.View>
		</GestureDetector>
	);
}

export const TabSwitcher = Object.assign(TabSwitcherRoot, {
	Tab: TabSwitcherTab,
});

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flexDirection: 'row',
			alignItems: 'center',
			alignSelf: 'flex-start',
			gap: spacing.sp2_5,
			borderWidth: 1,
			borderColor: `${colors.outline}1A`,
			borderRadius: 24,
			backgroundColor: colors.surfaceContainer,
			padding: spacing.sp3,
		},
		shadowBlock: {
			borderRadius: 999,
		},
		tab: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp1,
			borderRadius: 999,
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainer,
			paddingHorizontal: spacing.sp4,
			paddingVertical: spacing.sp1_5,
		},
		tabActive: {
			backgroundColor: brand.primary,
		},
		disabled: {
			opacity: 0.5,
		},
	});
