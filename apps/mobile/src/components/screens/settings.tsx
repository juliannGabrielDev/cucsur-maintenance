import Avatar from '@/components/common/avatar';
import { Box } from '@/components/common/box';
import { Button } from '@/components/common/button';
import { ErrorState } from '@/components/common/error-state';
import SectionTitle from '@/components/common/section-title';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { DotBackground } from '@/components/ui/dot-background';
import TopAppBar from '@/components/ui/top-app-bar';
import { DEFAULT_AVATAR } from '@/constants/avatar-config';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useCustomAlert } from '@/context/alert-context';
import { useActiveSessions, useRevokeSession } from '@/hooks/use-sessions';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { useAuthStore } from '@/stores/use-auth-store';
import { useThemeStore } from '@/stores/use-theme-store';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import { ROLE_CONFIG } from '@/utils/labels';
import {
	THEME_OPTIONS,
	formatSessionDate,
	getSessionIconName,
} from '@/utils/settings';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
	ActivityIndicator,
	ScrollView,
	StyleSheet,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SettingsScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const { colors } = useThemeColors();
	const { showAlert } = useCustomAlert();

	const user = useAuthStore((state) => state.user);
	const logout = useAuthStore((state) => state.logout);
	const themePreference = useThemeStore((state) => state.preference);
	const setThemePreference = useThemeStore((state) => state.setPreference);

	const [revokingId, setRevokingId] = useState<string | null>(null);
	const [loggingOut, setLoggingOut] = useState(false);

	const sessionsQuery = useActiveSessions(true);
	const revokeSessionMutation = useRevokeSession();

	const roleConfig = user ? ROLE_CONFIG[user.role] : null;
	const sessions = sessionsQuery.data ?? [];

	const handleRevokeSession = (familyId: string) => {
		if (revokingId) return;
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
		setRevokingId(familyId);
		revokeSessionMutation.mutate(familyId, {
			onSettled: () => setRevokingId(null),
		});
	};

	const executeLogout = async (logoutAll: boolean) => {
		if (loggingOut) return;
		setLoggingOut(true);
		try {
			await logout(logoutAll);
		} finally {
			setLoggingOut(false);
		}
	};

	const confirmLogout = (logoutAll: boolean) => {
		showAlert(
			logoutAll
				? '¿Cerrar en todos los dispositivos?'
				: '¿Cerrar sesión?',
			{
				message: logoutAll
					? 'Se desconectarán todas tus sesiones activas en la web y en otros dispositivos.'
					: 'Tendrás que iniciar sesión nuevamente en este dispositivo.',
				cancelText: 'Cancelar',
				confirmText: logoutAll ? 'Cerrar todas' : 'Cerrar sesión',
				destructive: true,
				onConfirm: () => {
					void executeLogout(logoutAll);
				},
			},
		);
	};

	return (
		<View style={styles.container}>
			<DotBackground />
			<TopAppBar />

			<ScrollView
				contentContainerStyle={[
					screenStyles.screen,
					styles.scrollContent,
				]}
				showsVerticalScrollIndicator={false}
			>
				<StyledText variant="super">Configuración</StyledText>

				{/* Account & Profile */}
				<View style={styles.section}>
					<SectionTitle
						title="Cuenta y perfil"
						subtitle="Consulta y edita tus datos personales"
						indicatorClassName="bg-brutalist-cyan"
					/>
					<Box
						shadowOffset={0.5}
						borderRadius={20}
						contentStyle={styles.profileCard}
						accessibilityLabel="Ir a mi perfil"
						onPress={() => router.push('/my-profile')}
					>
						<Avatar
							config={user?.avatar || DEFAULT_AVATAR}
							size={56}
							shadowOffset={1}
						/>
						<View style={styles.profileMeta}>
							<StyledText variant="bodyBold" numberOfLines={1}>
								{user?.name || 'Mi cuenta'}
							</StyledText>
							<StyledText
								variant="caption"
								muted
								numberOfLines={1}
							>
								{user?.email || ''}
							</StyledText>
							{roleConfig && (
								<View style={styles.tagWrap}>
									<Tag
										label={roleConfig.label}
										icon={roleConfig.icon}
										backgroundColor={roleConfig.color}
										textColor={roleConfig.textColor}
									/>
								</View>
							)}
						</View>
						<Ionicons
							name="chevron-forward"
							size={20}
							color={colors.onSurfaceVariant}
						/>
					</Box>
				</View>

				{/* Appearance & Language */}
				<View style={styles.section}>
					<SectionTitle
						title="Preferencias"
						subtitle="Apariencia e idioma de la aplicación"
						indicatorClassName="bg-brutalist-yellow"
					/>
					<View style={[sharedStyles.card, styles.cardBody]}>
						<StyledText variant="labelBold">Tema</StyledText>
						<View style={styles.themeRow}>
							{THEME_OPTIONS.map((option) => {
								const selected =
									themePreference === option.value;
								return (
									<Box
										key={option.value}
										style={styles.themeOptionWrap}
										borderRadius={14}
										shadowOffset={selected ? 0.5 : 0}
										borderColor={
											selected
												? 'border-outline'
												: 'border-divider'
										}
										contentClassName={
											selected
												? 'bg-primary'
												: 'bg-surface-container-high'
										}
										contentStyle={styles.themeOption}
										accessibilityLabel={`Tema ${option.label}`}
										accessibilityState={{ selected }}
										onPress={() => {
											void setThemePreference(
												option.value,
											);
										}}
									>
										<Ionicons
											name={option.icon}
											size={20}
											color={
												selected
													? '#ffffff'
													: colors.onSurface
											}
										/>
										<StyledText
											variant="captionBold"
											style={{
												color: selected
													? '#ffffff'
													: colors.onSurface,
											}}
										>
											{option.label}
										</StyledText>
									</Box>
								);
							})}
						</View>

						<View style={styles.dividerDashed} />

						<StyledText variant="labelBold">Idioma</StyledText>
						<View style={styles.tagRow}>
							<Tag
								label="Español (México)"
								icon="checkmark"
								backgroundColor={brand.primary}
								textColor="#ffffff"
							/>
							<Tag
								label="English · Próximamente"
								backgroundColor={colors.surfaceContainerHigh}
								textColor={colors.onSurfaceVariant}
							/>
						</View>
						<StyledText variant="caption" muted>
							El soporte bilingüe español e inglés estará
							disponible próximamente.
						</StyledText>
					</View>
				</View>

				{/* Notifications */}
				<View style={styles.section}>
					<SectionTitle
						title="Notificaciones"
						subtitle="Avisos del sistema y bandeja"
						indicatorClassName="bg-brutalist-purple"
					/>
					<Box
						shadowOffset={0.5}
						borderRadius={20}
						contentStyle={styles.navRow}
						accessibilityLabel="Abrir bandeja de notificaciones"
						onPress={() => router.push('/notifications')}
					>
						<View style={styles.rowIconWrap}>
							<Ionicons
								name="notifications-outline"
								size={22}
								color={colors.onSurface}
							/>
						</View>
						<View style={styles.navRowText}>
							<StyledText variant="bodySemiBold">
								Bandeja de notificaciones
							</StyledText>
							<StyledText variant="caption" muted>
								Consulta tus avisos y márcalos como leídos.
							</StyledText>
						</View>
						<Ionicons
							name="chevron-forward"
							size={20}
							color={colors.onSurfaceVariant}
						/>
					</Box>
					<StyledText
						variant="caption"
						muted
						style={styles.helperCaption}
					>
						Las notificaciones push nativas llegarán en una
						actualización posterior al piloto.
					</StyledText>
				</View>

				{/* Active Sessions */}
				<View style={styles.section}>
					<SectionTitle
						title="Sesiones activas"
						subtitle="Dispositivos con acceso vigente"
						indicatorClassName="bg-primary"
					/>
					<View style={[sharedStyles.card, styles.cardBody]}>
						<View style={styles.sessionsToolbar}>
							<StyledText variant="caption" muted>
								{sessionsQuery.isLoading
									? 'Consultando...'
									: `${sessions.length} ${sessions.length === 1 ? 'dispositivo activo' : 'dispositivos activos'}`}
							</StyledText>
							<Button
								variant="nothing"
								disabled={sessionsQuery.isFetching}
								onPress={() => void sessionsQuery.refetch()}
							>
								<Button.Icon>
									<Ionicons
										name="refresh-outline"
										size={16}
										color={colors.onSurface}
									/>
								</Button.Icon>
								<Button.Text className="text-xs">
									Actualizar
								</Button.Text>
							</Button>
						</View>

						{sessionsQuery.isError ? (
							<ErrorState
								compact
								title="No pudimos cargar tus sesiones"
								description="Verifica tu conexión e intenta de nuevo."
								onRetry={() => void sessionsQuery.refetch()}
							/>
						) : sessionsQuery.isLoading ? (
							<View style={styles.loadingWrap}>
								<ActivityIndicator
									size="small"
									color={colors.onSurface}
								/>
							</View>
						) : sessions.length === 0 ? (
							<StyledText variant="caption" muted>
								No encontramos sesiones activas registradas.
							</StyledText>
						) : (
							<View style={styles.sessionsList}>
								{sessions.map((session, idx) => (
									<View key={session.familyId}>
										{idx > 0 && (
											<View
												style={[
													sharedStyles.divider,
													styles.sessionDivider,
												]}
											/>
										)}
										<View style={styles.sessionRow}>
											<View style={styles.sessionInfo}>
												<View
													style={
														styles.sessionIconWrap
													}
												>
													<Ionicons
														name={getSessionIconName(
															session.deviceLabel,
														)}
														size={22}
														color={
															colors.onSurfaceVariant
														}
													/>
												</View>
												<View
													style={styles.sessionMeta}
												>
													<StyledText
														variant="labelBold"
														numberOfLines={1}
													>
														{session.deviceLabel ||
															'Dispositivo'}
													</StyledText>
													<StyledText
														variant="caption"
														muted
													>
														Iniciada el{' '}
														{formatSessionDate(
															session.createdAt,
														)}
													</StyledText>
												</View>
											</View>

											<View style={styles.sessionAction}>
												{session.isCurrent ? (
													<Tag
														label="Sesión actual"
														backgroundColor={
															brand.brutalistGreen
														}
														textColor="#14532d"
													/>
												) : (
													<Button
														variant="nothing"
														disabled={
															revokingId ===
															session.familyId
														}
														onPress={() =>
															handleRevokeSession(
																session.familyId,
															)
														}
													>
														<Button.Text className="text-xs">
															{revokingId ===
															session.familyId
																? 'Revocando...'
																: 'Revocar'}
														</Button.Text>
													</Button>
												)}
											</View>
										</View>
									</View>
								))}
							</View>
						)}
					</View>
				</View>

				{/* Sign Out */}
				<View style={styles.section}>
					<SectionTitle
						title="Sesión"
						subtitle="Cierra tu sesión en este o todos los dispositivos"
						indicatorClassName="bg-brutalist-red"
					/>
					<View style={styles.logoutStack}>
						<Button
							variant="nothing"
							disabled={loggingOut}
							onPress={() => confirmLogout(false)}
						>
							<Button.Icon>
								<Ionicons
									name="log-out-outline"
									size={18}
									color={colors.onSurface}
								/>
							</Button.Icon>
							<Button.Text className="text-sm uppercase">
								Cerrar sesión aquí
							</Button.Text>
						</Button>

						<Button
							variant="danger"
							disabled={loggingOut}
							onPress={() => confirmLogout(true)}
						>
							<Button.Icon>
								<Ionicons
									name="shield-outline"
									size={18}
									color="#ffffff"
								/>
							</Button.Icon>
							<Button.Text className="text-sm uppercase">
								Cerrar en todos los dispositivos
							</Button.Text>
						</Button>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.surface,
		},
		scrollContent: {
			gap: spacing.sp6,
		},
		section: {
			gap: spacing.sp3,
		},
		profileCard: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp4,
			padding: spacing.sp4,
		},
		profileMeta: {
			flex: 1,
			gap: 2,
		},
		tagWrap: {
			alignSelf: 'flex-start',
			marginTop: 4,
		},
		cardBody: {
			padding: spacing.sp4,
			gap: spacing.sp3,
		},
		themeRow: {
			flexDirection: 'row',
			gap: spacing.sp2,
		},
		themeOptionWrap: {
			flex: 1,
		},
		themeOption: {
			alignItems: 'center',
			justifyContent: 'center',
			gap: 6,
			paddingVertical: spacing.sp3,
			paddingHorizontal: spacing.sp2,
		},
		dividerDashed: {
			height: 1,
			width: '100%',
			borderWidth: 1,
			borderColor: colors.divider,
			borderStyle: 'dashed',
			marginVertical: spacing.sp1,
		},
		tagRow: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: spacing.sp2,
		},
		navRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp3,
			padding: spacing.sp4,
		},
		rowIconWrap: {
			width: 44,
			height: 44,
			borderRadius: 14,
			backgroundColor: colors.surfaceContainerHigh,
			alignItems: 'center',
			justifyContent: 'center',
		},
		navRowText: {
			flex: 1,
			gap: 2,
		},
		helperCaption: {
			paddingHorizontal: spacing.sp1,
		},
		sessionsToolbar: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: spacing.sp2,
		},
		loadingWrap: {
			paddingVertical: spacing.sp4,
			alignItems: 'center',
		},
		sessionsList: {
			gap: spacing.sp1,
		},
		sessionDivider: {
			marginVertical: spacing.sp2,
		},
		sessionRow: {
			gap: spacing.sp3,
			paddingVertical: spacing.sp1,
		},
		sessionInfo: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp3,
		},
		sessionIconWrap: {
			width: 44,
			height: 44,
			borderRadius: 14,
			backgroundColor: colors.surfaceContainerHigh,
			alignItems: 'center',
			justifyContent: 'center',
		},
		sessionMeta: {
			flex: 1,
			gap: 2,
		},
		sessionAction: {
			alignSelf: 'flex-start',
			marginLeft: 56,
		},
		logoutStack: {
			gap: spacing.sp3,
		},
	});
