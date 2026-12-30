import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import {
	DepartmentDetails,
	DepartmentDetailsSkeleton,
} from '@/components/departments/department-details';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import TopAppBar from '@/components/ui/top-app-bar';
import { ThemeColors } from '@/constants/theme';
import { useViewDepartment } from '@/hooks/use-departments';
import { useT } from '@/hooks/use-t';
import { useStyles } from '@/hooks/use-theme';
import { createScreenStyles } from '@/styles/common';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function DepartmentDetailsScreen() {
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
		data: department,
		isLoading,
		isError,
		refetch,
	} = useViewDepartment(String(id));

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
						<DepartmentDetailsSkeleton />
					) : isError ? (
						<ErrorState
							title={t('departments.detail.loadErrorTitle')}
							onRetry={refetch}
						/>
					) : department ? (
						<DepartmentDetails department={department} />
					) : (
						<EmptyState title={t('departments.detail.notFound')} />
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
