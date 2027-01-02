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
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import type { TranslationKey } from '@/i18n';
import { formatReportDate } from '@/lib/utils';
import { useAuthStore } from '@/stores/use-auth-store';
import {
	commonStyles,
	createScreenStyles,
	createSharedStyles,
} from '@/styles/common';
import { Campus, ReportStatus, ReportType } from '@/types/domain.types';
import type { ApiManagerReportsStats } from '@/types/stats.types';
import {
	CAMPUS_LABELS,
	STATUS_CONFIG,
	getCampusLabel,
	getLocalizedCategoryConfig,
} from '@/utils/labels';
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

const PERIOD_LABEL_KEYS: Record<Exclude<ManagerHomePeriod, ''>, TranslationKey> = {
	'7d': 'homes.period.7d',
	'1m': 'homes.period.1m',
	'6m': 'homes.period.6m',
	'1y': 'homes.period.1y',
};

export default function ManagerHome() {
	const user = useAuthStore((state) => state.user);
	const router = useRouter();
	const haptics = useHaptics();
	const { colors } = useThemeColors();
	const { t, locale } = useT();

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
				label: getCampusLabel(selectedSede, locale),
				onRemove: () => setSelectedSede(undefined),
			},
			selectedPeriod !== '' && {
				key: 'period',
				label:
					PERIOD_LABEL_KEYS[selectedPeriod]
						? t(PERIOD_LABEL_KEYS[selectedPeriod])
						: MANAGER_HOME_PERIOD_LABELS[selectedPeriod],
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

	const firstName = user?.name?.split(' ')[0] || t('homes.defaultUser');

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
							accessibilityLabel={t('homes.goToProfileA11y')}
							style={({ pressed }) => ({
								opacity: pressed ? 0.8 : 1,
							})}
						>
							<Avatar
								config={user?.avatar}
								photoUrl={user?.avatarPhotoUrl}
								size={96}
								shadowOffset={2}
							/>
						</Pressable>
					</View>
					<StyledText variant="h1" style={styles.greeting}>
						{t('homes.greeting', { name: firstName })}
					</StyledText>
					<StyledText
						variant="bodySemiBold"
						muted
						style={sharedStyles.subtitle}
					>
						{t('homes.manager.subtitle')}
					</StyledText>
				</View>

				{/* Scope Switcher */}
				<TabSwitcher
					value={scope}
					onValueChange={(next) => setScope(next as ManagerHomeScope)}
					style={styles.tabSwitcher}
				>
					<TabSwitcher.Tab value="ALL" label={t('homes.allTab')} />
					<TabSwitcher.Tab
						value={ReportType.FAULT}
						label={t('tabs.faults')}
					/>
					<TabSwitcher.Tab
						value={ReportType.SERVICE_REQUEST}
						label={t('tabs.services')}
					/>
				</TabSwitcher>

				{/* Sede & Periodo filters */}
				<FilterDrawerBar
					activeFilters={activeFilters}
					hasActiveFilters={hasActiveFilters}
					onClearAll={handleClearFilters}
					sheetTitle={t('homes.filterSummaryTitle')}
					snapPoints={['72%']}
				>
					<FilterChipGroup label={t('homes.periodFilter')}>
						{MANAGER_HOME_PERIOD_OPTIONS.map((option) => (
							<FilterChip
								key={option.value}
								label={
									option.value &&
									PERIOD_LABEL_KEYS[option.value]
										? t(PERIOD_LABEL_KEYS[option.value])
										: option.label
								}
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

					<FilterChipGroup label={t('homes.campusFilter')}>
						{(Object.keys(CAMPUS_LABELS) as Campus[]).map(
							(campus) => (
								<FilterChip
									key={campus}
									label={getCampusLabel(campus, locale)}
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
						title={t('homes.statsErrorTitle')}
						description={t('homes.statsErrorDescGeneric')}
						onRetry={handleRefresh}
					/>
				) : (
					<View style={styles.statsGrid}>
						<View style={styles.statsRow}>
							<StatCard
								label={t('homes.stat.toAssign')}
								value={summary.porAsignar}
								iconName="person-add"
								boxClassName="bg-primary"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint={t(
									'homes.manager.hintToAssign',
								)}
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
								label={t('homes.stat.inAttention')}
								value={summary.enAtencion}
								iconName="play-circle"
								boxClassName="bg-brutalist-purple"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint={t(
									'homes.manager.hintInAttention',
								)}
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
								label={t('homes.stat.toVerify')}
								value={summary.porVerificar}
								iconName="checkmark-done"
								boxClassName="bg-brutalist-green"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint={t(
									'homes.manager.hintToVerify',
								)}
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
								label={t('homes.stat.pendingHead')}
								value={summary.pendientesDeJefe}
								iconName="hourglass"
								boxClassName="bg-brutalist-orange"
								className="shadow-sm"
								isLoading={isStatsLoading}
								accessibilityHint={t(
									'homes.manager.hintPendingHead',
								)}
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
								label={t('homes.stat.escalatedSla')}
								value={summary.escalados}
								iconName="warning"
								boxClassName="bg-danger"
								className="shadow-sm"
								isLoading={isStatsLoading}
								caption={t('homes.manager.slaExpiredCaption')}
							/>
							<StatCard
								label={t('homes.stat.resolution')}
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
										? t('homes.manager.inPeriodCaption')
										: t('homes.manager.last30DaysCaption')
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
								{t('homes.manager.attentionTitle')}
							</StyledText>
							<StyledText variant="caption" muted>
								{t('homes.manager.attentionSubtitle')}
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
								{t('homes.manager.viewQueue')}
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
							title={t('homes.manager.attentionErrorTitle')}
							description={t('homes.manager.attentionErrorDesc')}
							onRetry={handleRefresh}
						/>
					) : attentionReports.length === 0 ? (
						<EmptyState
							icon="checkmark-circle-outline"
							title={
								hasActiveFilters
									? t('homes.manager.noPendingTitle')
									: t('homes.manager.allCaughtUpTitle')
							}
							description={
								hasActiveFilters
									? t('homes.manager.noPendingFilteredDesc')
									: t('homes.manager.allCaughtUpDesc')
							}
						/>
					) : (
						<View style={styles.attentionList}>
							{attentionReports.map((report, index) => {
								const categoryConfig =
									getLocalizedCategoryConfig(
										report.category,
										locale,
									);
								const statusConfig =
									STATUS_CONFIG[report.status];
								const overdue = report.slaDeadline
									? new Date(report.slaDeadline).getTime() <
										nowMs
									: false;
								const actionText =
									report.status === ReportStatus.APPROVED
										? t('homes.stat.toAssign')
										: t('homes.stat.toVerify');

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
															label={t(
																'homes.manager.slaOverdueTag',
															)}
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
														? t(
																'reports.detail.typeFault',
															)
														: t(
																'reports.detail.typeService',
															)}{' '}
													·{' '}
													{getCampusLabel(
														report.sede,
														locale,
													)}{' '}
													· {report.location} ·{' '}
													{formatReportDate(
														report.createdAt,
														locale,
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
