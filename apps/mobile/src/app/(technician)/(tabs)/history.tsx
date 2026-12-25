import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StyledText from '@/components/common/styled-text';
import { TabSwitcher } from '@/components/common/tab-switcher';
import { Input } from '@/components/forms/input';
import ReportCard, {
	ReportCardListSkeleton,
} from '@/components/reports/report-card';
import { useListReports } from '@/hooks/use-reports';
import { spacing, useStyles } from '@/hooks/use-theme';
import { createSharedStyles } from '@/styles/common';
import { ReportType } from '@/types/domain.types';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TechnicianHistory() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles(() => createStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	// ==========================================
	// fetch set up
	// ==========================================
	const [search, setSearch] = useState('');
	const [page, setPage] = useState(1);

	const [selectedReportType, setSelectedReportType] = useState<ReportType>(
		ReportType.FAULT,
	);

	// ==========================================
	// handlers
	// ==========================================

	function handleSearch(text: string) {
		setSearch(text);
		setPage(1);
	}
	function handleReportTypeFilter(type: ReportType) {
		if (type === selectedReportType) return;
		setSelectedReportType(type);
		setPage(1);
	}

	// ==========================================
	// FETCH
	// ==========================================

	const {
		data,
		isLoading: isReportsLoading,
		isError: isReportsError,
		refetch: refetchReports,
		isRefetching: isReportsRefetching,
	} = useListReports({
		page,
		status: 'CLOSED,CANCELLED',
		type: selectedReportType,
		search,
	});

	const reports = data?.data ?? [];
	const meta = data?.meta;

	const handleRefresh = async () => {
		await refetchReports();
	};

	// ==========================================
	// RENDER
	// ==========================================

	return (
		<PullToRefresh
			refreshing={isReportsRefetching}
			onRefresh={handleRefresh}
		>
			<ScrollView
				contentContainerStyle={styles.screen}
				showsVerticalScrollIndicator={false}
			>
				{/* Header */}
				<View>
					<StyledText variant="super" style={sharedStyles.title}>
						Historial
					</StyledText>

					<StyledText
						variant="labelBold"
						style={sharedStyles.subtitle}
						muted
					>
						{selectedReportType === ReportType.FAULT
							? 'Reportes de fallas cerrados o cancelados'
							: 'Solicitudes de servicio cerradas o canceladas'}
					</StyledText>
				</View>

				<TabSwitcher
					value={selectedReportType}
					onValueChange={(type) =>
						handleReportTypeFilter(type as ReportType)
					}
					style={{
						marginTop: spacing.sp4,
						marginInline: 'auto',
					}}
				>
					<TabSwitcher.Tab value={ReportType.FAULT} label="Fallas" />
					<TabSwitcher.Tab
						value={ReportType.SERVICE_REQUEST}
						label="Servicios"
					/>
				</TabSwitcher>

				{/* search section */}
				<Input>
					<Input.Container>
						<Input.Icon name="search-outline" />
						<Input.Field
							placeholder="Buscar..."
							value={search}
							onChangeText={handleSearch}
							returnKeyType="search"
						/>
					</Input.Container>
				</Input>

				{/* Lista de reportes */}
				{isReportsLoading ? (
					<ReportCardListSkeleton count={4} />
				) : isReportsError ? (
					<ErrorState
						title="No se pudo cargar el historial"
						description="Ocurrió un problema de conexión con el servidor."
						onRetry={handleRefresh}
					/>
				) : reports.length === 0 ? (
					<EmptyState
						icon="document-text"
						title="Sin historial"
						description="No tienes reportes cerrados o cancelados."
					/>
				) : (
					<View style={styles.list}>
						{reports.map((report) => (
							<ReportCard
								key={report.id}
								id={report.id}
								status={report.status}
								category={report.category}
								impact={report.impact}
								location={report.location}
								subject={report.subject}
								createdAt={report.createdAt}
								sede={report.sede}
								type={report.type}
							/>
						))}
					</View>
				)}

				{/* Paginación */}
				{meta && meta.lastPage > 1 && (
					<Pagination
						page={page}
						lastPage={meta.lastPage}
						hasNextPage={meta.hasNextPage}
						hasPreviousPage={meta.hasPreviousPage}
						isPending={isReportsLoading}
						onPageChange={setPage}
					/>
				)}
			</ScrollView>
		</PullToRefresh>
	);
}

const createStyles = (insets: EdgeInsets) =>
	StyleSheet.create({
		screen: {
			paddingTop: insets.top + 72,
			paddingBottom: insets.bottom + 20,
			paddingHorizontal: 20,
			gap: 20,
		},
		list: {
			gap: spacing.sp3,
		},
	});
