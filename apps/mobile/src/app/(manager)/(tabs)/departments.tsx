import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FilterChip, FilterChipRow } from '@/components/common/filter-chip';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StatCard from '@/components/common/stat-card';
import StyledText from '@/components/common/styled-text';
import DepartmentCard, {
	DepartmentCardListSkeleton,
} from '@/components/departments/department-card';
import { Input } from '@/components/forms/input';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { rounded } from '@/constants/theme';
import { useDebounce } from '@/hooks/use-debounce';
import { useListDepartments } from '@/hooks/use-departments';
import { useDepartmentsStats } from '@/hooks/use-stats';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles } from '@/hooks/use-theme';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import {
	DEPARTMENT_VISIBILITY_CONFIG,
	getDepartmentVisibilityLabel,
} from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IsPublicFilter = boolean | undefined;

export default function ManagerDepartments() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const { t, locale } = useT();

	// ==========================================
	// fetch set up
	// ==========================================
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const debouncedSearch = useDebounce(search, 500);

	const [isPublic, setIsPublic] = useState<IsPublicFilter>(undefined);

	// ==========================================
	// handlers
	// ==========================================
	function handleSearch(text: string) {
		setSearch(text);
		setPage(1);
	}

	function handleIsPublicFilter(value: boolean) {
		setIsPublic(isPublic === value ? undefined : value);
		setPage(1);
	}

	function handleClearFilters() {
		setSearch('');
		setIsPublic(undefined);
		setPage(1);
	}

	const hasActiveFilters = Boolean(search || isPublic !== undefined);

	// ==========================================
	// fetch
	// ==========================================
	const {
		data,
		isLoading: isDepartsLoading,
		isError: isDepartsError,
		refetch: refetchDeparts,
		isRefetching: isDepartsRefetching,
	} = useListDepartments({
		page,
		search: debouncedSearch || undefined,
		isPublic,
	});

	const departments = data?.data ?? [];
	const meta = data?.meta;

	const {
		data: stats,
		isLoading: isStatsLoading,
		isError: isStatsError,
		refetch: refetchStats,
	} = useDepartmentsStats();

	const handleRefresh = async () => {
		await Promise.allSettled([refetchDeparts(), refetchStats()]);
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<KeyboardAvoidingView style={{ flex: 1 }}>
			<PullToRefresh
				refreshing={isDepartsRefetching}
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
							{t('tabs.departments')}
						</StyledText>
						<StyledText
							variant="labelBold"
							style={sharedStyles.subtitle}
							muted
						>
							{t('homes.manager.departmentsSubtitle')}
						</StyledText>
					</View>

					{isStatsError ? (
						<ErrorState
							compact
							title={t('homes.statsErrorTitle')}
							onRetry={handleRefresh}
						/>
					) : (
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							contentContainerStyle={{
								gap: spacing.sp2,
							}}
							style={{
								borderRadius: rounded.rnd3xl,
							}}
						>
							<StatCard
								label={t('homes.stat.totalCount')}
								value={stats?.total ?? 0}
								iconName="business"
								boxClassName="bg-primary"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label={t('homes.stat.public')}
								value={stats?.public ?? 0}
								iconName="earth"
								boxClassName="bg-brutalist-green"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label={t('homes.stat.private')}
								value={stats?.private ?? 0}
								iconName="lock-closed"
								boxClassName="bg-brutalist-purple"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label={t('homes.stat.withoutHead')}
								value={stats?.withoutHead ?? 0}
								iconName="sad"
								boxClassName="bg-brutalist-orange"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
						</ScrollView>
					)}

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

					{/* Filter Section */}
					<View style={sharedStyles.filterSection}>
						<FilterChipRow label={t('homes.visibilityFilter')}>
							{(
								Object.keys(DEPARTMENT_VISIBILITY_CONFIG) as (
									| 'true'
									| 'false'
								)[]
							).map((key) => {
								const isPublicValue = key === 'true';
								const config =
									DEPARTMENT_VISIBILITY_CONFIG[key];
								return (
									<FilterChip
										key={key}
										label={getDepartmentVisibilityLabel(
											isPublicValue,
											locale,
										)}
										icon={config.icon}
										color={config.color}
										textColor={config.textColor}
										isSelected={isPublic === isPublicValue}
										onPress={() =>
											handleIsPublicFilter(isPublicValue)
										}
									/>
								);
							})}
						</FilterChipRow>

						{hasActiveFilters && (
							<View
								style={{
									paddingInline: spacing.sp4,
									paddingTop: spacing.sp4,
								}}
							>
								<Button
									className="self-start"
									onPress={handleClearFilters}
								>
									<Button.Icon>
										<Ionicons
											name="remove-circle"
											size={14}
											color="white"
										/>
									</Button.Icon>
									<Button.Text>
										{t('ui.clearFilters')}
									</Button.Text>
								</Button>
							</View>
						)}
					</View>

					{/* department list */}
					{isDepartsLoading ? (
						<DepartmentCardListSkeleton count={4} />
					) : isDepartsError ? (
						<ErrorState
							title={t('homes.departmentsLoadErrorTitle')}
							onRetry={handleRefresh}
						/>
					) : departments.length === 0 ? (
						<EmptyState
							icon="business"
							title={
								search
									? t('homes.noResults')
									: t('homes.noDepartments')
							}
							description={
								search
									? t('homes.tryAnotherSearch')
									: t('homes.emptyDepartments')
							}
						/>
					) : (
						<View style={{ gap: spacing.sp3 }}>
							{departments.map((dept) => (
								<DepartmentCard
									key={dept.id}
									id={dept.id}
									name={dept.name}
									isPublic={dept.isPublic}
									head={
										dept.head
											? {
													name: dept.head.name,
													email: dept.head.email,
													avatarConfig:
														dept.head.avatar ??
														null,
													avatarPhotoUrl:
														dept.head
															.avatarPhotoUrl,
												}
											: undefined
									}
									count={dept._count}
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
							isPending={isDepartsLoading}
							onPageChange={setPage}
						/>
					)}
				</ScrollView>
			</PullToRefresh>
		</KeyboardAvoidingView>
	);
}
