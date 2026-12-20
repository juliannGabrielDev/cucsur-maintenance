import { BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DynamicTabButton } from './dynamic-tab-button';

export function CustomTabBar({
	state,
	descriptors,
	emitter,
	navigateToTab,
}: BottomTabBarProps) {
	const insets = useSafeAreaInsets();

	// Hide tab bar if screen options specify display: 'none'
	const currentRoute = state.routes[state.index];
	const currentOptions = descriptors[currentRoute.key].options;
	if ((currentOptions.tabBarStyle as any)?.display === 'none') {
		return null;
	}

	return (
		<View
			className="bg-surface-container flex-row px-4 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]"
			style={[
				styles.tabBar,
				{
					paddingBottom: Math.max(insets.bottom, 12),
					height: 68 + Math.max(insets.bottom, 12),
				},
			]}
		>
			{state.routes.map((route: any, index: number) => {
				const { options } = descriptors[route.key];
				const label =
					options.tabBarLabel !== undefined
						? options.tabBarLabel
						: options.title !== undefined
							? options.title
							: route.name;

				// Skip rendering internal/hidden routes or those explicitly hidden
				if (
					route.name.startsWith('+') ||
					route.name.startsWith('_') ||
					(options as any).href === null ||
					(options.tabBarButton &&
						options.tabBarButton({} as any) === null)
				) {
					return null;
				}

				const isFocused = state.index === index;

				const onPress = () => {
					const event = emitter.emit({
						type: 'tabPress',
						target: route.key,
						canPreventDefault: true,
					});

					if (!isFocused && !event.defaultPrevented) {
						navigateToTab(route.key);
					}
				};

				// Fallback icons if not provided in options
				let icon: any = 'square';
				if (options.tabBarIcon) {
					icon = options.tabBarIcon;
				} else {
					if (route.name === 'index') {
						icon = 'home';
					} else if (route.name === 'about') {
						icon = 'information-circle';
					}
				}

				return (
					<DynamicTabButton
						key={route.key}
						icon={icon}
						label={typeof label === 'string' ? label : route.name}
						accessibilityState={isFocused ? { selected: true } : {}}
						onPress={onPress}
						style={styles.tabButton}
					/>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	tabBar: {
		position: 'relative',
		overflow: 'visible',
		alignItems: 'center',
		justifyContent: 'space-around',
		zIndex: 99,
	},
	tabButton: {
		height: '100%',
		justifyContent: 'flex-end',
	},
});
export default CustomTabBar;
