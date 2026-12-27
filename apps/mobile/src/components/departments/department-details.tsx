import Avatar from '@/components/common/avatar';
import { Box } from '@/components/common/box';
import { Button } from '@/components/common/button';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { Input } from '@/components/forms/input';
import { Select, SelectOption } from '@/components/forms/select';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useUpdateDepartment } from '@/hooks/use-departments';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { formatCreatedDate } from '@/lib/utils';
import {
	DepartmentEditFormValues,
	departmentEditSchema,
} from '@/schemas/departments.zod';
import { createSharedStyles } from '@/styles/common';
import {
	ApiDepartment,
	ApiUpdateDepartmentRequest,
} from '@/types/departments.types';
import { DEPARTMENT_VISIBILITY_CONFIG } from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface DepartmentDetailsProps {
	department: ApiDepartment;
}

const VISIBILITY_OPTIONS: SelectOption[] = [
	{ label: 'Público', value: 'true' },
	{ label: 'Privado', value: 'false' },
];

const APPROVAL_OPTIONS: SelectOption[] = [
	{ label: 'Sí', value: 'true' },
	{ label: 'No', value: 'false' },
];

export function DepartmentDetails({ department }: DepartmentDetailsProps) {
	const { colors } = useThemeColors();
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const [isEditing, setIsEditing] = useState(false);

	const visibilityConfig =
		DEPARTMENT_VISIBILITY_CONFIG[department.isPublic ? 'true' : 'false'];

	const updateDepartmentMutation = useUpdateDepartment(department.id);

	const {
		control,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<DepartmentEditFormValues>({
		resolver: zodResolver(departmentEditSchema),
		defaultValues: {
			name: department.name ?? '',
			isPublic: department.isPublic ?? true,
			enrollmentCode: department.enrollmentCode ?? '',
			requiresApproval: department.requiresApproval ?? false,
		},
	});

	const isPublic = useWatch({ control, name: 'isPublic' });

	const handleStartEditing = () => {
		updateDepartmentMutation.reset();
		reset({
			name: department.name ?? '',
			isPublic: department.isPublic ?? true,
			enrollmentCode: department.enrollmentCode ?? '',
			requiresApproval: department.requiresApproval ?? false,
		});
		setIsEditing(true);
	};

	const onSubmit = (data: DepartmentEditFormValues) => {
		const payload: ApiUpdateDepartmentRequest = {
			name: data.name,
			isPublic: data.isPublic,
			enrollmentCode: data.enrollmentCode?.trim() || undefined,
			requiresApproval: data.requiresApproval,
		};

		updateDepartmentMutation.mutate(payload, {
			onSuccess: () => {
				setIsEditing(false);
			},
		});
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<View style={styles.container}>
			<View style={[sharedStyles.card, styles.header]}>
				<StyledText variant="h1" style={{ textAlign: 'center' }}>
					{department.name}
				</StyledText>

				<Tag
					label={visibilityConfig.label}
					icon={visibilityConfig.icon}
					backgroundColor={visibilityConfig.color}
					textColor={visibilityConfig.textColor}
				/>

				<View style={sharedStyles.divider} />

				{/* DEPARTMENT_HEAD info */}
				{department.head && (
					<>
						<View
							style={[
								styles.additionalInfoItem,
								{ alignSelf: 'flex-start' },
							]}
						>
							<Avatar
								config={department.head.avatar}
								size="sm"
								showShadow={false}
							/>
							<View style={{ gap: spacing.sp0_5 }}>
								<StyledText variant="label">
									{department.head.name}
								</StyledText>
								<StyledText variant="caption">
									{department.head.email}
								</StyledText>
							</View>
						</View>
						<View style={sharedStyles.divider} />
					</>
				)}

				<View style={styles.additionalInfo}>
					{/* members count */}
					<View style={styles.additionalInfoItem}>
						<Ionicons
							name="people-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText variant="label">
							{department._count?.members || 0} miembros
						</StyledText>
					</View>

					{/* reports count */}
					<View style={styles.additionalInfoItem}>
						<Ionicons
							name="clipboard-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText variant="label">
							{department._count?.reports || 0} reportes
						</StyledText>
					</View>

					{/* created at */}
					<View style={styles.additionalInfoItem}>
						<Ionicons
							name="calendar-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText variant="label">
							{formatCreatedDate(department.createdAt)}
						</StyledText>
					</View>
				</View>
			</View>

			<Box contentStyle={styles.infoCardContent}>
				{isEditing ? (
					<>
						<View style={styles.cardHeaderRow}>
							<Ionicons
								name="business-outline"
								size={20}
								color={colors.onSurface}
							/>
							<StyledText variant="h3">
								Información del Área
							</StyledText>
						</View>

						<View style={styles.fieldsGap}>
							{/* name field */}
							<Controller
								control={control}
								name="name"
								render={({ field: { onChange, value } }) => (
									<Input hasError={!!errors.name}>
										<Input.Label>Nombre</Input.Label>
										<Input.Container>
											<Input.Icon name="business-outline" />
											<Input.Field
												value={value}
												onChangeText={onChange}
											/>
										</Input.Container>
										<Input.Error>
											{errors.name?.message}
										</Input.Error>
									</Input>
								)}
							/>

							{/* visibility field */}
							<Controller
								control={control}
								name="isPublic"
								render={({ field: { onChange, value } }) => (
									<Select
										label="Visibilidad"
										placeholder="Seleccionar visibilidad..."
										value={
											VISIBILITY_OPTIONS.find(
												(opt) =>
													opt.value ===
													(value ? 'true' : 'false'),
											) || null
										}
										options={VISIBILITY_OPTIONS}
										onChange={(option) =>
											onChange(option?.value === 'true')
										}
										iconName="earth-outline"
										error={errors.isPublic?.message}
									/>
								)}
							/>

							{/* enrollment code field (solo departamentos privados) */}
							{!isPublic && (
								<Controller
									control={control}
									name="enrollmentCode"
									render={({
										field: { onChange, value },
									}) => (
										<Input
											hasError={!!errors.enrollmentCode}
										>
											<Input.Label>
												Código de inscripción
											</Input.Label>
											<Input.Container>
												<Input.Icon name="key-outline" />
												<Input.Field
													value={value}
													onChangeText={onChange}
													autoCapitalize="characters"
												/>
											</Input.Container>
											<Input.Error>
												{errors.enrollmentCode?.message}
											</Input.Error>
										</Input>
									)}
								/>
							)}

							{/* requires approval field */}
							<Controller
								control={control}
								name="requiresApproval"
								render={({ field: { onChange, value } }) => (
									<Select
										label="¿Requiere aprobación?"
										placeholder="Seleccionar opción..."
										value={
											APPROVAL_OPTIONS.find(
												(opt) =>
													opt.value ===
													(value ? 'true' : 'false'),
											) || null
										}
										options={APPROVAL_OPTIONS}
										onChange={(option) =>
											onChange(option?.value === 'true')
										}
										iconName="shield-checkmark-outline"
										error={errors.requiresApproval?.message}
									/>
								)}
							/>
						</View>

						{updateDepartmentMutation.isError && (
							<StyledText
								variant="captionBold"
								accessibilityRole="alert"
								style={{ color: brand.danger }}
							>
								No se pudo actualizar la información del área.
								Inténtalo de nuevo.
							</StyledText>
						)}

						{/* buttons group */}
						<View style={styles.buttonGroup}>
							<Button
								variant="nothing"
								onPress={() => {
									updateDepartmentMutation.reset();
									setIsEditing(false);
								}}
								disabled={updateDepartmentMutation.isPending}
							>
								<Button.Text className="uppercase">
									Cancelar
								</Button.Text>
							</Button>
							<Button
								onPress={handleSubmit(onSubmit)}
								disabled={updateDepartmentMutation.isPending}
							>
								<Button.Icon>
									{updateDepartmentMutation.isPending ? (
										<ActivityIndicator
											size="small"
											color="white"
										/>
									) : (
										<Ionicons
											name="save"
											size={16}
											color="white"
										/>
									)}
								</Button.Icon>
								<Button.Text className="uppercase">
									Guardar
								</Button.Text>
							</Button>
						</View>
					</>
				) : (
					<>
						<Button
							style={styles.editBtn}
							onPress={handleStartEditing}
						>
							<Button.Icon>
								<Ionicons
									name="pencil"
									size={16}
									color="white"
								/>
							</Button.Icon>
							<Button.Text className="text-sm uppercase">
								Editar
							</Button.Text>
						</Button>

						<View style={styles.cardHeaderRow}>
							<Ionicons
								name="business-outline"
								size={20}
								color={colors.onSurface}
							/>
							<StyledText variant="h3">
								Información del Área
							</StyledText>
						</View>

						<View style={styles.infoFieldsGroup}>
							{/* name */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									Nombre
								</StyledText>
								<StyledText variant="bodyMedium">
									{department.name}
								</StyledText>
							</View>

							{/* visibility */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									Visibilidad
								</StyledText>
								<StyledText variant="bodyMedium">
									{visibilityConfig.label}
								</StyledText>
							</View>

							{/* enrollment code */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									Código de inscripción
								</StyledText>
								<StyledText variant="bodyMedium">
									{department.enrollmentCode || '—'}
								</StyledText>
							</View>

							{/* requires approval */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									¿Requiere aprobación?
								</StyledText>
								<StyledText variant="bodyMedium">
									{department.requiresApproval ? 'Sí' : 'No'}
								</StyledText>
							</View>
						</View>
					</>
				)}

				<View style={styles.bottomDecoration} />
			</Box>
		</View>
	);
}

export function DepartmentDetailsSkeleton() {
	const { colors } = useThemeColors();
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	return (
		<View style={styles.container}>
			<View style={[sharedStyles.card, styles.header]}>
				{/* Title & Tag Placeholders */}
				<Skeleton width={200} height={28} borderRadius={6} />
				<Skeleton width={90} height={26} borderRadius={6} />

				<View style={sharedStyles.divider} />

				{/* Head & Additional Info Placeholders */}
				<View style={styles.additionalInfo}>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={48} height={48} borderRadius={24} />
						<View style={{ gap: spacing.sp0_5 }}>
							<Skeleton
								width={140}
								height={16}
								borderRadius={4}
							/>
							<Skeleton
								width={180}
								height={14}
								borderRadius={4}
							/>
						</View>
					</View>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={120} height={20} borderRadius={4} />
					</View>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={140} height={20} borderRadius={4} />
					</View>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={130} height={20} borderRadius={4} />
					</View>
				</View>
			</View>

			<Box contentStyle={styles.infoCardContent}>
				<View style={styles.cardHeaderRow}>
					<Skeleton width={20} height={20} borderRadius={10} />
					<Skeleton width={180} height={24} borderRadius={6} />
				</View>

				<View style={styles.infoFieldsGroup}>
					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={160} height={20} borderRadius={4} />
					</View>
					<View style={styles.infoField}>
						<Skeleton width={70} height={14} borderRadius={4} />
						<Skeleton width={90} height={20} borderRadius={4} />
					</View>
					<View style={styles.infoField}>
						<Skeleton width={130} height={14} borderRadius={4} />
						<Skeleton width={120} height={20} borderRadius={4} />
					</View>
					<View style={styles.infoField}>
						<Skeleton width={150} height={14} borderRadius={4} />
						<Skeleton width={60} height={20} borderRadius={4} />
					</View>
				</View>

				<View style={styles.bottomDecoration} />
			</Box>
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			gap: spacing.sp4,
		},
		header: {
			gap: spacing.sp3,
			alignItems: 'center',
		},
		additionalInfo: {
			width: '100%',
			gap: spacing.sp1,
		},
		additionalInfoItem: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
		},
		// ==========================================
		// info card styles
		// ==========================================
		infoCardContent: {
			paddingVertical: spacing.sp6,
			paddingHorizontal: spacing.sp4,
			gap: spacing.sp4,
		},
		editBtn: {
			alignSelf: 'flex-end',
		},
		cardHeaderRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1_5,
		},
		infoFieldsGroup: {
			gap: spacing.sp4,
		},
		infoField: {
			gap: spacing.sp0_5,
		},
		fieldsGap: {
			gap: spacing.sp2,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			marginTop: spacing.sp2,
		},
		bottomDecoration: {
			backgroundColor: brand.brutalistCyan,
			position: 'absolute',
			right: 0,
			bottom: 0,
			left: 0,
			height: 4,
		},
	});
