import Avatar from '@/components/common/avatar';
import { Button } from '@/components/common/button';
import { EmptyState } from '@/components/common/empty-state';
import { FilterChip, FilterChipRow } from '@/components/common/filter-chip';
import { Pagination } from '@/components/common/pagination';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { Input } from '@/components/forms/input';
import BottomSheet from '@/components/ui/bottom-sheets';
import { useDebounce } from '@/hooks/use-debounce';
import { spacing, useStyles, type ThemeColors } from '@/hooks/use-theme';
import { useListUsers } from '@/hooks/use-users';
import { createSharedStyles } from '@/styles/common';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import { TECHNICIAN_SPECIALTY_CONFIG } from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface AssignTechnicianSheetProps {
	isOpen: boolean;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (assignedToId: string, comment?: string) => void;
}

export default function AssignTechnicianSheet({
	isOpen,
	isPending,
	onClose,
	onConfirm,
}: AssignTechnicianSheetProps) {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles((c) => createSharedStyles(c));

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
	// comment
	// ==========================================
	const [comment, setComment] = useState('');
	const [error, setError] = useState<string | undefined>(undefined);
	const [selectedTechnicianId, setSelectedTechnicianId] = useState<
		string | null
	>(null);

	// ==========================================
	// fetch
	// ==========================================
	const { data, isLoading } = useListUsers({
		page,
		role: Role.TECHNICIAN,
		search: debouncedSearch || undefined,
		specialty: selectedSpecialty,
	});

	const technicians = data?.data ?? [];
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

	const handleConfirm = () => {
		if (!selectedTechnicianId) {
			setError('Selecciona un técnico para asignar.');
			return;
		}

		const trimmed = comment.trim();
		if (trimmed && (trimmed.length < 5 || trimmed.length > 500)) {
			setError('El comentario debe tener entre 5 y 500 caracteres.');
			return;
		}

		onConfirm(selectedTechnicianId, trimmed || undefined);
	};

	return (
		<BottomSheet isOpen={isOpen} onClose={onClose} title="Asignar Técnico">
			<View style={styles.container}>
				{/* Search */}
				<Input>
					<Input.Container>
						<Input.Icon name="search-outline" />
						<Input.Field
							placeholder="Buscar por nombre o correo..."
							value={search}
							onChangeText={handleSearch}
							returnKeyType="search"
							editable={!isPending}
						/>
					</Input.Container>
				</Input>

				{/* Specialty filter */}
				<View style={sharedStyles.filterSection}>
					<FilterChipRow label="Especialidad:">
						{(
							Object.keys(
								TECHNICIAN_SPECIALTY_CONFIG,
							) as TechnicianSpecialty[]
						).map((sp) => {
							const config = TECHNICIAN_SPECIALTY_CONFIG[sp];
							return (
								<FilterChip
									key={sp}
									label={config.label}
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
					) : technicians.length === 0 ? (
						<EmptyState
							icon="build"
							title="Sin técnicos"
							description="No se encontraron técnicos con los filtros actuales."
						/>
					) : (
						technicians.map((tech) => {
							const isSelected = selectedTechnicianId === tech.id;
							const specialtyConfigs = (
								tech.specialties ?? []
							).map(
								(specialty) =>
									TECHNICIAN_SPECIALTY_CONFIG[
										specialty as TechnicianSpecialty
									],
							);

							return (
								<Pressable
									key={tech.id}
									onPress={() =>
										setSelectedTechnicianId(
											isSelected ? null : tech.id,
										)
									}
									disabled={isPending}
									style={({ pressed }) => [
										styles.technicianCard,
										isSelected &&
											styles.technicianCardSelected,
										pressed && styles.technicianCardPressed,
									]}
								>
									<Avatar
										config={tech.avatar ?? null}
										size="sm"
										shape="circle"
										borderWidth={0}
										showShadow={false}
									/>
									<View style={styles.technicianInfo}>
										<StyledText
											variant="labelBold"
											truncate
										>
											{tech.name}
										</StyledText>
										<StyledText
											variant="caption"
											muted
											truncate
										>
											{tech.email}
										</StyledText>
									</View>

									{specialtyConfigs.map((specialtyConfig) => (
										<Tag
											key={specialtyConfig.label}
											label={specialtyConfig.label}
											icon={specialtyConfig.icon}
											backgroundColor={
												specialtyConfig.color
											}
											textColor={
												specialtyConfig.textColor
											}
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

				{meta && meta.lastPage > 1 && (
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
					<Input.Label>Comentario (opcional)</Input.Label>
					<Input.Container>
						<Input.Icon name="chatbox-ellipses-outline" />
						<Input.Field
							value={comment}
							onChangeText={setComment}
							multiline
							placeholder="Escribe un comentario (5 a 500 caracteres)..."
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
						<Button.Text className="uppercase">Volver</Button.Text>
					</Button>
					<Button
						onPress={handleConfirm}
						disabled={isPending || !selectedTechnicianId}
					>
						<Button.Text className="uppercase">Asignar</Button.Text>
					</Button>
				</View>
			</View>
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
		technicianCardSelected: {
			borderColor: colors.tint,
			backgroundColor: colors.surfaceFieldFocus,
		},
		technicianCardPressed: {
			opacity: 0.8,
		},
		technicianInfo: {
			flex: 1,
			flexShrink: 1,
			gap: spacing.sp0_5,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			marginTop: spacing.sp1,
		},
	});
