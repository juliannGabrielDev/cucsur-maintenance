import { useT } from '@/hooks/use-t';
import { useThemeColors } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { usePathname, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, {
	FadeIn,
	FadeOut,
	LinearTransition,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TopAppBar() {
	const router = useRouter();
	const pathname = usePathname();
	const insets = useSafeAreaInsets();
	const { colors } = useThemeColors();
	const { t } = useT();

	const isTabScreen = [
		'/',
		'/new-fault',
		'/new-service',
		'/faults',
		'/services',
		'/departments',
		'/staff',
		'/users',
		'/my-department',
		'/new-report',
		'/tasks',
		'/history',
		'/about',
	].includes(pathname);
	const showBack = !isTabScreen;
	const showNotifications = pathname !== '/notifications';
	const showSettings = pathname !== '/settings';

	const showCreate = pathname === '/faults' || pathname === '/services';
	const createRoute =
		pathname === '/faults' ? '/reports/new-fault' : '/reports/new-service';

	return (
		<View
			className="flex-row items-center justify-between"
			style={{
				position: 'absolute',
				top: insets.top + 4,
				left: 20,
				right: 20,
				zIndex: 50,
			}}
		>
			{/* Botón de atrás (a la izquierda) */}
			<View className="h-12 w-12">
				{showBack && (
					<Animated.View
						entering={FadeIn.duration(200)}
						exiting={FadeOut.duration(200)}
					>
						<Pressable
							onPress={() => {
								Haptics.impactAsync(
									Haptics.ImpactFeedbackStyle.Light,
								);
								router.back();
							}}
							accessibilityRole="button"
							accessibilityLabel={t('nav.back')}
							className="size-12 items-center justify-center rounded-full shadow-sm"
							style={({ pressed }) => [
								{
									backgroundColor: pressed
										? colors.scHover
										: colors.surfaceContainer,
								},
							]}
						>
							<Ionicons
								name="arrow-back"
								size={28}
								color={colors.onSurface}
							/>
						</Pressable>
					</Animated.View>
				)}
			</View>

			{/* Contenedor de acciones (a la derecha) */}
			<View className="flex-row items-center gap-1.5">
				<View className="relative">
					<Animated.View
						layout={LinearTransition.duration(200)}
						className="bg-surface-container flex-row overflow-hidden rounded-full shadow-sm"
					>
						{showCreate && (
							<Animated.View
								entering={FadeIn.duration(200)}
								exiting={FadeOut.duration(200)}
								layout={LinearTransition.duration(200)}
							>
								<Pressable
									onPress={() => {
										Haptics.impactAsync(
											Haptics.ImpactFeedbackStyle.Light,
										);
										router.push(createRoute);
									}}
									accessibilityRole="button"
									accessibilityLabel={t('nav.createReport')}
									className="size-12 items-center justify-center rounded-full"
									style={({ pressed }) => [
										{
											backgroundColor: pressed
												? colors.scHover
												: colors.surfaceContainer,
										},
									]}
								>
									<Ionicons
										name="add"
										size={28}
										color={colors.onSurface}
									/>
								</Pressable>
							</Animated.View>
						)}

						{showNotifications && (
							<Animated.View
								entering={FadeIn.duration(200)}
								exiting={FadeOut.duration(200)}
								layout={LinearTransition.duration(200)}
							>
								<Pressable
									onPress={() => {
										Haptics.impactAsync(
											Haptics.ImpactFeedbackStyle.Light,
										);
										router.push('/notifications');
									}}
									accessibilityRole="button"
									accessibilityLabel={t('nav.notifications')}
									className="size-12 items-center justify-center rounded-full"
									style={({ pressed }) => [
										{
											backgroundColor: pressed
												? colors.scHover
												: colors.surfaceContainer,
										},
									]}
								>
									<Ionicons
										name="notifications-outline"
										size={28}
										color={colors.onSurface}
									/>
								</Pressable>
							</Animated.View>
						)}

						{showSettings && (
							<Animated.View
								entering={FadeIn.duration(200)}
								exiting={FadeOut.duration(200)}
								layout={LinearTransition.duration(200)}
							>
								<Pressable
									onPress={() => {
										Haptics.impactAsync(
											Haptics.ImpactFeedbackStyle.Light,
										);
										router.push('/settings');
									}}
									accessibilityRole="button"
									accessibilityLabel={t('nav.settings')}
									className="size-12 items-center justify-center rounded-full"
									style={({ pressed }) => [
										{
											backgroundColor: pressed
												? colors.scHover
												: colors.surfaceContainer,
										},
									]}
								>
									<Ionicons
										name="settings-outline"
										size={24}
										color={colors.onSurface}
									/>
								</Pressable>
							</Animated.View>
						)}
					</Animated.View>
				</View>
			</View>
		</View>
	);
}
