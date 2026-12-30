import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import TopAppBar from '@/components/ui/top-app-bar';
import {
	UserDetails,
	UserDetailsSkeleton,
} from '@/components/users/user-details';
import { ThemeColors } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles } from '@/hooks/use-theme';
import { useViewUser } from '@/hooks/use-users';
import { createScreenStyles } from '@/styles/common';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function UserDetailsScreen() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles((c) => createStyles(c));
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const { t } = useT();

	// ==========================================
	// fetch
	// ==========================================
	const { id } = useLocalSearchParams<{ id: string }>();
	const {
		data: user,
		isLoading,
		isError,
		refetch,
	} = useViewUser(String(id));

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<View style={styles.container}>
			<DotBackground />
			<TopAppBar />
			<KeyboardAvoidingView style={{ flex: 1 }}>
				<ScrollView
					contentContainerStyle={screenStyles.screen}
					showsVerticalScrollIndicator={false}
				>
					{isLoading ? (
						<UserDetailsSkeleton />
					) : isError ? (
						<ErrorState
							title={t('users.detail.loadErrorTitle')}
							onRetry={refetch}
						/>
					) : user ? (
						<UserDetails user={user} />
					) : (
						<EmptyState title={t('users.detail.notFound')} />
					)}
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			backgroundColor: colors.surface,
			flex: 1,
		},
	});
