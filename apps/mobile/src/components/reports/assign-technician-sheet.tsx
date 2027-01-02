import Avatar from '@/components/common/avatar';
import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { FilterChip, FilterChipRow } from '@/components/common/filter-chip';
import { Pagination } from '@/components/common/pagination';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { Input } from '@/components/forms/input';
import BottomSheet from '@/components/ui/bottom-sheets';
import { useDebounce } from '@/hooks/use-debounce';
import { useHaptics } from '@/hooks/use-haptics';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles, type ThemeColors } from '@/hooks/use-theme';
import { useListUsers } from '@/hooks/use-users';
import { createSharedStyles } from '@/styles/common';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import {
	TECHNICIAN_SPECIALTY_CONFIG,
	getSpecialtyLabel,
} from '@/utils/labels';
import {
	filterActiveTechnicians,
	isCurrentAssignee,
	validateAssignmentSelection,
} from '@/utils/reassignment';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface AssignTechnicianSheetProps {
	isOpen: boolean;
	isPending: boolean;
	reportId?: string;
	currentAssigneeId?: string | null;
	isReassign?: boolean;
	onClose: () => void;
	onConfirm: (assignedToId: string, comment?: string) => void;
}

function AssignTechnicianForm({
	isPending,
	currentAssigneeId,
	isReassign,
	onClose,
	onConfirm,
}: Omit<AssignTechnicianSheetProps, 'isOpen'>) {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const haptics = useHaptics();
	const { t, locale } = useT();

	// ==========================================
	// filters
	// ==========================================
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const [selectedSpecialty, setSelectedSpecialty] = useState<
		TechnicianSpecialty | undefined
	>(undefined);
	const debouncedSearch = useDebounce(search, 500);

	// ==========================================
	// comment & selection
	// ==========================================
	const [comment, setComment] = useState('');
	const [error, setError] = useState<string | undefined>(undefined);
	const [selectedTechnicianId, setSelectedTechnicianId] = useState<
		string | null
	>(null);

	// ==========================================
	// fetch
	// ==========================================
	const { data, isLoading, isError, refetch } = useListUsers({
		page,
		role: Role.TECHNICIAN,
		isActive: true,
		search: debouncedSearch || undefined,
		specialty: selectedSpecialty,
	});

	const technicians = filterActiveTechnicians(data?.data ?? []);
	const meta = data?.meta;

	const handleSpecialtyFilter = (specialty: TechnicianSpecialty) => {
		setSelectedSpecialty(
			selectedSpecialty === specialty ? undefined : specialty,
		);
		setPage(1);
	};

	const handleSearch = (text: string) => {
		setSearch(text);
		setPage(1);
	};

	const handleSelectTechnician = (techId: string, isCurrent: boolean) => {
		if (isCurrent) return;
		haptics.selection();
		setError(undefined);
		setSelectedTechnicianId(selectedTechnicianId === techId ? null : techId);
	};

	const handleCommentChange = (text: string) => {
		setError(undefined);
		setComment(text);
	};

	const handleConfirm = () => {
		const validation = validateAssignmentSelection({
			selectedTechnicianId,
			currentAssigneeId,
			comment,
			technicians,
		});

		if (!validation.ok) {
			setError(validation.error);
			return;
		}

		onConfirm(selectedTechnicianId!, validation.comment);
	};

	return (
		<View style={styles.container}>
			{/* Search */}
			<Input>
				<Input.Container>
					<Input.Icon name="search-outline" />
					<Input.Field
						placeholder={t('reports.assign.searchPlaceholder')}
						value={search}
						onChangeText={handleSearch}
						returnKeyType="search"
						editable={!isPending}
					/>
				</Input.Container>
			</Input>

			{/* Specialty filter */}
			<View style={sharedStyles.filterSection}>
				<FilterChipRow label={t('reports.assign.specialtyFilter')}>
					{(
						Object.keys(
							TECHNICIAN_SPECIALTY_CONFIG,
						) as TechnicianSpecialty[]
					).map((sp) => {
						const config = TECHNICIAN_SPECIALTY_CONFIG[sp];
						return (
							<FilterChip
								key={sp}
								label={getSpecialtyLabel(sp, locale)}
								icon={config.icon}
								color={config.color}
								textColor={config.textColor}
								isSelected={selectedSpecialty === sp}
								onPress={() => handleSpecialtyFilter(sp)}
							/>
						);
					})}
				</FilterChipRow>
			</View>

			{/* Technicians list */}
			<ScrollView
				showsVerticalScrollIndicator={false}
				style={styles.list}
				contentContainerStyle={styles.listContent}
			>
				{isLoading ? (
					<>
						<Skeleton
							width="100%"
							height={64}
							borderRadius={12}
						/>
						<Skeleton
							width="100%"
							height={64}
							borderRadius={12}
						/>
						<Skeleton
							width="100%"
							height={64}
							borderRadius={12}
						/>
					</>
				) : isError ? (
					<ErrorState
						compact
						title={t('reports.assign.loadErrorTitle')}
						description={t('reports.assign.loadErrorDesc')}
						onRetry={() => refetch()}
					/>
				) : technicians.length === 0 ? (
					<EmptyState
						icon="build"
						title={t('reports.assign.emptyTitle')}
						description={t('reports.assign.emptyDesc')}
					/>
				) : (
					technicians.map((tech) => {
						const isCurrent = isCurrentAssignee(
							tech.id,
							currentAssigneeId,
						);
						const isSelected = selectedTechnicianId === tech.id;
						const specialtyConfigs = (tech.specialties ?? []).map(
							(specialty) => {
								const typed = specialty as TechnicianSpecialty;
								return {
									...TECHNICIAN_SPECIALTY_CONFIG[typed],
									label: getSpecialtyLabel(typed, locale),
								};
							},
						);

						return (
							<Pressable
								key={tech.id}
								onPress={() =>
									handleSelectTechnician(tech.id, isCurrent)
								}
								disabled={isPending || isCurrent}
								accessibilityRole="button"
								accessibilityState={{
									disabled: isPending || isCurrent,
									selected: isSelected,
								}}
								style={({ pressed }) => [
									styles.technicianCard,
									isCurrent && styles.technicianCardDisabled,
									isSelected && styles.technicianCardSelected,
									pressed &&
										!isCurrent &&
										styles.technicianCardPressed,
								]}
							>
								<Avatar
									config={tech.avatar ?? null}
									photoUrl={tech.avatarPhotoUrl}
									size="sm"
									shape="circle"
									borderWidth={0}
									showShadow={false}
								/>
								<View style={styles.technicianInfo}>
									<StyledText variant="labelBold" truncate>
										{tech.name}
									</StyledText>
									<StyledText variant="caption" muted truncate>
										{tech.email}
									</StyledText>
								</View>

								{isCurrent && (
									<Tag
										label={t(
											'reports.assign.currentAssignee',
										)}
										backgroundColor={
											styles.currentTag.backgroundColor
										}
										textColor={styles.currentTag.color}
									/>
								)}

								{specialtyConfigs.map((specialtyConfig) => (
									<Tag
										key={specialtyConfig.label}
										label={specialtyConfig.label}
										icon={specialtyConfig.icon}
										backgroundColor={specialtyConfig.color}
										textColor={specialtyConfig.textColor}
									/>
								))}

								{isSelected && (
									<Ionicons
										name="checkmark-circle"
										size={20}
										color={
											styles.technicianCardSelected
												.borderColor
										}
									/>
								)}
							</Pressable>
						);
					})
				)}
			</ScrollView>

			{!isError && meta && meta.lastPage > 1 && (
				<Pagination
					page={page}
					lastPage={meta.lastPage}
					hasNextPage={meta.hasNextPage}
					hasPreviousPage={meta.hasPreviousPage}
					isPending={isLoading}
					onPageChange={setPage}
				/>
			)}

			{/* Comment */}
			<Input hasError={!!error}>
				<View style={styles.labelRow}>
					<Input.Label className="mb-0">
						{t('reports.assign.commentOptional')}
					</Input.Label>
					<StyledText variant="caption" muted>
						{comment.length}/500
					</StyledText>
				</View>
				<Input.Container>
					<Input.Icon name="chatbox-ellipses-outline" />
					<Input.Field
						value={comment}
						onChangeText={handleCommentChange}
						maxLength={500}
						multiline
						placeholder={t('reports.assign.commentPlaceholder')}
						editable={!isPending}
					/>
				</Input.Container>
				<Input.Error>{error}</Input.Error>
			</Input>

			{/* Buttons */}
			<View style={styles.buttonGroup}>
				<Button
					variant="nothing"
					onPress={onClose}
					disabled={isPending}
				>
					<Button.Text className="uppercase">
						{t('reports.assign.back')}
					</Button.Text>
				</Button>
				<Button
					onPress={handleConfirm}
					disabled={isPending || !selectedTechnicianId}
				>
					<Button.Text className="uppercase">
						{isReassign
							? t('reports.assign.reassign')
							: t('reports.assign.assign')}
					</Button.Text>
				</Button>
			</View>
		</View>
	);
}

export default function AssignTechnicianSheet({
	isOpen,
	isPending,
	reportId,
	currentAssigneeId,
	isReassign = false,
	onClose,
	onConfirm,
}: AssignTechnicianSheetProps) {
	const { t } = useT();
	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title={
				isReassign
					? t('reports.assign.reassignTitle')
					: t('reports.assign.title')
			}
		>
			{isOpen && (
				<AssignTechnicianForm
					key={`${reportId ?? 'no-report'}-${currentAssigneeId ?? 'none'}-${isReassign ? 'reassign' : 'assign'}`}
					isPending={isPending}
					currentAssigneeId={currentAssigneeId}
					isReassign={isReassign}
					onClose={onClose}
					onConfirm={onConfirm}
				/>
			)}
		</BottomSheet>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			gap: spacing.sp3,
		},
		list: {
			flexGrow: 0,
		},
		listContent: {
			gap: spacing.sp2,
		},
		technicianCard: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
			borderWidth: 2,
			borderColor: colors.outlineVariant,
			borderRadius: 12,
			backgroundColor: colors.surfaceContainerHigh,
			padding: spacing.sp2_5,
		},
		technicianCardDisabled: {
			opacity: 0.6,
		},
		technicianCardSelected: {
			borderColor: colors.tint,
			backgroundColor: colors.surfaceFieldFocus,
		},
		technicianCardPressed: {
			opacity: 0.85,
		},
		technicianInfo: {
			flex: 1,
			gap: spacing.sp0_5,
		},
		currentTag: {
			backgroundColor: colors.surfaceContainerHighest,
			color: colors.onSurface,
		},
		labelRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: spacing.sp2,
			marginBottom: spacing.sp2,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			paddingTop: spacing.sp2,
		},
	});
