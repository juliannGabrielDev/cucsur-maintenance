import Avatar from '@/components/common/avatar';
import { Box } from '@/components/common/box';
import { Button } from '@/components/common/button';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { Input } from '@/components/forms/input';
import { PasswordInput } from '@/components/forms/password-input';
import { Select, SelectOption } from '@/components/forms/select';
import { DEFAULT_AVATAR } from '@/constants/avatar-config';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useCustomAlert } from '@/context/alert-context';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { useUpdateUserAccount } from '@/hooks/use-users';
import { formatJoinDate } from '@/lib/utils';
import { UserAccountFormValues, userAccountSchema } from '@/schemas/users.zod';
import { createSharedStyles } from '@/styles/common';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import { ApiUpdateAccountRequest, ApiUser } from '@/types/users.types';
import {
	ROLE_CONFIG,
	TECHNICIAN_SPECIALTY_CONFIG,
	getRoleShortLabel,
	getSpecialtyLabel,
	getUserStatusLabel,
} from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface UserDetailsProps {
	user: ApiUser;
}

export function UserDetails({ user }: UserDetailsProps) {
	// ==========================================
	// styles
	// ==========================================
	const { colors } = useThemeColors();
	const { showAlert } = useCustomAlert();
	const { t, locale } = useT();
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	// ==========================================
	// config
	// ==========================================
	const [isEditing, setIsEditing] = useState(false);

	const roleConfig = ROLE_CONFIG[user.role as Role];
	const specialtyConfigs = (user.specialties ?? []).map((specialty) => {
		const typed = specialty as TechnicianSpecialty;
		return {
			...TECHNICIAN_SPECIALTY_CONFIG[typed],
			label: getSpecialtyLabel(typed, locale),
		};
	});
	const statusOptions: SelectOption[] = [
		{ label: getUserStatusLabel(true, locale), value: 'true' },
		{ label: getUserStatusLabel(false, locale), value: 'false' },
	];

	// ==========================================
	// form
	// ==========================================
	const updateAccountMutation = useUpdateUserAccount(user.id);

	const {
		control,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<UserAccountFormValues>({
		resolver: zodResolver(userAccountSchema),
		defaultValues: {
			name: user.name ?? '',
			email: user.email ?? '',
			isActive: user.isActive ?? true,
			password: '',
			confirmPassword: '',
		},
	});

	const handleStartEditing = () => {
		updateAccountMutation.reset();
		reset({
			name: user.name ?? '',
			email: user.email ?? '',
			isActive: user.isActive ?? true,
			password: '',
			confirmPassword: '',
		});
		setIsEditing(true);
	};

	const onSubmit = (data: UserAccountFormValues) => {
		const payload: ApiUpdateAccountRequest = {
			name: data.name,
			email: data.email,
			isActive: data.isActive,
		};

		if (data.password) {
			payload.password = data.password;
		}

		const submitMutation = () => {
			updateAccountMutation.mutate(payload, {
				onSuccess: () => {
					setIsEditing(false);
				},
			});
		};

		if (user.isActive && !data.isActive) {
			showAlert(t('users.detail.deactivateTitle'), {
				message: t('users.detail.deactivateMessage'),
				confirmText: t('users.detail.deactivateConfirm'),
				cancelText: t('common.cancel'),
				destructive: true,
				onConfirm: submitMutation,
			});
			return;
		}

		submitMutation();
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<View style={styles.container}>
			<View style={[sharedStyles.card, styles.header]}>
				<Avatar config={user.avatar || DEFAULT_AVATAR} photoUrl={user.avatarPhotoUrl} size={80} />
				<View style={styles.nameContainer}>
					<StyledText variant="h3">{user.name}</StyledText>
					<StyledText variant="caption" muted>
						{user.email}
					</StyledText>
				</View>

				<View style={styles.tagsContainer}>
					{/* ROLE TAG */}
					{roleConfig && (
						<Tag
							label={getRoleShortLabel(user.role as Role, locale)}
							icon={roleConfig.icon}
							backgroundColor={roleConfig.color}
							textColor={roleConfig.textColor}
						/>
					)}

					{/* STATUS TAG */}
					<Tag
						label={getUserStatusLabel(user.isActive, locale)}
						backgroundColor={
							user.isActive
								? brand.brutalistGreen
								: brand.brutalistRed
						}
						textColor={user.isActive ? '#14532d' : '#7f1d1d'}
					/>
				</View>

				{user?.role === Role.TECHNICIAN && (
					<>
						<View style={sharedStyles.divider} />
						<StyledText
							variant="labelBold"
							style={{ alignSelf: 'flex-start' }}
						>
							{t('profile.specialtiesLabel')}
						</StyledText>
						<View
							style={{
								flexDirection: 'row',
								gap: spacing.sp1,
								flexWrap: 'wrap',
								alignSelf: 'flex-start',
							}}
						>
							{specialtyConfigs.map((specialtyConfig) => (
								<Tag
									key={specialtyConfig.label}
									label={specialtyConfig.label}
									icon={specialtyConfig.icon}
									backgroundColor={specialtyConfig.color}
									textColor={specialtyConfig.textColor}
								/>
							))}
						</View>
					</>
				)}

				<View style={sharedStyles.divider} />

				<View style={styles.additionalInfo}>
					{/* department */}
					<View style={styles.additionalInfoItem}>
						<Ionicons
							name="business-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText variant="label">
							{user.department?.name ||
								t('users.detail.noDepartment')}
						</StyledText>
					</View>
					{/* headed departments */}
					{user.headedDepartments &&
						user.headedDepartments.length > 0 && (
							<View style={styles.additionalInfoItem}>
								<Ionicons
									name="shield-checkmark-outline"
									size={24}
									color={colors.onSurfaceVariant}
								/>
								<StyledText
									variant="label"
									style={{ flex: 1 }}
								>
									{t('users.detail.coordinates', {
										names: user.headedDepartments
											.map((d) => d.name)
											.join(', '),
									})}
								</StyledText>
							</View>
						)}
					{/* join date */}
					<View style={styles.additionalInfoItem}>
						<Ionicons
							name="calendar-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText variant="label">
							{formatJoinDate(user.createdAt, locale)}
						</StyledText>
					</View>
				</View>
			</View>

			<Box contentStyle={styles.accountInfoCardContent}>
				{isEditing ? (
					<>
						<View style={styles.cardHeaderRow}>
							<Ionicons
								name="person-outline"
								size={20}
								color={colors.onSurface}
							/>
							<StyledText variant="h3">
								{t('profile.accountInfoTitle')}
							</StyledText>
						</View>

						<View style={styles.fieldsGap}>
							{/* name field */}
							<Controller
								control={control}
								name="name"
								render={({ field: { onChange, value } }) => (
									<Input hasError={!!errors.name}>
										<Input.Label>
											{t('profile.nameLabel')}
										</Input.Label>
										<Input.Container>
											<Input.Icon name="person-outline" />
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

							{/* email field */}
							<Controller
								control={control}
								name="email"
								render={({ field: { onChange, value } }) => (
									<Input hasError={!!errors.email}>
										<Input.Label>
											{t('profile.emailLabel')}
										</Input.Label>
										<Input.Container>
											<Input.Icon name="mail-outline" />
											<Input.Field
												value={value}
												onChangeText={onChange}
												autoCapitalize="none"
												keyboardType="email-address"
											/>
										</Input.Container>
										<Input.Error>
											{errors.email?.message}
										</Input.Error>
									</Input>
								)}
							/>

							{/* status field */}
							<Controller
								control={control}
								name="isActive"
								render={({ field: { onChange, value } }) => (
									<Select
										label={t('users.detail.statusLabel')}
										placeholder={t(
											'users.detail.statusPlaceholder',
										)}
										value={
											statusOptions.find(
												(opt) =>
													opt.value ===
													(value ? 'true' : 'false'),
											) || null
										}
										options={statusOptions}
										onChange={(option) =>
											onChange(option?.value === 'true')
										}
										iconName="power-outline"
										error={errors.isActive?.message}
									/>
								)}
							/>
						</View>

						{/* divider */}
						<View style={styles.dividerDashed} />

						<StyledText variant="bodyBold">
							{t('profile.updatePasswordTitle')}
						</StyledText>

						<View style={styles.fieldsGap}>
							<Controller
								control={control}
								name="password"
								render={({ field: { onChange, value } }) => (
									<PasswordInput
										icon="key-outline"
										label={t('profile.newPasswordLabel')}
										placeholder={t(
											'users.detail.newPasswordPlaceholder',
										)}
										value={value}
										onChangeText={onChange}
										error={errors.password?.message}
									/>
								)}
							/>
							<Controller
								control={control}
								name="confirmPassword"
								render={({ field: { onChange, value } }) => (
									<PasswordInput
										icon="shield-checkmark-outline"
										label={t(
											'profile.confirmPasswordLabel',
										)}
										placeholder="••••••••"
										value={value}
										onChangeText={onChange}
										error={errors.confirmPassword?.message}
									/>
								)}
							/>
						</View>

						{updateAccountMutation.isError && (
							<StyledText
								variant="captionBold"
								accessibilityRole="alert"
								style={{ color: brand.danger }}
							>
								{t('users.detail.saveError')}
							</StyledText>
						)}

						{/* buttons group */}
						<View style={styles.buttonGroup}>
							<Button
								variant="nothing"
								onPress={() => {
									updateAccountMutation.reset();
									setIsEditing(false);
								}}
								disabled={updateAccountMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('common.cancel')}
								</Button.Text>
							</Button>
							<Button
								onPress={handleSubmit(onSubmit)}
								disabled={updateAccountMutation.isPending}
							>
								<Button.Icon>
									{updateAccountMutation.isPending ? (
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
									{t('common.save')}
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
								{t('common.edit')}
							</Button.Text>
						</Button>

						<View style={styles.cardHeaderRow}>
							<Ionicons
								name="person-outline"
								size={20}
								color={colors.onSurface}
							/>
							<StyledText variant="h3">
								{t('profile.accountInfoTitle')}
							</StyledText>
						</View>

						<View style={styles.infoFieldsGroup}>
							{/* name */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									{t('profile.nameLabel')}
								</StyledText>
								<StyledText variant="bodyMedium">
									{user.name}
								</StyledText>
							</View>

							{/* email */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									{t('profile.emailLabel')}
								</StyledText>
								<StyledText variant="bodyMedium">
									{user.email}
								</StyledText>
							</View>

							{/* status */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									{t('users.detail.statusLabel')}
								</StyledText>
								<StyledText variant="bodyMedium">
									{getUserStatusLabel(user.isActive, locale)}
								</StyledText>
							</View>

							{/* password */}
							<View style={styles.infoField}>
								<StyledText variant="captionBold" muted>
									{t('profile.passwordLabel')}
								</StyledText>
								<StyledText variant="bodyMedium">
									••••••••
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

export function UserDetailsSkeleton() {
	const { colors } = useThemeColors();
	const { showAlert } = useCustomAlert();
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	return (
		<View style={styles.container}>
			<View style={[sharedStyles.card, styles.header]}>
				{/* Avatar Placeholder */}
				<Skeleton width={80} height={80} borderRadius={40} />

				{/* Name & Email Placeholders */}
				<View style={styles.nameContainer}>
					<Skeleton width={180} height={24} borderRadius={6} />
					<Skeleton width={140} height={16} borderRadius={4} />
				</View>

				{/* Tags Placeholders */}
				<View style={styles.tagsContainer}>
					<Skeleton width={90} height={26} borderRadius={6} />
					<Skeleton width={84} height={26} borderRadius={6} />
					<Skeleton width={78} height={26} borderRadius={6} />
					<Skeleton width={75} height={26} borderRadius={6} />
				</View>

				<View style={sharedStyles.divider} />

				{/* Additional Info Placeholders */}
				<View style={styles.additionalInfo}>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={160} height={20} borderRadius={4} />
					</View>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={140} height={20} borderRadius={4} />
					</View>
				</View>
			</View>

			<Box contentStyle={styles.accountInfoCardContent}>
				<View style={styles.cardHeaderRow}>
					<Skeleton width={20} height={20} borderRadius={10} />
					<Skeleton width={180} height={24} borderRadius={6} />
				</View>

				<View style={styles.infoFieldsGroup}>
					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={140} height={20} borderRadius={4} />
					</View>

					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={180} height={20} borderRadius={4} />
					</View>

					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={90} height={20} borderRadius={4} />
					</View>

					<View style={styles.infoField}>
						<Skeleton width={80} height={14} borderRadius={4} />
						<Skeleton width={100} height={20} borderRadius={4} />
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
			alignItems: 'center',
			gap: spacing.sp3,
		},
		nameContainer: {
			alignItems: 'center',
			gap: spacing.sp1,
		},
		tagsContainer: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'center',
			gap: spacing.sp1,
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
		// account info styles
		// ==========================================
		accountInfoCardContent: {
			paddingVertical: spacing.sp6,
			paddingHorizontal: spacing.sp4,
			gap: spacing.sp4,
		},
		editBtn: {
			alignSelf: 'flex-end',
		},
		editBtnText: {
			fontSize: 14,
			textTransform: 'uppercase',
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
		dividerDashed: {
			height: 1,
			width: '100%',
			borderWidth: 1,
			borderColor: colors.divider,
			borderStyle: 'dashed',
			marginVertical: spacing.sp1,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			marginTop: spacing.sp2,
		},
		buttonTextUpper: {
			textTransform: 'uppercase',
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
