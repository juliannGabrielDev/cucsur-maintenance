import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import TopAppBar from '@/components/ui/top-app-bar';
import { useViewReport } from '@/hooks/use-reports';
import { useT } from '@/hooks/use-t';
import { ThemeColors, useStyles } from '@/hooks/use-theme';
import { useAuthStore } from '@/stores/use-auth-store';
import { createScreenStyles } from '@/styles/common';
import {
	getReportDetailErrorState,
	getRoleReportReturnRoute,
} from '@/utils/report-access-error';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ReportDetails, { ReportDetailsSkeleton } from './report-details';

export default function ReportDetailsScreen() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles((c) => createStyles(c));
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const router = useRouter();
	const { t } = useT();
	const role = useAuthStore((state) => state.user?.role);

	// ==========================================
	// fetch
	// ==========================================
	const { id } = useLocalSearchParams<{ id: string }>();
	const {
		data: report,
		isLoading,
		isError,
		error,
		refetch: refetchReport,
		isRefetching: isReportRefetching,
	} = useViewReport(id);

	const handleRefresh = async () => {
		await refetchReport();
	};

	const errorState = isError ? getReportDetailErrorState(error) : null;
	const returnTarget = getRoleReportReturnRoute(role);

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<View style={styles.container}>
			<DotBackground />
			<TopAppBar />
			<KeyboardAvoidingView style={{ flex: 1 }}>
				<PullToRefresh
					refreshing={isReportRefetching}
					onRefresh={handleRefresh}
				>
					<ScrollView
						contentContainerStyle={screenStyles.screen}
						showsHorizontalScrollIndicator={false}
					>
						{isLoading ? (
							<ReportDetailsSkeleton />
						) : report ? (
							<ReportDetails report={report} />
						) : errorState?.kind === 'forbidden' ? (
							<ErrorState
								title={errorState.title}
								description={errorState.description}
								retryLabel={returnTarget.label}
								onRetry={() =>
									router.replace(returnTarget.href as Href)
								}
							/>
						) : errorState?.kind === 'error' ? (
							<ErrorState
								title={errorState.title}
								description={errorState.description}
								onRetry={handleRefresh}
							/>
						) : (
							<EmptyState title={t('reports.detail.notFound')} />
						)}
					</ScrollView>
				</PullToRefresh>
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
