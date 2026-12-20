import { EmptyState } from '@/components/common/empty-state';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import TopAppBar from '@/components/ui/top-app-bar';
import { useViewReport } from '@/hooks/use-reports';
import { ThemeColors, useStyles } from '@/hooks/use-theme';
import { createScreenStyles } from '@/styles/common';
import { useLocalSearchParams } from 'expo-router';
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

	// ==========================================
	// fetch
	// ==========================================
	const { id } = useLocalSearchParams<{ id: string }>();
	const {
		data: report,
		isLoading,
		refetch: refetchReport,
		isRefetching: isReportRefetching,
	} = useViewReport(id);

	const handleRefresh = async () => {
		await refetchReport();
	};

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
						) : (
							<EmptyState title="Reporte no encontrado" />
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
