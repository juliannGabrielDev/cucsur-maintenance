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
import { Input } from '@/components/forms/input';
import ReportCard, {
	ReportCardListSkeleton,
} from '@/components/reports/report-card';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { useDebounce } from '@/hooks/use-debounce';
import { useListReports } from '@/hooks/use-reports';
import { spacing, useStyles } from '@/hooks/use-theme';
import { createSharedStyles } from '@/styles/common';
import {
	Campus,
	FaultCategory,
	ImpactLevel,
	Priority,
	ReportCategory,
	ReportStatus,
	ReportType,
	ServiceCategory,
} from '@/types/domain.types';
import {
	CAMPUS_LABELS,
	FAULT_CATEGORY_CONFIG,
	getCategoryConfig,
	IMPACT_CONFIG,
	PRIORITY_LABELS,
	SERVICE_CATEGORY_CONFIG,
	STATUS_CONFIG,
} from '@/utils/labels';
import {
	HISTORY_MANAGER_STATUSES,
	resolveManagerQueueStatusParam,
} from '@/utils/manager-queue';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

interface ManagerReportHistoryScreenProps {
	reportType: ReportType.FAULT | ReportType.SERVICE_REQUEST;
}

export default function ManagerReportHistoryScreen({
	reportType,
}: ManagerReportHistoryScreenProps) {
	const isFault = reportType === ReportType.FAULT;

	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles(() => createStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	// ==========================================
	// filter state
	// ==========================================
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const debouncedSearch = useDebounce(search, 500);
	const [selectedStatus, setSelectedStatus] = useState<
		ReportStatus | undefined
	>(undefined);
	const [selectedCategory, setSelectedCategory] = useState<
		ReportCategory | undefined
	>(undefined);
	const [selectedSede, setSelectedSede] = useState<Campus | undefined>(
		undefined,
	);
	const [selectedPriority, setSelectedPriority] = useState<
		Priority | undefined
	>(undefined);
	const [selectedImpact, setSelectedImpact] = useState<
		ImpactLevel | undefined
	>(undefined);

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

	function handleCategoryFilter(category: ReportCategory) {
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
		setPage(1);
	}

	const selectedCategoryConfig = getCategoryConfig(selectedCategory);

	const activeFilters: ActiveFilterItem[] = (
		[
			selectedStatus !== undefined && {
				key: 'status',
				label: STATUS_CONFIG[selectedStatus].label,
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
			isFault &&
				selectedImpact !== undefined && {
					key: 'impact',
					label: IMPACT_CONFIG[selectedImpact].label,
					color: IMPACT_CONFIG[selectedImpact].color,
					textColor: IMPACT_CONFIG[selectedImpact].textColor,
					onRemove: () => handleImpactFilter(selectedImpact),
				},
		] as (ActiveFilterItem | false)[]
	).filter((item): item is ActiveFilterItem => Boolean(item));

	const hasActiveFilters = Boolean(search.trim() || activeFilters.length > 0);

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
		type: reportType,
		status: resolveManagerQueueStatusParam('history', selectedStatus),
		category: selectedCategory,
		sede: selectedSede,
		priority: selectedPriority,
		impact: isFault ? selectedImpact : undefined,
	});

	const reports = data?.data ?? [];
	const meta = data?.meta;

	const handleRefresh = async () => {
		await refetchReports();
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
					contentContainerStyle={styles.screen}
					showsVerticalScrollIndicator={false}
				>
					{/* Header */}
					<View>
						<StyledText
							variant="superBlack"
							style={sharedStyles.title}
						>
							{isFault
								? 'Historial de Fallas'
								: 'Historial de Servicios'}
						</StyledText>
						<StyledText
							variant="labelBold"
							style={sharedStyles.subtitle}
							muted
						>
							{isFault
								? 'Historial completo de fallas cerradas, canceladas o rechazadas.'
								: 'Historial completo de solicitudes de servicio cerradas, canceladas o rechazadas.'}
						</StyledText>
					</View>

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

					{/* Compact Filter Bar + BottomSheet (archived statuses only) */}
					<FilterDrawerBar
						activeFilters={activeFilters}
						hasActiveFilters={hasActiveFilters}
						onClearAll={handleClearFilters}
						sheetTitle={
							isFault
								? 'Filtrar historial de fallas'
								: 'Filtrar historial de servicios'
						}
						totalResults={meta?.total}
					>
						<FilterChipGroup label="Estado:">
							{HISTORY_MANAGER_STATUSES.map((s) => (
								<FilterChip
									key={s}
									label={STATUS_CONFIG[s].label}
									color={STATUS_CONFIG[s].color}
									textColor={STATUS_CONFIG[s].textColor}
									isSelected={selectedStatus === s}
									onPress={() => handleStatusFilter(s)}
								/>
							))}
						</FilterChipGroup>

						<FilterChipGroup label="Categoría:">
							{isFault
								? (
										Object.keys(
											FAULT_CATEGORY_CONFIG,
										) as FaultCategory[]
									).map((f) => (
										<FilterChip
											key={f}
											label={
												FAULT_CATEGORY_CONFIG[f].label
											}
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
									))
								: (
										Object.keys(
											SERVICE_CATEGORY_CONFIG,
										) as ServiceCategory[]
									).map((s) => (
										<FilterChip
											key={s}
											label={
												SERVICE_CATEGORY_CONFIG[s].label
											}
											icon={
												SERVICE_CATEGORY_CONFIG[s].icon
											}
											color={
												SERVICE_CATEGORY_CONFIG[s].color
											}
											textColor={
												SERVICE_CATEGORY_CONFIG[s]
													.textColor
											}
											isSelected={selectedCategory === s}
											onPress={() =>
												handleCategoryFilter(s)
											}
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

						{isFault && (
							<FilterChipGroup label="Impacto:">
								{(
									Object.keys(IMPACT_CONFIG) as ImpactLevel[]
								).map((i) => (
									<FilterChip
										key={i}
										label={IMPACT_CONFIG[i].label}
										color={IMPACT_CONFIG[i].color}
										textColor={IMPACT_CONFIG[i].textColor}
										isSelected={selectedImpact === i}
										onPress={() => handleImpactFilter(i)}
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
							title="No se pudo cargar el historial"
							description="Ocurrió un problema de conexión con el servidor."
							onRetry={handleRefresh}
						/>
					) : reports.length === 0 ? (
						<EmptyState
							icon="archive"
							title={
								hasActiveFilters
									? 'Sin resultados'
									: 'Sin registros archivados'
							}
							description={
								hasActiveFilters
									? 'Intenta ajustando los filtros o el término de búsqueda.'
									: isFault
										? 'Las fallas cerradas, canceladas o rechazadas aparecerán en esta sección.'
										: 'Las solicitudes cerradas, canceladas o rechazadas aparecerán en esta sección.'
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

const createStyles = (insets: EdgeInsets) =>
	StyleSheet.create({
		screen: {
			paddingTop: insets.top + 72,
			paddingBottom: insets.bottom + 24,
			paddingHorizontal: 20,
			gap: 20,
		},
		list: {
			gap: spacing.sp3,
		},
	});
