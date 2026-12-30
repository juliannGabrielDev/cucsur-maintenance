import { ErrorState } from '@/components/common/error-state';
import { NetworkStatusBanner } from '@/components/common/network-status-banner';
import { DotBackground } from '@/components/ui/dot-background';
import {
	AlertOptions,
	AlertProvider,
	useCustomAlert,
} from '@/context/alert-context';
import { BlurTargetProvider } from '@/context/blur-target-context';
import { useThemeColors } from '@/hooks/use-theme';
import { translate } from '@/i18n';
import { useAuthStore } from '@/stores/use-auth-store';
import { useLocaleStore } from '@/stores/use-locale-store';
import { useThemeStore } from '@/stores/use-theme-store';
import { Anton_400Regular } from '@expo-google-fonts/anton';
import {
	Inter_400Regular,
	Inter_400Regular_Italic,
	Inter_500Medium,
	Inter_600SemiBold,
	Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
	Poppins_400Regular,
	Poppins_500Medium,
	Poppins_600SemiBold,
	Poppins_700Bold,
	Poppins_900Black,
} from '@expo-google-fonts/poppins';
import {
	MutationCache,
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error: _error, retry }: ErrorBoundaryProps) {
	const locale = useLocaleStore.getState().locale;
	return (
		<DotBackground
			style={{
				flex: 1,
				justifyContent: 'center',
				paddingHorizontal: 24,
			}}
		>
			<ErrorState
				title={translate(locale, 'common.errorStateTitle')}
				description={translate(
					locale,
					'common.errorBoundaryDescription',
				)}
				retryLabel={translate(locale, 'common.retry')}
				onRetry={retry}
			/>
		</DotBackground>
	);
}

const showAlertHandler: {
	current: (title: string, options?: AlertOptions) => void;
} = {
	current: () => {},
};

const queryClient = new QueryClient({
	queryCache: new QueryCache({
		onError: (error, query) => {
			const locale = useLocaleStore.getState().locale;
			const message =
				(query.meta?.errorMessage as string | undefined) ??
				translate(locale, 'common.unexpectedLoadError');
			showAlertHandler.current(translate(locale, 'common.error'), {
				message,
			});
		},
	}),
	mutationCache: new MutationCache({
		onError: (error, _variables, _context, mutation) => {
			const locale = useLocaleStore.getState().locale;
			const message =
				(mutation.meta?.errorMessage as string | undefined) ??
				translate(locale, 'common.unexpectedSaveError');
			showAlertHandler.current(translate(locale, 'common.error'), {
				message,
			});
		},
	}),
});

export default function RootLayout() {
	const [loaded, error] = useFonts({
		'Anton-Regular': Anton_400Regular,
		'Inter-Regular': Inter_400Regular,
		'Inter-Regular-Italic': Inter_400Regular_Italic,
		'Inter-Medium': Inter_500Medium,
		'Inter-SemiBold': Inter_600SemiBold,
		'Inter-Bold': Inter_700Bold,
		'Poppins-Regular': Poppins_400Regular,
		'Poppins-Medium': Poppins_500Medium,
		'Poppins-SemiBold': Poppins_600SemiBold,
		'Poppins-Bold': Poppins_700Bold,
		'Poppins-Black': Poppins_900Black,
		'Alan-Sans-ExtraBold': require('@/assets/fonts/alan-sans/AlanSans-ExtraBold.ttf'),
		'Alan-Sans-Black': require('@/assets/fonts/alan-sans/AlanSans-Black.ttf'),
	});

	const { restoreSession, isLoading } = useAuthStore();
	const restoreThemePreference = useThemeStore(
		(state) => state.restorePreference,
	);
	const restoreLocale = useLocaleStore((state) => state.restoreLocale);
	const { colors } = useThemeColors();

	useEffect(() => {
		restoreSession();
		restoreThemePreference();
		restoreLocale();
	}, [restoreSession, restoreThemePreference, restoreLocale]);

	useEffect(() => {
		if (loaded || error) {
			SplashScreen.hideAsync();
		}
	}, [loaded, error]);

	if (!loaded && !error) {
		return null;
	}

	if (isLoading) {
		return (
			<View
				style={{
					flex: 1,
					justifyContent: 'center',
					alignItems: 'center',
					backgroundColor: colors.surface,
				}}
			>
				<ActivityIndicator size="large" color={colors.onSurface} />
			</View>
		);
	}

	return (
		<AlertProvider>
			<AppContent />
		</AlertProvider>
	);
}

function AppContent() {
	const { showAlert } = useCustomAlert();
	const { isDark } = useThemeColors();
	const { user, isAuthenticated } = useAuthStore();
	const insets = useSafeAreaInsets();

	useEffect(() => {
		showAlertHandler.current = showAlert;
	}, [showAlert]);

	useEffect(() => {
		if (!isAuthenticated) {
			queryClient.clear();
		}
	}, [isAuthenticated]);

	const role = user?.role;

	return (
		<QueryClientProvider client={queryClient}>
			<GestureHandlerRootView style={{ flex: 1 }}>
				<BlurTargetProvider>
					<StatusBar style={isDark ? 'light' : 'dark'} />
					<Stack screenOptions={{ headerShown: false }}>
						<Stack.Protected guard={!isAuthenticated}>
							<Stack.Screen name="auth" />
							<Stack.Screen name="register" />
							<Stack.Screen name="forgot-password" />
						</Stack.Protected>

						<Stack.Protected
							guard={isAuthenticated && role === 'MEMBER'}
						>
							<Stack.Screen name="(member)" />
						</Stack.Protected>

						<Stack.Protected
							guard={
								isAuthenticated && role === 'DEPARTMENT_HEAD'
							}
						>
							<Stack.Screen name="(head)" />
						</Stack.Protected>

						<Stack.Protected
							guard={isAuthenticated && role === 'TECHNICIAN'}
						>
							<Stack.Screen name="(technician)" />
						</Stack.Protected>

						<Stack.Protected
							guard={isAuthenticated && role === 'MANAGER'}
						>
							<Stack.Screen name="(manager)" />
						</Stack.Protected>
					</Stack>
					<View
						className="bg-surface-container"
						style={{
							position: 'absolute',
							top: 0,
							left: 0,
							right: 0,
							height: insets.top,
							zIndex: 9999,
						}}
					/>
					<View
						className="bg-surface-container"
						style={{
							position: 'absolute',
							bottom: 0,
							left: 0,
							right: 0,
							height: insets.bottom,
							zIndex: 9999,
						}}
					/>
					<NetworkStatusBanner />
				</BlurTargetProvider>
			</GestureHandlerRootView>
		</QueryClientProvider>
	);
}
