import Avatar from '@/components/common/avatar';
import { Box } from '@/components/common/box';
import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { Input } from '@/components/forms/input';
import { PasswordInput } from '@/components/forms/password-input';
import AvatarEditor from '@/components/ui/avatar-editor';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import TopAppBar from '@/components/ui/top-app-bar';
import { AvatarConfig, DEFAULT_AVATAR } from '@/constants/avatar-config';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import {
	useCancelPendingEmailChange,
	useDeleteMyAvatarPhoto,
	useUpdateMyAvatar,
	useUpdateMyProfile,
	useUploadMyAvatarPhoto,
} from '@/hooks/use-users';
import { getAvatarPhotoErrorMessage } from '@/utils/avatar-photo';
import { formatJoinDate } from '@/lib/utils';
import { MyProfileFormValues, myProfileSchema } from '@/schemas/users.zod';
import { useAuthStore } from '@/stores/use-auth-store';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import { ApiUpdateProfileRequest } from '@/types/users.types';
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
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function MyProfileScreen() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const { colors } = useThemeColors();
	const { t, locale } = useT();

	// ==========================================
	// computed
	// ==========================================
	const user = useAuthStore((state) => state.user);

	// ==========================================
	// mutations
	// ==========================================
	const updateProfileMutation = useUpdateMyProfile();
	const updateAvatarMutation = useUpdateMyAvatar();
	const uploadAvatarPhotoMutation = useUploadMyAvatarPhoto();
	const deleteAvatarPhotoMutation = useDeleteMyAvatarPhoto();
	const cancelEmailChangeMutation = useCancelPendingEmailChange();

	// ==========================================
	// config
	// ==========================================
	const roleConfig = user ? ROLE_CONFIG[user.role] : null;
	const specialtyConfigs =
		user?.role === Role.TECHNICIAN
			? (user.specialties ?? []).map((specialty) => {
					const typed = specialty as TechnicianSpecialty;
					return {
						...TECHNICIAN_SPECIALTY_CONFIG[typed],
						label: getSpecialtyLabel(typed, locale),
					};
				})
			: [];

	// ==========================================
	// state
	// ==========================================
	const [isEditing, setIsEditing] = useState(false);
	const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
		user?.avatar || DEFAULT_AVATAR,
	);
	const [isEditorOpen, setIsEditorOpen] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);
	const [profileNotice, setProfileNotice] = useState<string | null>(null);
	const [avatarError, setAvatarError] = useState<string | null>(null);
	const [photoError, setPhotoError] = useState<string | null>(null);

	// ==========================================
	// form
	// ==========================================
	const {
		control,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<MyProfileFormValues>({
		resolver: zodResolver(myProfileSchema),
		defaultValues: {
			name: user?.name ?? '',
			email: user?.email ?? '',
			password: '',
			confirmPassword: '',
		},
	});

	// ==========================================
	// handlers
	// ==========================================
	const handleStartEditing = () => {
		setSaveError(null);
		setProfileNotice(null);
		setAvatarError(null);
		reset({
			name: user?.name ?? '',
			email: user?.email ?? '',
			password: '',
			confirmPassword: '',
		});
		setIsEditing(true);
	};

	const handleSaveAvatar = (newConfig: AvatarConfig) => {
		setAvatarError(null);
		updateAvatarMutation.mutate(newConfig, {
			onSuccess: () => {
				setAvatarConfig(newConfig);
			},
			onError: (err) => {
				setAvatarConfig(user?.avatar || DEFAULT_AVATAR);
				setAvatarError(
					getAvatarPhotoErrorMessage(err, 'avatar', locale),
				);
			},
		});
	};

	const handleUploadAvatarPhoto = (uri: string) => {
		setPhotoError(null);
		setAvatarError(null);
		uploadAvatarPhotoMutation.mutate(uri, {
			onSuccess: () => {
				setProfileNotice(t('profile.avatarPhotoUpdated'));
				setIsEditorOpen(false);
			},
			onError: (err) => {
				setPhotoError(
					getAvatarPhotoErrorMessage(err, 'upload', locale),
				);
			},
		});
	};

	const handleDeleteAvatarPhoto = () => {
		setPhotoError(null);
		setAvatarError(null);
		deleteAvatarPhotoMutation.mutate(undefined, {
			onSuccess: () => {
				setProfileNotice(t('profile.avatarPhotoDeleted'));
				setIsEditorOpen(false);
			},
			onError: (err) => {
				setPhotoError(
					getAvatarPhotoErrorMessage(err, 'delete', locale),
				);
			},
		});
	};

	const handleCancelPendingEmailChange = () => {
		setSaveError(null);
		setProfileNotice(null);
		cancelEmailChangeMutation.mutate(undefined, {
			onSuccess: () => {
				setProfileNotice(t('profile.emailChangeCancelled'));
			},
			onError: () => {
				setSaveError(t('profile.emailChangeCancelError'));
			},
		});
	};

	// ==========================================
	// onSubmit
	// ==========================================
	const onSubmit = (data: MyProfileFormValues) => {
		setSaveError(null);
		setProfileNotice(null);
		const previousPending = user?.pendingEmail ?? null;
		const payload: Partial<ApiUpdateProfileRequest> = {
			name: data.name,
			email: data.email,
		};

		if (data.password) {
			payload.password = data.password;
		}

		updateProfileMutation.mutate(payload, {
			onSuccess: (updatedUser) => {
				if (
					updatedUser.pendingEmail &&
					(updatedUser.pendingEmail !== previousPending ||
						(data.email &&
							data.email.trim().toLowerCase() !==
								user?.email?.toLowerCase()))
				) {
					setProfileNotice(
						t('profile.emailChangeSent', {
							email: updatedUser.pendingEmail,
						}),
					);
				} else {
					setProfileNotice(t('profile.profileUpdated'));
				}
				setIsEditing(false);
			},
			onError: () => {
				setSaveError(t('profile.profileSaveError'));
			},
		});
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<View style={styles.container}>
			<DotBackground />
			<TopAppBar />
			<KeyboardAvoidingView style={{ flex: 1 }}>
				<ScrollView
					contentContainerStyle={screenStyles.screen}
					showsVerticalScrollIndicator={false}
				>
					<StyledText variant="super">
						{t('profile.title')}
					</StyledText>

					{/* header */}
					<View style={[sharedStyles.card, styles.header]}>
						<Avatar
							config={user?.avatar || DEFAULT_AVATAR}
							photoUrl={user?.avatarPhotoUrl}
							size={80}
							shadowOffset={2}
						/>
						<View style={styles.nameContainer}>
							<StyledText variant="h3">{user?.name}</StyledText>
							<StyledText variant="caption" muted>
								{user?.email}
							</StyledText>
						</View>
						<View style={styles.tagsContainer}>
							{/* ROLE TAG */}
							{roleConfig && user && (
								<Tag
									label={getRoleShortLabel(user.role, locale)}
									icon={roleConfig.icon}
									backgroundColor={roleConfig.color}
									textColor={roleConfig.textColor}
								/>
							)}

							{/* STATUS TAG */}
							<Tag
								label={getUserStatusLabel(
									Boolean(user?.isActive),
									locale,
								)}
								backgroundColor={
									user?.isActive
										? brand.brutalistGreen
										: brand.brutalistRed
								}
								textColor={
									user?.isActive ? '#14532d' : '#7f1d1d'
								}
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
											backgroundColor={
												specialtyConfig.color
											}
											textColor={
												specialtyConfig.textColor
											}
										/>
									))}
								</View>
							</>
						)}

						<View style={sharedStyles.divider} />

						{/* additional info */}
						<View style={styles.additionalInfo}>
							{/* department */}
							<View style={styles.additionalInfoItem}>
								<Ionicons
									name="business-outline"
									size={24}
									color={colors.onSurfaceVariant}
								/>
								<StyledText variant="label">
									{user?.department?.name ||
										t('profile.noDepartment')}
								</StyledText>
							</View>
							{/* joined date */}
							<View style={styles.additionalInfoItem}>
								<Ionicons
									name="calendar-outline"
									size={24}
									color={colors.onSurfaceVariant}
								/>
								<StyledText variant="label">
									{formatJoinDate(user?.createdAt, locale)}
								</StyledText>
							</View>
						</View>
					</View>

					<Box contentStyle={styles.infoCardContent}>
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

								{saveError ? (
									<StyledText
										variant="captionBold"
										accessibilityRole="alert"
										style={{ color: brand.danger }}
									>
										{saveError}
									</StyledText>
								) : null}

								{avatarError ? (
									<StyledText
										variant="captionBold"
										accessibilityRole="alert"
										style={{ color: brand.danger }}
									>
										{avatarError}
									</StyledText>
								) : null}

								<View style={styles.fieldsGap}>
									{/* name field */}
									<Controller
										control={control}
										name="name"
										render={({
											field: { onChange, value },
										}) => (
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
										render={({
											field: { onChange, value },
										}) => (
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
								</View>

								{/* avatar */}
								<StyledText variant="labelBold">
									{t('profile.avatarLabel')}
								</StyledText>
								<View style={styles.avatarRow}>
									<Avatar
										config={avatarConfig}
										photoUrl={user?.avatarPhotoUrl}
										size={80}
									/>
									<Button
										variant="secondary"
										onPress={() => setIsEditorOpen(true)}
										disabled={
											updateAvatarMutation.isPending
										}
									>
										<Button.Text className="text-sm uppercase">
											{t('profile.customizeAvatar')}
										</Button.Text>
									</Button>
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
										render={({
											field: { onChange, value },
										}) => (
											<PasswordInput
												icon="key-outline"
												label={t(
													'profile.newPasswordLabel',
												)}
												placeholder={t(
													'profile.newPasswordPlaceholder',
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
										render={({
											field: { onChange, value },
										}) => (
											<PasswordInput
												icon="shield-checkmark-outline"
												label={t(
													'profile.confirmPasswordLabel',
												)}
												placeholder="••••••••"
												value={value}
												onChangeText={onChange}
												error={
													errors.confirmPassword
														?.message
												}
											/>
										)}
									/>
								</View>

								{/* buttons group */}
								<View style={styles.buttonGroup}>
									<Button
										variant="nothing"
										onPress={() => setIsEditing(false)}
										disabled={
											updateProfileMutation.isPending
										}
									>
										<Button.Text className="uppercase">
											{t('common.cancel')}
										</Button.Text>
									</Button>
									<Button
										onPress={handleSubmit(onSubmit)}
										disabled={
											updateProfileMutation.isPending
										}
									>
										<Button.Icon>
											{updateProfileMutation.isPending ? (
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

								{profileNotice ? (
									<View
										accessibilityRole="status"
										accessibilityLiveRegion="polite"
										style={{
											flexDirection: 'row',
											alignItems: 'flex-start',
											gap: 8,
											padding: 12,
											borderRadius: 12,
											borderWidth: 2,
											borderColor: brand.primary,
											backgroundColor:
												'rgba(59, 130, 246, 0.1)',
										}}
									>
										<Ionicons
											name="information-circle-outline"
											size={20}
											color={brand.primary}
										/>
										<StyledText
											variant="captionBold"
											style={{ flex: 1 }}
										>
											{profileNotice}
										</StyledText>
									</View>
								) : null}

								{user?.pendingEmail ? (
									<View
										accessibilityRole="status"
										accessibilityLiveRegion="polite"
										style={{
											gap: 10,
											padding: 12,
											borderRadius: 12,
											borderWidth: 2,
											borderColor: brand.secondary,
											backgroundColor:
												'rgba(255, 159, 28, 0.12)',
										}}
									>
										<View
											style={{
												flexDirection: 'row',
												alignItems: 'flex-start',
												gap: 8,
											}}
										>
											<Ionicons
												name="mail-unread-outline"
												size={20}
												color={brand.secondary}
											/>
											<View style={{ flex: 1, gap: 2 }}>
												<StyledText variant="labelBold">
													{t(
														'profile.pendingEmailTitle',
													)}
												</StyledText>
												<StyledText
													variant="caption"
													muted
												>
													{t(
														'profile.pendingEmailDescription',
														{
															email: user.pendingEmail,
														},
													)}
												</StyledText>
											</View>
										</View>
										<Button
											variant="nothing"
											disabled={
												cancelEmailChangeMutation.isPending
											}
											onPress={
												handleCancelPendingEmailChange
											}
										>
											<Button.Text className="text-xs uppercase">
												{cancelEmailChangeMutation.isPending
													? t(
															'profile.cancellingEmailChange',
														)
													: t(
															'profile.cancelEmailChange',
														)}
											</Button.Text>
										</Button>
									</View>
								) : null}

								{saveError ? (
									<StyledText
										variant="captionBold"
										accessibilityRole="alert"
										style={{ color: brand.danger }}
									>
										{saveError}
									</StyledText>
								) : null}

								{/* name */}
								<View style={styles.infoField}>
									<StyledText variant="captionBold" muted>
										{t('profile.nameLabel')}
									</StyledText>
									<StyledText variant="bodyMedium">
										{user?.name}
									</StyledText>
								</View>

								{/* email */}
								<View style={styles.infoField}>
									<StyledText variant="captionBold" muted>
										{t('profile.emailLabel')}
									</StyledText>
									<StyledText variant="bodyMedium">
										{user?.email}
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
							</>
						)}

						{/* bottom decoration */}
						<View style={styles.bottomDecoration} />
					</Box>
				</ScrollView>
			</KeyboardAvoidingView>

			<AvatarEditor
				isOpen={isEditorOpen}
				onClose={() => setIsEditorOpen(false)}
				initialConfig={avatarConfig}
				currentPhotoUrl={user?.avatarPhotoUrl}
				isPhotoSaving={
					uploadAvatarPhotoMutation.isPending ||
					deleteAvatarPhotoMutation.isPending
				}
				photoError={photoError}
				onSave={handleSaveAvatar}
				onUploadPhoto={handleUploadAvatarPhoto}
				onDeletePhoto={handleDeleteAvatarPhoto}
				onClearPhotoError={() => setPhotoError(null)}
			/>
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.surface,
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
		infoField: {
			gap: spacing.sp0_5,
		},
		fieldsGap: {
			gap: spacing.sp2,
		},
		avatarRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp4,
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
		bottomDecoration: {
			backgroundColor: brand.brutalistCyan,
			position: 'absolute',
			right: 0,
			bottom: 0,
			left: 0,
			height: 4,
		},
	});
