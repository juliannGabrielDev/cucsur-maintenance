import Avatar from '@/components/common/avatar';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FilterChip, FilterChipGroup } from '@/components/common/filter-chip';
import {
	FilterDrawerBar,
	type ActiveFilterItem,
} from '@/components/common/filter-drawer-bar';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import Skeleton from '@/components/common/skeleton';
import StatCard from '@/components/common/stat-card';
import StyledText from '@/components/common/styled-text';
import { TabSwitcher } from '@/components/common/tab-switcher';
import { Tag } from '@/components/common/tag';
import { brand, rounded, spacing, type ThemeColors } from '@/constants/theme';
import { useHaptics } from '@/hooks/use-haptics';
import { useListReports } from '@/hooks/use-reports';
import { useFaultsStats, useServicesStats } from '@/hooks/use-stats';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { formatReportDate } from '@/lib/utils';
import { useAuthStore } from '@/stores/use-auth-store';
import {
	commonStyles,
	createScreenStyles,
	createSharedStyles,
} from '@/styles/common';
import { Campus, ReportStatus, ReportType } from '@/types/domain.types';
import type { ApiManagerReportsStats } from '@/types/stats.types';
import { CAMPUS_LABELS, getCategoryConfig, STATUS_CONFIG } from '@/utils/labels';
import {
	buildManagerTabRoute,
	combineManagerHomeStats,
	formatResolutionTime,
	IN_ATTENTION_STATUS_PARAM,
	MANAGER_HOME_PERIOD_LABELS,
	MANAGER_HOME_PERIOD_OPTIONS,
	type ManagerHomePeriod,
	type ManagerHomeScope,
	selectAttentionReports,
} from '@/utils/manager-home';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ManagerHome() {
	const user = useAuthStore((state) => state.user);
	const router = useRouter();
	const haptics = useHaptics();
	const { colors } = useThemeColors();

	const insets = useSafeAreaInsets();
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles(createSharedStyles);
	const styles = useStyles(createStyles);

	const [scope, setScope] = useState<ManagerHomeScope>('ALL');
	const [selectedSede, setSelectedSede] = useState<Campus | undefined>(
		undefined,
	);
	const [selectedPeriod, setSelectedPeriod] = useState<ManagerHomePeriod>('');

	const periodParam = selectedPeriod || undefined;
	const includeFaults = scope === 'ALL' || scope === ReportType.FAULT;
	const includeServices =
		scope === 'ALL' || scope === ReportType.SERVICE_REQUEST;

	const faultsStatsQuery = useFaultsStats<ApiManagerReportsStats>({
		sede: selectedSede,
		period: periodParam,
		enabled: includeFaults,
	});
	const servicesStatsQuery = useServicesStats<ApiManagerReportsStats>({
		sede: selectedSede,
		period: periodParam,
		enabled: includeServices,
	});

	const attentionQuery = useListReports({
		page: 1,
		limit: 20,
		type: scope === 'ALL' ? undefined : (scope as ReportType),
		status: `${ReportStatus.APPROVED},${ReportStatus.RESOLVED}`,
		sede: selectedSede,
		period: periodParam,
	});

	const isStatsLoading =
		(includeFaults && faultsStatsQuery.isLoading) ||
		(includeServices && servicesStatsQuery.isLoading);
	const isStatsError =
		(includeFaults && faultsStatsQuery.isError) ||
		(includeServices && servicesStatsQuery.isError);

	const isRefreshing =
		attentionQuery.isRefetching ||
		(includeFaults && faultsStatsQuery.isRefetching) ||
		(includeServices && servicesStatsQuery.isRefetching);

	const summary = useMemo(
		() =>
			combineManagerHomeStats(
				includeFaults ? faultsStatsQuery.data : null,
				includeServices ? servicesStatsQuery.data : null,
			),
		[
			includeFaults,
			includeServices,
			faultsStatsQuery.data,
			servicesStatsQuery.data,
		],
	);

	const nowMs = Date.now();
	const attentionReports = useMemo(
		() => selectAttentionReports(attentionQuery.data?.data ?? [], nowMs, 5),
		[attentionQuery.data?.data, nowMs],
	);

	const activeFilters: ActiveFilterItem[] = (
		[
			selectedSede !== undefined && {
				key: 'sede',
				label: CAMPUS_LABELS[selectedSede],
				onRemove: () => setSelectedSede(undefined),
			},
			selectedPeriod !== '' && {
				key: 'period',
				label: MANAGER_HOME_PERIOD_LABELS[selectedPeriod],
				onRemove: () => setSelectedPeriod(''),
			},
		] as (ActiveFilterItem | false)[]
	).filter((item): item is ActiveFilterItem => Boolean(item));

	const hasActiveFilters = activeFilters.length > 0;

	function handleClearFilters() {
		setSelectedSede(undefined);
		setSelectedPeriod('');
	}

	async function handleRefresh() {
		const tasks: Array<Promise<unknown>> = [attentionQuery.refetch()];
		if (includeFaults) tasks.push(faultsStatsQuery.refetch());
		if (includeServices) tasks.push(servicesStatsQuery.refetch());
		await Promise.allSettled(tasks);
	}

	function navigateToQueue(options: {
		status: string;
		preferServices?: boolean;
	}) {
		const target = buildManagerTabRoute({
			scope,
			status: options.status,
			sede: selectedSede,
			period: selectedPeriod,
			preferServices: options.preferServices,
		});
		router.navigate({
			pathname: target.pathname,
			params: {
				...target.params,
				t: String(Date.now()),
			},
		});
	}

	function handleOpenFullQueue() {
		haptics.light();
		const pathname =
			scope === ReportType.SERVICE_REQUEST
				? ('/(manager)/(tabs)/services' as const)
				: ('/(manager)/(tabs)/faults' as const);
		router.navigate({
			pathname,
			params: {
				...(selectedSede ? { sede: selectedSede } : {}),
				...(selectedPeriod ? { period: selectedPeriod } : {}),
				t: String(Date.now()),
			},
		});
	}

	const firstName = user?.name?.split(' ')[0] || 'Usuario';

	return (
		<PullToRefresh refreshing={isRefreshing} onRefresh={handleRefresh}>
			<ScrollView
				contentContainerStyle={[
					screenStyles.screen,
					styles.scrollContent,
				]}
				showsVerticalScrollIndicator={false}
			>
				{/* Header */}
				<View style={styles.header}>
					<View style={styles.avatarContainer}>
						<Pressable
							onPress={() => router.push('/my-profile')}
							accessibilityRole="button"
							accessibilityLabel="Ir a mi perfil"
							style={({ pressed }) => ({
								opacity: pressed ? 0.8 : 1,
							})}
						>
							<Avatar
								config={user?.avatar}
								size={96}
								shadowOffset={2}
							/>
						</Pressable>
					</View>
					<StyledText variant="h1" style={styles.greeting}>
						Hola, {firstName}
					</StyledText>
					<StyledText
						variant="bodySemiBold"
						muted
						style={sharedStyles.subtitle}
					>
						Resumen operativo del CUCSur.
					</StyledText>
				</View>

				{/* Scope Switcher */}
				<TabSwitcher
					value={scope}
					onValueChange={(next) => setScope(next as ManagerHomeScope)}
					style={styles.tabSwitcher}
				>
					<TabSwitcher.Tab value="ALL" label="Todos" />
					<TabSwitcher.Tab value={ReportType.FAULT} label="Fallas" />
					<TabSwitcher.Tab
						value={ReportType.SERVICE_REQUEST}
						label="Servicios"
					/>
				</TabSwitcher>

				{/* Sede & Periodo filters */}
				<FilterDrawerBar
					activeFilters={activeFilters}
					hasActiveFilters={hasActiveFilters}
					onClearAll={handleClearFilters}
					sheetTitle="Filtrar resumen"
					snapPoints={['72%']}
				>
					<FilterChipGroup label="Periodo:">
						{MANAGER_HOME_PERIOD_OPTIONS.map((option) => (
							<FilterChip
								key={option.value}
								label={option.label}
								isSelected={selectedPeriod === option.value}
								onPress={() =>
									setSelectedPeriod(
										selectedPeriod === option.value
											? ''
											: option.value,
									)
								}
							/>
						))}
					</FilterChipGroup>

					<FilterChipGroup label="Sede:">
						{(Object.keys(CAMPUS_LABELS) as Campus[]).map(
							(campus) => (
								<FilterChip
									key={campus}
									label={CAMPUS_LABELS[campus]}
									isSelected={selectedSede === campus}
									onPress={() =>
										setSelectedSede(
											selectedSede === campus
												? undefined
												: campus,
										)
									}
								/>
							),
						)}
					</FilterChipGroup>
				</FilterDrawerBar>

				{/* Primary & Secondary KPIs */}
				{isStatsError ? (
					<ErrorState
						compact
						title="No se pudieron cargar las estadísticas"
						description="No pudimos obtener los conteos actuales. Intenta nuevamente."
						onRetry={handleRefresh}
					/>
				) : (
					<View style={styles.statsGrid}>
						<View style={styles.statsRow}>
							<StatCard
								label="Por asignar"
								value={summary.porAsignar}
								iconName="person-add"
								boxClassName="bg-primary"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint="Abre los reportes aprobados pendientes de asignar"
								onPress={() =>
									navigateToQueue({
										status: ReportStatus.APPROVED,
										preferServices:
											summary.faultsCountByKpi
												.porAsignar === 0 &&
											summary.servicesCountByKpi
												.porAsignar > 0,
									})
								}
							/>
							<StatCard
								label="En atención"
								value={summary.enAtencion}
								iconName="play-circle"
								boxClassName="bg-brutalist-purple"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint="Abre los reportes asignados y en progreso"
								onPress={() =>
									navigateToQueue({
										status: IN_ATTENTION_STATUS_PARAM,
										preferServices:
											summary.faultsCountByKpi
												.enAtencion === 0 &&
											summary.servicesCountByKpi
												.enAtencion > 0,
									})
								}
							/>
						</View>

						<View style={styles.statsRow}>
							<StatCard
								label="Por verificar"
								value={summary.porVerificar}
								iconName="checkmark-done"
								boxClassName="bg-brutalist-green"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint="Abre los reportes resueltos pendientes de verificación"
								onPress={() =>
									navigateToQueue({
										status: ReportStatus.RESOLVED,
										preferServices:
											summary.faultsCountByKpi
												.porVerificar === 0 &&
											summary.servicesCountByKpi
												.porVerificar > 0,
									})
								}
							/>
							<StatCard
								label="Pend. de jefe"
								value={summary.pendientesDeJefe}
								iconName="hourglass"
								boxClassName="bg-brutalist-orange"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint="Abre las fallas pendientes de aprobación de jefatura"
								onPress={() =>
									navigateToQueue({
										status: ReportStatus.PENDING_APPROVAL,
										preferServices: false,
									})
								}
							/>
						</View>

						<View style={styles.statsRow}>
							<StatCard
								label="Escalados SLA"
								value={summary.escalados}
								iconName="warning"
								boxClassName="bg-danger"
								className="shadow-sm"
								isLoading={isStatsLoading}
								caption="Plazo 24h vencido"
							/>
							<StatCard
								label="Resolución"
								value={formatResolutionTime(
									summary.avgResolutionTime,
								)}
								iconName="timer"
								iconColor="#18181b"
								boxClassName="bg-brutalist-yellow"
								className="shadow-sm"
								isLoading={isStatsLoading}
								caption={
									selectedPeriod
										? 'En el periodo'
										: 'Últimos 30 días'
								}
							/>
						</View>
					</View>
				)}

				{/* Compact Attention Queue (top 5) */}
				<View
					style={[sharedStyles.card, styles.attentionCard]}
					className="shadow-sm"
				>
					<View style={commonStyles.rowBetween}>
						<View style={styles.attentionHeading}>
							<StyledText variant="h3">
								Requiere tu atención
							</StyledText>
							<StyledText variant="caption" muted>
								Por asignar o listos para verificar (máx. 5)
							</StyledText>
						</View>

						<Pressable
							onPress={handleOpenFullQueue}
							accessibilityRole="link"
							hitSlop={8}
						>
							<StyledText
								variant="captionBold"
								style={styles.queueLink}
							>
								Ver cola
							</StyledText>
						</Pressable>
					</View>

					{attentionQuery.isLoading ? (
						<View style={styles.skeletonList}>
							{[0, 1, 2].map((index) => (
								<View
									key={index}
									style={styles.skeletonRow}
								>
									<View style={{ gap: spacing.sp1_5, flex: 1 }}>
										<Skeleton
											width={160}
											height={16}
											borderRadius={6}
										/>
										<Skeleton
											width={210}
											height={12}
											borderRadius={4}
										/>
									</View>
									<Skeleton
										width={68}
										height={20}
										borderRadius={6}
									/>
								</View>
							))}
						</View>
					) : attentionQuery.isError ? (
						<ErrorState
							compact
							title="No se pudo cargar la lista de atención"
							description="No pudimos obtener los reportes pendientes de tu acción. Intenta nuevamente."
							onRetry={handleRefresh}
						/>
					) : attentionReports.length === 0 ? (
						<EmptyState
							icon="checkmark-circle-outline"
							title={
								hasActiveFilters
									? 'Sin pendientes'
									: 'Todo al día'
							}
							description={
								hasActiveFilters
									? 'No hay reportes por asignar ni por verificar con estos filtros.'
									: 'No tienes reportes pendientes de asignar o verificar en este momento.'
							}
						/>
					) : (
						<View style={styles.attentionList}>
							{attentionReports.map((report, index) => {
								const categoryConfig = getCategoryConfig(
									report.category,
								);
								const statusConfig =
									STATUS_CONFIG[report.status];
								const overdue = report.slaDeadline
									? new Date(report.slaDeadline).getTime() <
										nowMs
									: false;
								const actionText =
									report.status === ReportStatus.APPROVED
										? 'Por asignar'
										: 'Por verificar';

								return (
									<View key={report.id}>
										{index > 0 ? (
											<View style={sharedStyles.divider} />
										) : null}
										<Pressable
											onPress={() => {
												haptics.light();
												router.push(
													`/reports/${report.id}`,
												);
											}}
											accessibilityRole="button"
											accessibilityLabel={`${report.subject}, ${actionText}`}
											style={({ pressed }) => [
												styles.attentionRow,
												pressed &&
													styles.attentionRowPressed,
											]}
										>
											<View style={styles.attentionMain}>
												<View
													style={styles.attentionTags}
												>
													{categoryConfig ? (
														<Tag
															label={
																categoryConfig.label
															}
															icon={
																categoryConfig.icon
															}
															backgroundColor={
																categoryConfig.color
															}
															textColor={
																categoryConfig.textColor
															}
														/>
													) : null}
													{overdue ? (
														<Tag
															label="SLA vencido"
															icon="warning-outline"
															backgroundColor={
																brand.danger
															}
															textColor="#ffffff"
														/>
													) : null}
												</View>

												<StyledText
													variant="labelBold"
													truncate
												>
													{report.subject}
												</StyledText>

												<StyledText
													variant="caption"
													muted
													truncate
												>
													{report.type ===
													ReportType.FAULT
														? 'Falla'
														: 'Servicio'}{' '}
													·{' '}
													{CAMPUS_LABELS[
														report.sede
													] ?? report.sede}{' '}
													· {report.location} ·{' '}
													{formatReportDate(
														report.createdAt,
													)}
												</StyledText>
											</View>

											<View style={styles.attentionSide}>
												<View
													style={styles.statusPill}
												>
													<View
														style={[
															styles.statusDot,
															{
																backgroundColor:
																	statusConfig?.color ??
																	brand.primary,
															},
														]}
													/>
													<StyledText variant="captionBold">
														{actionText}
													</StyledText>
												</View>
												<Ionicons
													name="chevron-forward"
													size={18}
													color={
														colors.onSurfaceVariant
													}
												/>
											</View>
										</Pressable>
									</View>
								);
							})}
						</View>
					)}
				</View>
			</ScrollView>
		</PullToRefresh>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		scrollContent: {
			paddingBottom: 100,
		},
		header: {
			alignItems: 'center',
			gap: spacing.sp1,
		},
		avatarContainer: {
			alignItems: 'center',
			marginBottom: spacing.sp1,
		},
		greeting: {
			textAlign: 'center',
		},
		tabSwitcher: {
			alignSelf: 'center',
		},
		statsGrid: {
			gap: spacing.sp2_5,
		},
		statsRow: {
			flexDirection: 'row',
			gap: spacing.sp2_5,
		},
		attentionCard: {
			gap: spacing.sp3,
		},
		attentionHeading: {
			flex: 1,
			paddingRight: spacing.sp2,
		},
		queueLink: {
			color: colors.onSurface,
			textDecorationLine: 'underline',
		},
		skeletonList: {
			gap: spacing.sp3,
			paddingVertical: spacing.sp2,
		},
		skeletonRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: spacing.sp3,
		},
		attentionList: {
			gap: spacing.sp1,
		},
		attentionRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: spacing.sp3,
			paddingVertical: spacing.sp3,
			paddingHorizontal: spacing.sp1,
			borderRadius: rounded.lg,
		},
		attentionRowPressed: {
			backgroundColor: colors.surfaceContainerHigh,
		},
		attentionMain: {
			flex: 1,
			gap: spacing.sp1,
		},
		attentionTags: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: spacing.sp1_5,
		},
		attentionSide: {
			alignItems: 'flex-end',
			gap: spacing.sp1,
			flexShrink: 0,
		},
		statusPill: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1,
		},
		statusDot: {
			width: spacing.sp2,
			height: spacing.sp2,
			borderRadius: 999,
		},
	});
