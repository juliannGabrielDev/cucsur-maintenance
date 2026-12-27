import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FilterChip, FilterChipRow } from '@/components/common/filter-chip';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StatCard from '@/components/common/stat-card';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import UserCard, { UserCardListSkeleton } from '@/components/users/user-card';
import { rounded } from '@/constants/theme';
import { useDebounce } from '@/hooks/use-debounce';
import { useUsersStats } from '@/hooks/use-stats';
import { spacing, useStyles } from '@/hooks/use-theme';
import { useListUsers } from '@/hooks/use-users';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import { ApiManagerUserStats } from '@/types/stats.types';
import {
	ROLE_CONFIG,
	TECHNICIAN_SPECIALTY_CONFIG,
	USER_STATUS_CONFIG,
} from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IsActiveFilter = boolean | undefined;

export default function ManagerUsers() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	// ==========================================
	// fetch set up
	// ==========================================
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const debouncedSearch = useDebounce(search, 500);

	const [isActive, setIsActive] = useState<IsActiveFilter>(undefined);
	const [selectedRole, setSelectedRole] = useState<Role | undefined>(
		undefined,
	);
	const [selectedSpecialty, setSelectedSpecialty] = useState<
		TechnicianSpecialty | undefined
	>(undefined);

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

	function handleRoleFilter(role: Role) {
		const nextRole = selectedRole === role ? undefined : role;
		setSelectedRole(nextRole);
		if (nextRole !== Role.TECHNICIAN) {
			setSelectedSpecialty(undefined);
		}
		setPage(1);
	}

	function handleSpecialtyFilter(specialty: TechnicianSpecialty) {
		setSelectedSpecialty(
			selectedSpecialty === specialty ? undefined : specialty,
		);
		setPage(1);
	}

	function handleClearFilters() {
		setSearch('');
		setIsActive(undefined);
		setSelectedRole(undefined);
		setSelectedSpecialty(undefined);
		setPage(1);
	}

	const hasActiveFilters = Boolean(
		search ||
		isActive !== undefined ||
		selectedRole !== undefined ||
		selectedSpecialty !== undefined,
	);

	// ==========================================
	// fetch
	// ==========================================
	const {
		data,
		isLoading: isUsersLoading,
		isError: isUsersError,
		refetch: refetchUsers,
		isRefetching: isUsersRefetching,
	} = useListUsers({
		page,
		search: debouncedSearch || undefined,
		isActive,
		role: selectedRole,
		specialty: selectedSpecialty,
	});

	const users = data?.data ?? [];
	const meta = data?.meta;

	const {
		data: stats,
		isLoading: isStatsLoading,
		isError: isStatsError,
		refetch: refetchStats,
	} = useUsersStats<ApiManagerUserStats>();

	const handleRefresh = async () => {
		await Promise.allSettled([refetchUsers(), refetchStats()]);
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
							Usuarios
						</StyledText>
						<StyledText
							variant="labelBold"
							style={sharedStyles.subtitle}
							muted
						>
							Administra los usuarios de la aplicación.
						</StyledText>
					</View>

					{/* Stats */}
					{isStatsError ? (
						<ErrorState
							compact
							title="No se pudieron cargar las estadísticas"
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
								label="En total"
								value={stats?.total ?? 0}
								iconName="people"
								boxClassName="bg-brutalist-blue"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label="Jefes"
								value={stats?.departmentHeads ?? 0}
								iconName="briefcase"
								boxClassName="bg-brutalist-purple"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label="Técnicos"
								value={stats?.technicians ?? 0}
								iconName="build"
								boxClassName="bg-brutalist-orange"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label="Miembros"
								value={stats?.members ?? 0}
								iconName="person"
								boxClassName="bg-brutalist-cyan"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label="Activos"
								value={stats?.actives ?? 0}
								iconName="checkmark-circle"
								boxClassName="bg-brutalist-green"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
							<StatCard
								label="Inactivos"
								value={stats?.inactives ?? 0}
								iconName="close-circle"
								boxClassName="bg-brutalist-red"
								style={{ minWidth: 140 }}
								isLoading={isStatsLoading}
							/>
						</ScrollView>
					)}

					<Input>
						<Input.Container>
							<Input.Icon name="search-outline" />
							<Input.Field
								placeholder="Buscar por nombre o correo..."
								value={search}
								onChangeText={handleSearch}
								returnKeyType="search"
							/>
						</Input.Container>
					</Input>

					{/* Filter Section */}
					<View style={sharedStyles.filterSection}>
						<FilterChipRow label="Estado:">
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
										label={config.label}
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

						<FilterChipRow label="Rol:">
							{(Object.keys(ROLE_CONFIG) as Role[]).map((r) => {
								const config = ROLE_CONFIG[r];
								return (
									<FilterChip
										key={r}
										label={config.label}
										icon={config.icon}
										color={config.color}
										textColor={config.textColor}
										isSelected={selectedRole === r}
										onPress={() => handleRoleFilter(r)}
									/>
								);
							})}
						</FilterChipRow>

						{/* Specialty Filter (shown when role is Technician) */}
						{selectedRole === Role.TECHNICIAN && (
							<FilterChipRow label="Especialidad:">
								{(
									Object.keys(
										TECHNICIAN_SPECIALTY_CONFIG,
									) as TechnicianSpecialty[]
								).map((sp) => {
									const config =
										TECHNICIAN_SPECIALTY_CONFIG[sp];
									return (
										<FilterChip
											key={sp}
											label={config.label}
											icon={config.icon}
											color={config.color}
											textColor={config.textColor}
											isSelected={
												selectedSpecialty === sp
											}
											onPress={() =>
												handleSpecialtyFilter(sp)
											}
										/>
									);
								})}
							</FilterChipRow>
						)}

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
									<Button.Text>Limpiar</Button.Text>
								</Button>
							</View>
						)}
					</View>

					{/* Users List */}
					{isUsersLoading ? (
						<UserCardListSkeleton count={4} />
					) : isUsersError ? (
						<ErrorState
							title="No se pudieron cargar los usuarios"
							onRetry={handleRefresh}
						/>
					) : users.length === 0 ? (
						<EmptyState
							icon="people"
							title={
								hasActiveFilters
									? 'Sin resultados'
									: 'Sin usuarios'
							}
							description={
								hasActiveFilters
									? 'Intenta ajustando los filtros o el término de búsqueda.'
									: 'No hay usuarios registrados en el sistema.'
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
