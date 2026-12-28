import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FilterChip, FilterChipGroup } from '@/components/common/filter-chip';
import {
	FilterDrawerBar,
	type ActiveFilterItem,
} from '@/components/common/filter-drawer-bar';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StatCard from '@/components/common/stat-card';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import ReportCard, {
	ReportCardListSkeleton,
} from '@/components/reports/report-card';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { brand, rounded } from '@/constants/theme';
import { useDebounce } from '@/hooks/use-debounce';
import { useListReports } from '@/hooks/use-reports';
import { useFaultsStats } from '@/hooks/use-stats';
import { spacing, useStyles, useThemeColors } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import {
	Campus,
	FaultCategory,
	ImpactLevel,
	Priority,
	ReportStatus,
	ReportType,
} from '@/types/domain.types';
import { ApiManagerReportsStats } from '@/types/stats.types';
import {
	CAMPUS_LABELS,
	FAULT_CATEGORY_CONFIG,
	IMPACT_CONFIG,
	PRIORITY_LABELS,
	STATUS_CONFIG,
} from '@/utils/labels';
import {
	IN_ATTENTION_STATUS_PARAM,
	MANAGER_HOME_PERIOD_LABELS,
	type ManagerHomePeriod,
	parseManagerTabPeriodParam,
	parseManagerTabSedeParam,
	parseManagerTabStatusParam,
} from '@/utils/manager-home';
import {
	ACTIVE_MANAGER_STATUSES,
	resolveManagerQueueStatusParam,
	resolveQueueModeForStatus,
} from '@/utils/manager-queue';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ManagerFaults() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const router = useRouter();
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const { colors } = useThemeColors();

	// ==========================================
	// fetch set up
	// ==========================================
	const params = useLocalSearchParams<{
		status?: string;
		sede?: string;
		period?: string;
		t?: string;
	}>();

	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const debouncedSearch = useDebounce(search, 500);

	const [selectedStatus, setSelectedStatus] = useState<
		ReportStatus | typeof IN_ATTENTION_STATUS_PARAM | undefined
	>(() => {
		const parsed = parseManagerTabStatusParam(params.status) as
			| ReportStatus
			| typeof IN_ATTENTION_STATUS_PARAM
			| undefined;
		return resolveQueueModeForStatus(parsed) === 'history'
			? undefined
			: parsed;
	});
	const [selectedCategory, setSelectedCategory] = useState<
		FaultCategory | undefined
	>(undefined);
	const [selectedSede, setSelectedSede] = useState<Campus | undefined>(
		() => parseManagerTabSedeParam(params.sede) as Campus | undefined,
	);
	const [selectedPriority, setSelectedPriority] = useState<
		Priority | undefined
	>(undefined);
	const [selectedImpact, setSelectedImpact] = useState<
		ImpactLevel | undefined
	>(undefined);
	const [selectedPeriod, setSelectedPeriod] = useState<
		Exclude<ManagerHomePeriod, ''> | undefined
	>(() => parseManagerTabPeriodParam(params.period));

	useEffect(() => {
		if (!params.t && !params.status && !params.sede && !params.period) {
			return;
		}
		const parsedStatus = parseManagerTabStatusParam(params.status) as
			| ReportStatus
			| typeof IN_ATTENTION_STATUS_PARAM
			| undefined;
		if (resolveQueueModeForStatus(parsedStatus) === 'history') {
			router.push('/reports/faults/history');
			return;
		}
		setSelectedStatus(parsedStatus);
		setSelectedSede(
			parseManagerTabSedeParam(params.sede) as Campus | undefined,
		);
		setSelectedPeriod(parseManagerTabPeriodParam(params.period));
		setPage(1);
	}, [params.status, params.sede, params.period, params.t]);

	// ==========================================
	// handlers
	// ==========================================
	function handleSearch(text: string) {
		setSearch(text);
		setPage(1);
	}

	function handleStatusFilter(status: ReportStatus) {
		setSelectedStatus(selectedStatus === status ? undefined : status);
		setPage(1);
	}

	function handleCategoryFilter(category: FaultCategory) {
		setSelectedCategory(
			selectedCategory === category ? undefined : category,
		);
		setPage(1);
	}

	function handleSedeFilter(sede: Campus) {
		setSelectedSede(selectedSede === sede ? undefined : sede);
		setPage(1);
	}

	function handlePriorityFilter(priority: Priority) {
		setSelectedPriority(
			selectedPriority === priority ? undefined : priority,
		);
		setPage(1);
	}

	function handleImpactFilter(impact: ImpactLevel) {
		setSelectedImpact(selectedImpact === impact ? undefined : impact);
		setPage(1);
	}

	function handleClearFilters() {
		setSearch('');
		setSelectedStatus(undefined);
		setSelectedCategory(undefined);
		setSelectedSede(undefined);
		setSelectedPriority(undefined);
		setSelectedImpact(undefined);
		setSelectedPeriod(undefined);
		setPage(1);
	}

	const activeFilters: ActiveFilterItem[] = (
		[
			selectedStatus !== undefined &&
				(selectedStatus === IN_ATTENTION_STATUS_PARAM
					? {
							key: 'status',
							label: 'En atención',
							color: brand.brutalistPurple,
							textColor: '#ffffff',
							onRemove: () => {
								setSelectedStatus(undefined);
								setPage(1);
							},
						}
					: {
							key: 'status',
							label: STATUS_CONFIG[selectedStatus].label,
							color: STATUS_CONFIG[selectedStatus].color,
							textColor: STATUS_CONFIG[selectedStatus].textColor,
							onRemove: () => handleStatusFilter(selectedStatus),
						}),
			selectedPeriod !== undefined && {
				key: 'period',
				label: MANAGER_HOME_PERIOD_LABELS[selectedPeriod],
				onRemove: () => {
					setSelectedPeriod(undefined);
					setPage(1);
				},
			},
			selectedCategory !== undefined && {
				key: 'category',
				label: FAULT_CATEGORY_CONFIG[selectedCategory].label,
				color: FAULT_CATEGORY_CONFIG[selectedCategory].color,
				textColor: FAULT_CATEGORY_CONFIG[selectedCategory].textColor,
				onRemove: () => handleCategoryFilter(selectedCategory),
			},
			selectedSede !== undefined && {
				key: 'sede',
				label: CAMPUS_LABELS[selectedSede],
				onRemove: () => handleSedeFilter(selectedSede),
			},
			selectedPriority !== undefined && {
				key: 'priority',
				label: PRIORITY_LABELS[selectedPriority],
				onRemove: () => handlePriorityFilter(selectedPriority),
			},
			selectedImpact !== undefined && {
				key: 'impact',
				label: IMPACT_CONFIG[selectedImpact].label,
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
		type: ReportType.FAULT,
		status: resolveManagerQueueStatusParam('active', selectedStatus),
		category: selectedCategory,
		sede: selectedSede,
		priority: selectedPriority,
		impact: selectedImpact,
		period: selectedPeriod,
	});

	const reports = data?.data ?? [];
	const meta = data?.meta;

	const {
		data: stats,
		isLoading: isStatsLoading,
		isError: isStatsError,
		refetch: refetchStats,
	} = useFaultsStats<ApiManagerReportsStats>();

	const handleRefresh = async () => {
		await Promise.allSettled([refetchReports(), refetchStats()]);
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
					{/* Header */}
					<View>
						<StyledText
							variant="superBlack"
							style={sharedStyles.title}
						>
							Fallas
						</StyledText>
						<StyledText
							variant="labelBold"
							style={sharedStyles.subtitle}
							muted
						>
							Esto es lo que está pasando en el CUCSur.
						</StyledText>
						<View style={{ alignItems: 'center', marginTop: spacing.sp3 }}>
							<Button
								variant="nothing"
								onPress={() =>
									router.push('/reports/faults/history')
								}
							>
								<Button.Icon>
									<Ionicons
										name="time-outline"
										size={18}
										color={colors.onSurface}
									/>
								</Button.Icon>
								<Button.Text className="uppercase">
									Historial
								</Button.Text>
							</Button>
						</View>
					</View>

					{/* Stats */}
					{isStatsError ? (
						<ErrorState
							compact
							title="No se pudieron cargar las estadísticas"
							description="No pudimos obtener los conteos actuales. Intenta nuevamente."
							onRetry={handleRefresh}
						/>
					) : (
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={{
							gap: spacing.sp2,
						}}
						style={{ borderRadius: rounded.rnd3xl }}
					>
						<StatCard
							label="Totales"
							value={stats?.total ?? 0}
							iconName="document-text"
							boxClassName="bg-primary"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
						<StatCard
							label="Pendientes"
							value={stats?.pendingApproval ?? 0}
							iconName="time"
							boxClassName="bg-brutalist-orange"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
						<StatCard
							label="En Atención"
							value={stats?.inAttention ?? 0}
							iconName="play-circle"
							boxClassName="bg-brutalist-purple"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
						<StatCard
							label="Escalados"
							value={stats?.escalated ?? 0}
							iconName="warning"
							boxClassName="bg-danger"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
						<StatCard
							label="Resueltos"
							value={stats?.resolved ?? 0}
							iconName="checkmark-circle"
							boxClassName="bg-brutalist-green"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
					</ScrollView>
					)}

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

					{/* Compact Filter Bar + BottomSheet */}
					<FilterDrawerBar
						activeFilters={activeFilters}
						hasActiveFilters={hasActiveFilters}
						onClearAll={handleClearFilters}
						sheetTitle="Filtrar fallas"
						totalResults={meta?.total}
					>
						<FilterChipGroup label="Estado:">
							{ACTIVE_MANAGER_STATUSES.map(
								(s) => (
									<FilterChip
										key={s}
										label={STATUS_CONFIG[s].label}
										color={STATUS_CONFIG[s].color}
										textColor={STATUS_CONFIG[s].textColor}
										isSelected={selectedStatus === s}
										onPress={() => handleStatusFilter(s)}
									/>
								),
							)}
						</FilterChipGroup>

						<FilterChipGroup label="Categoría:">
							{(
								Object.keys(
									FAULT_CATEGORY_CONFIG,
								) as FaultCategory[]
							).map((f) => (
								<FilterChip
									key={f}
									label={FAULT_CATEGORY_CONFIG[f].label}
									icon={FAULT_CATEGORY_CONFIG[f].icon}
									color={FAULT_CATEGORY_CONFIG[f].color}
									textColor={
										FAULT_CATEGORY_CONFIG[f].textColor
									}
									isSelected={selectedCategory === f}
									onPress={() => handleCategoryFilter(f)}
								/>
							))}
						</FilterChipGroup>

						<FilterChipGroup label="Sede:">
							{(Object.keys(CAMPUS_LABELS) as Campus[]).map(
								(c) => (
									<FilterChip
										key={c}
										label={CAMPUS_LABELS[c]}
										isSelected={selectedSede === c}
										onPress={() => handleSedeFilter(c)}
									/>
								),
							)}
						</FilterChipGroup>

						<FilterChipGroup label="Prioridad:">
							{(Object.keys(PRIORITY_LABELS) as Priority[]).map(
								(p) => (
									<FilterChip
										key={p}
										label={PRIORITY_LABELS[p]}
										isSelected={selectedPriority === p}
										onPress={() => handlePriorityFilter(p)}
									/>
								),
							)}
						</FilterChipGroup>

						<FilterChipGroup label="Impacto:">
							{(Object.keys(IMPACT_CONFIG) as ImpactLevel[]).map(
								(i) => (
									<FilterChip
										key={i}
										label={IMPACT_CONFIG[i].label}
										color={IMPACT_CONFIG[i].color}
										textColor={IMPACT_CONFIG[i].textColor}
										isSelected={selectedImpact === i}
										onPress={() => handleImpactFilter(i)}
									/>
								),
							)}
						</FilterChipGroup>
					</FilterDrawerBar>

					{/* Reports List */}
					{isReportsLoading ? (
						<ReportCardListSkeleton count={4} />
					) : isReportsError ? (
						<ErrorState
							title="No se pudieron cargar las fallas"
							description="Ocurrió un problema de conexión con el servidor."
							onRetry={handleRefresh}
						/>
					) : reports.length === 0 ? (
						<EmptyState
							icon="document-text"
							title={
								hasActiveFilters
									? 'Sin resultados'
									: 'Sin fallas'
							}
							description={
								hasActiveFilters
									? 'Intenta ajustando los filtros o el término de búsqueda.'
									: 'No hay fallas registradas en el sistema.'
							}
						/>
					) : (
						<View style={{ gap: spacing.sp3 }}>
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
