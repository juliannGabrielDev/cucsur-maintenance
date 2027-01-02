import Avatar from '@/components/common/avatar';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import {
	FilterChip,
	FilterChipGroup,
	FilterChipRow,
} from '@/components/common/filter-chip';
import {
	FilterDrawerBar,
	type ActiveFilterItem,
} from '@/components/common/filter-drawer-bar';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StatCard from '@/components/common/stat-card';
import StyledText from '@/components/common/styled-text';
import { TabSwitcher } from '@/components/common/tab-switcher';
import { Input } from '@/components/forms/input';
import ReportCard, {
	ReportCardListSkeleton,
} from '@/components/reports/report-card';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import type { ThemeColors } from '@/constants/theme';
import { useDebounce } from '@/hooks/use-debounce';
import { useMyDepartments } from '@/hooks/use-departments';
import { useListReports } from '@/hooks/use-reports';
import { useFaultsStats, useServicesStats } from '@/hooks/use-stats';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles } from '@/hooks/use-theme';
import { useAuthStore } from '@/stores/use-auth-store';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import {
	FaultCategory,
	ImpactLevel,
	ReportCategory,
	ReportStatus,
	ReportType,
	ServiceCategory,
} from '@/types/domain.types';
import { ApiHeadReportsStats } from '@/types/stats.types';
import {
	FAULT_CATEGORY_CONFIG,
	IMPACT_CONFIG,
	SERVICE_CATEGORY_CONFIG,
	STATUS_CONFIG,
	getImpactLabel,
	getLocalizedCategoryConfig,
	getLocalizedCategoryLabel,
	getStatusLabel,
} from '@/utils/labels';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HeadHome() {
	const router = useRouter();
	const user = useAuthStore((state) => state.user);
	const { t, locale } = useT();

	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const styles = useStyles((c) => createStyles(c));

	// ==========================================
	// fetch set up
	// ==========================================
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const debouncedSearch = useDebounce(search, 500);
	const [selectedReportType, setSelectedReportType] = useState<ReportType>(
		ReportType.FAULT,
	);
	const [selectedStatus, setSelectedStatus] = useState<
		ReportStatus | undefined
	>(undefined);
	const [selectedCategory, setSelectedCategory] = useState<
		ReportCategory | undefined
	>(undefined);
	const [selectedImpact, setSelectedImpact] = useState<
		ImpactLevel | undefined
	>(undefined);
	const [selectedDepartmentId, setSelectedDepartmentId] = useState<
		string | undefined
	>(undefined);

	const {
		data: myDepartments = [],
		isError: isDepartmentsError,
		refetch: refetchDepartments,
	} = useMyDepartments();
	const isMultiDepartment = myDepartments.length > 1;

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
		setSelectedCategory(undefined);
		setSelectedImpact(undefined);
		setPage(1);
	}

	function handleStatusFilter(status: ReportStatus) {
		setSelectedStatus(selectedStatus === status ? undefined : status);
		setPage(1);
	}

	function handleCategoryFilter(category: ReportCategory) {
		setSelectedCategory(
			selectedCategory === category ? undefined : category,
		);
		setPage(1);
	}

	function handleImpactFilter(impact: ImpactLevel) {
		setSelectedImpact(selectedImpact === impact ? undefined : impact);
		setPage(1);
	}

	function handleDepartmentFilter(departmentId?: string) {
		setSelectedDepartmentId(
			selectedDepartmentId === departmentId ? undefined : departmentId,
		);
		setPage(1);
	}

	function handleClearFilters() {
		setSearch('');
		setSelectedStatus(undefined);
		setSelectedCategory(undefined);
		setSelectedImpact(undefined);
		setSelectedDepartmentId(undefined);
		setPage(1);
	}

	const selectedCategoryConfig = getLocalizedCategoryConfig(
		selectedCategory,
		locale,
	);
	const selectedDepartment = myDepartments.find(
		(d) => d.id === selectedDepartmentId,
	);

	const activeFilters: ActiveFilterItem[] = (
		[
			selectedDepartment && {
				key: 'department',
				label: selectedDepartment.name,
				onRemove: () => handleDepartmentFilter(selectedDepartment.id),
			},
			selectedStatus !== undefined && {
				key: 'status',
				label: getStatusLabel(selectedStatus, locale),
				color: STATUS_CONFIG[selectedStatus].color,
				textColor: STATUS_CONFIG[selectedStatus].textColor,
				onRemove: () => handleStatusFilter(selectedStatus),
			},
			selectedCategory !== undefined &&
				selectedCategoryConfig && {
					key: 'category',
					label: selectedCategoryConfig.label,
					color: selectedCategoryConfig.color,
					textColor: selectedCategoryConfig.textColor,
					onRemove: () => handleCategoryFilter(selectedCategory),
				},
			selectedImpact !== undefined && {
				key: 'impact',
				label: getImpactLabel(selectedImpact, locale),
				color: IMPACT_CONFIG[selectedImpact].color,
				textColor: IMPACT_CONFIG[selectedImpact].textColor,
				onRemove: () => handleImpactFilter(selectedImpact),
			},
		] as (ActiveFilterItem | false)[]
	).filter((item): item is ActiveFilterItem => Boolean(item));

	const hasActiveFilters = Boolean(search || activeFilters.length > 0);

	// ==========================================
	// fetch
	// ==========================================
	const {
		data,
		isLoading: isReportsLoading,
		isError: isReportsError,
		refetch: refetchReports,
		isRefetching: isReportsRefetching,
	} = useListReports({
		page,
		search: debouncedSearch || undefined,
		type: selectedReportType,
		departmentId: selectedDepartmentId,
		status: selectedStatus,
		category: selectedCategory,
		impact: selectedImpact,
	});

	const reports = data?.data ?? [];
	const meta = data?.meta;

	const faultsStatsQuery = useFaultsStats<ApiHeadReportsStats>(
		selectedDepartmentId,
	);
	const servicesStatsQuery = useServicesStats<ApiHeadReportsStats>(
		selectedDepartmentId,
	);
	const activeStatsQuery =
		selectedReportType === ReportType.SERVICE_REQUEST
			? servicesStatsQuery
			: faultsStatsQuery;
	const stats = activeStatsQuery.data;
	const isStatsLoading = activeStatsQuery.isLoading;
	const isStatsError = activeStatsQuery.isError;
	const refetchStats = activeStatsQuery.refetch;

	const handleRefresh = async () => {
		await Promise.allSettled([
			refetchReports(),
			refetchStats(),
			refetchDepartments(),
		]);
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<KeyboardAvoidingView style={{ flex: 1 }}>
			<PullToRefresh
				refreshing={isReportsRefetching}
				onRefresh={handleRefresh}
			>
				<ScrollView
					contentContainerStyle={screenStyles.screen}
					showsVerticalScrollIndicator={false}
				>
					{/* header */}
					<View>
						<View style={styles.avatarContainer}>
							<Pressable
								onPress={() => router.push('/my-profile')}
								accessibilityRole="button"
								accessibilityLabel={t('homes.goToProfileA11y')}
								style={({ pressed }) => ({
									opacity: pressed ? 0.8 : 1,
								})}
							>
								<Avatar
									config={user?.avatar}
									photoUrl={user?.avatarPhotoUrl}
									size={100}
									shadowOffset={2}
								/>
							</Pressable>
						</View>
						<StyledText style={styles.greeting} variant="super">
							{t('homes.greeting', {
								name:
									user?.name.split(' ')[0] ||
									t('homes.defaultUser'),
							})}
						</StyledText>
						<StyledText
							style={sharedStyles.subtitle}
							variant="bodySemiBold"
							muted
						>
							{t('homes.summarySubtitle')}
						</StyledText>
					</View>

					{/* Department scope chips (multi-department heads) */}
					{isMultiDepartment && (
						<View style={sharedStyles.filterSection}>
							<FilterChipRow
								label={t('homes.departmentFilter')}
							>
								<FilterChip
									label={t('homes.allCount', {
										count: myDepartments.length,
									})}
									isSelected={
										selectedDepartmentId === undefined
									}
									onPress={() => {
										setSelectedDepartmentId(undefined);
										setPage(1);
									}}
								/>
								{myDepartments.map((dept) => (
									<FilterChip
										key={dept.id}
										label={
											(dept._count?.pendingReports ?? 0) >
											0
												? `${dept.name} (${dept._count?.pendingReports})`
												: dept.name
										}
										isSelected={
											selectedDepartmentId === dept.id
										}
										onPress={() =>
											handleDepartmentFilter(dept.id)
										}
									/>
								))}
							</FilterChipRow>
						</View>
					)}

					{/* Stats */}
					{isDepartmentsError ? (
						<ErrorState
							compact
							title={t('homes.head.departmentsErrorTitle')}
							description={t('homes.head.departmentsErrorDesc')}
							onRetry={handleRefresh}
						/>
					) : null}
					{isStatsError ? (
						<ErrorState
							compact
							title={t('homes.statsErrorTitle')}
							description={t('homes.statsErrorDescGeneric')}
							onRetry={handleRefresh}
						/>
					) : (
					<View style={styles.statsGrid}>
						<View style={styles.statsRow}>
							<StatCard
								label={t('homes.stat.total')}
								value={stats?.total || 0}
								iconName="bar-chart"
								boxClassName="bg-primary"
								className="shadow-sm"
								isLoading={isStatsLoading}
							/>
							<StatCard
								label={t('homes.stat.inAttention')}
								value={stats?.inProgress || 0}
								iconName="play-circle"
								boxClassName="bg-brutalist-purple"
								className="shadow-sm"
								isLoading={isStatsLoading}
							/>
						</View>
						<View style={styles.statsRow}>
							<StatCard
								label={t('homes.stat.pending')}
								value={stats?.pending || 0}
								iconName="hourglass"
								boxClassName="bg-brutalist-orange"
								className="shadow-sm"
								isLoading={isStatsLoading}
							/>
							<StatCard
								label={t('homes.stat.resolved')}
								value={stats?.resolved || 0}
								iconName="checkmark-done"
								boxClassName="bg-brutalist-green"
								className="shadow-sm"
								isLoading={isStatsLoading}
							/>
						</View>
					</View>
					)}

					{/* Type switcher */}
					<TabSwitcher
						value={selectedReportType}
						onValueChange={(type) =>
							handleReportTypeFilter(type as ReportType)
						}
						style={{ alignSelf: 'center' }}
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

					{/* Search */}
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

					{/* Compact Filter Bar + BottomSheet */}
					<FilterDrawerBar
						activeFilters={activeFilters}
						hasActiveFilters={hasActiveFilters}
						onClearAll={handleClearFilters}
						sheetTitle={t('homes.filterReportsTitle')}
						totalResults={meta?.total}
					>
						<FilterChipGroup label={t('homes.statusFilter')}>
							{(Object.keys(STATUS_CONFIG) as ReportStatus[]).map(
								(s) => (
									<FilterChip
										key={s}
										label={getStatusLabel(s, locale)}
										color={STATUS_CONFIG[s].color}
										textColor={STATUS_CONFIG[s].textColor}
										isSelected={selectedStatus === s}
										onPress={() => handleStatusFilter(s)}
									/>
								),
							)}
						</FilterChipGroup>

						{selectedReportType === ReportType.FAULT ? (
							<>
								<FilterChipGroup
									label={t('homes.categoryFilter')}
								>
									{(
										Object.keys(
											FAULT_CATEGORY_CONFIG,
										) as FaultCategory[]
									).map((f) => (
										<FilterChip
											key={f}
											label={getLocalizedCategoryLabel(
												f,
												locale,
											)}
											icon={FAULT_CATEGORY_CONFIG[f].icon}
											color={
												FAULT_CATEGORY_CONFIG[f].color
											}
											textColor={
												FAULT_CATEGORY_CONFIG[f]
													.textColor
											}
											isSelected={selectedCategory === f}
											onPress={() =>
												handleCategoryFilter(f)
											}
										/>
									))}
								</FilterChipGroup>

								<FilterChipGroup
									label={t('homes.impactFilter')}
								>
									{(
										Object.keys(
											IMPACT_CONFIG,
										) as ImpactLevel[]
									).map((i) => (
										<FilterChip
											key={i}
											label={getImpactLabel(i, locale)}
											color={IMPACT_CONFIG[i].color}
											textColor={
												IMPACT_CONFIG[i].textColor
											}
											isSelected={selectedImpact === i}
											onPress={() =>
												handleImpactFilter(i)
											}
										/>
									))}
								</FilterChipGroup>
							</>
						) : (
							<FilterChipGroup label={t('homes.serviceFilter')}>
								{(
									Object.keys(
										SERVICE_CATEGORY_CONFIG,
									) as ServiceCategory[]
								).map((s) => (
									<FilterChip
										key={s}
										label={getLocalizedCategoryLabel(
											s,
											locale,
										)}
										icon={SERVICE_CATEGORY_CONFIG[s].icon}
										color={SERVICE_CATEGORY_CONFIG[s].color}
										textColor={
											SERVICE_CATEGORY_CONFIG[s].textColor
										}
										isSelected={selectedCategory === s}
										onPress={() => handleCategoryFilter(s)}
									/>
								))}
							</FilterChipGroup>
						)}
					</FilterDrawerBar>

					{/* Reports List */}
					{isReportsLoading ? (
						<ReportCardListSkeleton count={4} />
					) : isReportsError ? (
						<ErrorState
							title={t('homes.reportsLoadErrorTitle')}
							description={t('homes.connectionErrorDesc')}
							onRetry={handleRefresh}
						/>
					) : reports.length === 0 ? (
						<EmptyState
							icon="document-text"
							title={
								hasActiveFilters
									? t('homes.noResults')
									: t('homes.noReports')
							}
							description={
								hasActiveFilters
									? t('homes.tryAdjustFilters')
									: t('homes.emptyHeadReports')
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
									departmentName={
										isMultiDepartment
											? report.department?.name
											: undefined
									}
									subject={report.subject}
									createdAt={report.createdAt}
									sede={report.sede}
									type={report.type}
								/>
							))}
						</View>
					)}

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
		</KeyboardAvoidingView>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		avatarContainer: {
			alignItems: 'center',
			paddingVertical: spacing.sp4,
		},
		greeting: {
			marginBottom: spacing.sp1,
			textAlign: 'center',
		},
		statsGrid: {
			gap: spacing.sp2,
		},
		statsRow: {
			flexDirection: 'row',
			gap: spacing.sp2,
		},
		list: {
			gap: spacing.sp3,
		},
	});
