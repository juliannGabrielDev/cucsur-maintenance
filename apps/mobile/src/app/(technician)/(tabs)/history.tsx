import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FilterChip, FilterChipGroup } from '@/components/common/filter-chip';
import {
	FilterDrawerBar,
	type ActiveFilterItem,
} from '@/components/common/filter-drawer-bar';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StyledText from '@/components/common/styled-text';
import { TabSwitcher } from '@/components/common/tab-switcher';
import { Input } from '@/components/forms/input';
import ReportCard, {
	ReportCardListSkeleton,
} from '@/components/reports/report-card';
import { useDebounce } from '@/hooks/use-debounce';
import { useListReports } from '@/hooks/use-reports';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles } from '@/hooks/use-theme';
import { createSharedStyles } from '@/styles/common';
import { ReportStatus, ReportType } from '@/types/domain.types';
import { STATUS_CONFIG, getStatusLabel } from '@/utils/labels';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

const HISTORICAL_STATUSES = [
	ReportStatus.CLOSED,
	ReportStatus.CANCELLED,
] as const;

type HistoricalStatus = (typeof HISTORICAL_STATUSES)[number];

export default function TechnicianHistory() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles(() => createStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const { t, locale } = useT();

	// ==========================================
	// fetch set up
	// ==========================================
	const [search, setSearch] = useState('');
	const debouncedSearch = useDebounce(search, 500);
	const [page, setPage] = useState(1);
	const [selectedStatus, setSelectedStatus] = useState<
		HistoricalStatus | undefined
	>(undefined);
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

	function handleStatusFilter(status: HistoricalStatus) {
		setSelectedStatus(selectedStatus === status ? undefined : status);
		setPage(1);
	}

	function handleReportTypeFilter(type: ReportType) {
		if (type === selectedReportType) return;
		setSelectedReportType(type);
		setSelectedStatus(undefined);
		setPage(1);
	}

	function handleClearFilters() {
		setSearch('');
		setSelectedStatus(undefined);
		setPage(1);
	}

	const activeFilters = useMemo<ActiveFilterItem[]>(() => {
		const items: ActiveFilterItem[] = [];
		if (selectedStatus) {
			const config = STATUS_CONFIG[selectedStatus];
			items.push({
				key: 'status',
				label: getStatusLabel(selectedStatus, locale),
				color: config.color,
				textColor: config.textColor,
				onRemove: () => {
					setSelectedStatus(undefined);
					setPage(1);
				},
			});
		}
		return items;
	}, [selectedStatus, locale]);

	const hasActiveFilters = Boolean(
		debouncedSearch.trim() || search.trim() || selectedStatus,
	);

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
		status: selectedStatus ?? 'CLOSED,CANCELLED',
		type: selectedReportType,
		search: debouncedSearch || undefined,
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
						{t('tabs.history')}
					</StyledText>

					<StyledText
						variant="labelBold"
						style={sharedStyles.subtitle}
						muted
					>
						{selectedReportType === ReportType.FAULT
							? t('homes.tech.historyFaultsSubtitle')
							: t('homes.tech.historyServicesSubtitle')}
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
					<TabSwitcher.Tab
						value={ReportType.FAULT}
						label={t('tabs.faults')}
					/>
					<TabSwitcher.Tab
						value={ReportType.SERVICE_REQUEST}
						label={t('tabs.services')}
					/>
				</TabSwitcher>

				{/* search section */}
				<Input>
					<Input.Container>
						<Input.Icon name="search-outline" />
						<Input.Field
							placeholder={t('homes.searchPlaceholder')}
							value={search}
							onChangeText={handleSearch}
							returnKeyType="search"
						/>
					</Input.Container>
				</Input>

				{/* Filter drawer (historical statuses only) */}
				<FilterDrawerBar
					activeFilters={activeFilters}
					hasActiveFilters={hasActiveFilters}
					onClearAll={handleClearFilters}
					sheetTitle={t('homes.filterHistoryTitle')}
					totalResults={meta?.total}
				>
					<FilterChipGroup label={t('homes.statusFilter')}>
						{HISTORICAL_STATUSES.map((status) => {
							const config = STATUS_CONFIG[status];
							return (
								<FilterChip
									key={status}
									label={getStatusLabel(status, locale)}
									color={config.color}
									textColor={config.textColor}
									isSelected={selectedStatus === status}
									onPress={() => handleStatusFilter(status)}
								/>
							);
						})}
					</FilterChipGroup>
				</FilterDrawerBar>

				{/* Lista de reportes */}
				{isReportsLoading ? (
					<ReportCardListSkeleton count={4} />
				) : isReportsError ? (
					<ErrorState
						title={t('reports.history.loadErrorTitle')}
						description={t('homes.connectionErrorDesc')}
						onRetry={handleRefresh}
					/>
				) : reports.length === 0 ? (
					<EmptyState
						icon="document-text"
						title={
							hasActiveFilters
								? t('homes.noResults')
								: t('homes.noHistory')
						}
						description={
							hasActiveFilters
								? t('homes.tech.historySearchEmpty')
								: t('homes.emptyTechHistory')
						}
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
