import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { FilterChip, FilterChipRow } from '@/components/common/filter-chip';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StatCard from '@/components/common/stat-card';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import UserCard, { UserCardListSkeleton } from '@/components/users/user-card';
import { rounded } from '@/constants/theme';
import { useMyDepartments } from '@/hooks/use-departments';
import { useDebounce } from '@/hooks/use-debounce';
import { useUsersStats } from '@/hooks/use-stats';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles } from '@/hooks/use-theme';
import { useListUsers } from '@/hooks/use-users';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import { ApiHeadUsersStats } from '@/types/stats.types';
import { USER_STATUS_CONFIG, getUserStatusLabel } from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IsActiveFilter = boolean | undefined;

export default function HeadUsers() {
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

	const [isActive, setIsActive] = useState<IsActiveFilter>(undefined);
	const [selectedDepartmentId, setSelectedDepartmentId] = useState<
		string | undefined
	>(undefined);

	const { data: myDepartments = [] } = useMyDepartments();
	const isMultiDepartment = myDepartments.length > 1;

	// ==========================================
	// handlers
	// ==========================================
	function handleSearch(text: string) {
		setSearch(text);
		setPage(1);
	}

	function handleIsActiveFilter(value: boolean) {
		setIsActive(isActive === value ? undefined : value);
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
		setIsActive(undefined);
		setSelectedDepartmentId(undefined);
		setPage(1);
	}

	const hasActiveFilters = Boolean(
		search || isActive !== undefined || selectedDepartmentId !== undefined,
	);
	// ==========================================
	// fetch
	// ==========================================
	const {
		data,
		isLoading: isUsersLoading,
		refetch: refetchUsers,
		isRefetching: isUsersRefetching,
	} = useListUsers({
		page,
		search: debouncedSearch || undefined,
		departmentId: selectedDepartmentId,
		isActive,
	});

	const users = data?.data ?? [];
	const meta = data?.meta;

	const {
		data: stats,
		isLoading: isStatsLoading,
		refetch: refetchStats,
	} = useUsersStats<ApiHeadUsersStats>(selectedDepartmentId);

	const handleRefresh = async () => {
		await Promise.all([refetchUsers(), refetchStats()]);
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<KeyboardAvoidingView style={{ flex: 1 }}>
			<PullToRefresh
				refreshing={isUsersRefetching}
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
							{t('tabs.users')}
						</StyledText>
						<StyledText
							variant="labelBold"
							style={sharedStyles.subtitle}
							muted
						>
							{isMultiDepartment
								? t('homes.head.usersMultiSubtitle')
								: t('homes.head.usersSingleSubtitle')}
						</StyledText>
					</View>

					{/* Stats */}
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={{
							gap: spacing.sp2,
						}}
						style={{ borderRadius: rounded.rnd3xl }}
					>
						<StatCard
							label={t('homes.stat.totalCount')}
							value={stats?.total ?? 0}
							iconName="people"
							boxClassName="bg-brutalist-blue"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
						<StatCard
							label={t('homes.stat.actives')}
							value={stats?.actives ?? 0}
							iconName="checkmark-circle"
							boxClassName="bg-brutalist-green"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
						<StatCard
							label={t('homes.stat.inactives')}
							value={stats?.inactives ?? 0}
							iconName="close-circle"
							boxClassName="bg-brutalist-red"
							style={{ minWidth: 140 }}
							isLoading={isStatsLoading}
						/>
					</ScrollView>

					<Input>
						<Input.Container>
							<Input.Icon name="search-outline" />
							<Input.Field
								placeholder={t('homes.searchUsersPlaceholder')}
								value={search}
								onChangeText={handleSearch}
								returnKeyType="search"
							/>
						</Input.Container>
					</Input>

					{/* Filter Section */}
					<View style={sharedStyles.filterSection}>
						{isMultiDepartment && (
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
									onPress={() =>
										setSelectedDepartmentId(undefined)
									}
								/>
								{myDepartments.map((dept) => (
									<FilterChip
										key={dept.id}
										label={dept.name}
										isSelected={
											selectedDepartmentId === dept.id
										}
										onPress={() =>
											handleDepartmentFilter(dept.id)
										}
									/>
								))}
							</FilterChipRow>
						)}

						<FilterChipRow label={t('homes.statusFilter')}>
							{(
								Object.keys(USER_STATUS_CONFIG) as (
									| 'true'
									| 'false'
								)[]
							).map((key) => {
								const isActiveValue = key === 'true';
								const config = USER_STATUS_CONFIG[key];
								return (
									<FilterChip
										key={key}
										label={getUserStatusLabel(
											isActiveValue,
											locale,
										)}
										icon={config.icon}
										color={config.color}
										textColor={config.textColor}
										isSelected={isActive === isActiveValue}
										onPress={() =>
											handleIsActiveFilter(isActiveValue)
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

					{/* Users List */}
					{isUsersLoading ? (
						<UserCardListSkeleton count={4} />
					) : users.length === 0 ? (
						<EmptyState
							icon="people"
							title={
								hasActiveFilters
									? t('homes.noResults')
									: t('homes.noUsers')
							}
							description={
								hasActiveFilters
									? t('homes.tryAdjustFiltersOrSearch')
									: t('homes.emptyUsers')
							}
						/>
					) : (
						<View style={{ gap: spacing.sp3 }}>
							{users.map((user) => (
								<UserCard
									key={user.id}
									id={user.id}
									name={user.name}
									email={user.email}
									role={user.role}
									isActive={user.isActive}
									specialties={user.specialties ?? []}
									avatarConfig={user.avatar ?? null}
									avatarPhotoUrl={user.avatarPhotoUrl}
									department={user.department ?? null}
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
							isPending={isUsersLoading}
							onPageChange={setPage}
						/>
					)}
				</ScrollView>
			</PullToRefresh>
		</KeyboardAvoidingView>
	);
}
