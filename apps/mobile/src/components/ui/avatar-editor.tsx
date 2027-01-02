import Avatar from '@/components/common/avatar';
import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import BottomSheet from '@/components/ui/bottom-sheets';
import {
	AVATAR_CATALOG,
	AVATAR_LABELS,
	AvatarConfig,
	DEFAULT_AVATAR,
} from '@/constants/avatar-config';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useAvatarPhotoPicker } from '@/hooks/use-avatar-photo';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import type { TranslationKey } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import React, {
	startTransition,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from 'react';
import {
	ActivityIndicator,
	Image,
	Pressable,
	ScrollView,
	StyleSheet,
	View,
} from 'react-native';

export interface AvatarEditorProps {
	isOpen: boolean;
	onClose: () => void;
	initialConfig?: Partial<AvatarConfig> | null;
	currentPhotoUrl?: string | null;
	isPhotoSaving?: boolean;
	photoError?: string | null;
	onSave: (config: AvatarConfig) => void;
	onUploadPhoto?: (uri: string) => void;
	onDeletePhoto?: () => void;
	onClearPhotoError?: () => void;
}

type SlotKey = keyof typeof AVATAR_CATALOG.slots;
type ColorKey = keyof typeof AVATAR_CATALOG.colors;

const ACCENTS = {
	bluePreview: '#eff6ff',
	iconMuted: '#71717a',
	black: '#000000',
	white: '#ffffff',
	primary: brand.primary,
} as const;

const SLOTS_METADATA: {
	id: SlotKey;
	labelKey: TranslationKey;
	icon: keyof typeof Ionicons.glyphMap;
}[] = [
	{ id: 'head', labelKey: 'avatar.slot.head', icon: 'person' },
	{ id: 'body', labelKey: 'avatar.slot.body', icon: 'shirt' },
	{ id: 'glasses', labelKey: 'avatar.slot.glasses', icon: 'glasses' },
	{ id: 'cat', labelKey: 'avatar.slot.cat', icon: 'paw' },
	{ id: 'item', labelKey: 'avatar.slot.item', icon: 'gift' },
];

const COLORS_METADATA: {
	id: ColorKey;
	labelKey: TranslationKey;
	icon: keyof typeof Ionicons.glyphMap;
}[] = [
	{ id: 'skin', labelKey: 'avatar.color.skin', icon: 'color-palette-outline' },
	{ id: 'hair', labelKey: 'avatar.color.hair', icon: 'sparkles-outline' },
	{ id: 'clothes', labelKey: 'avatar.color.clothes', icon: 'color-fill-outline' },
	{ id: 'background', labelKey: 'avatar.color.background', icon: 'image-outline' },
];

interface OptionCardProps {
	optId: string;
	slot: SlotKey;
	isSelected: boolean;
	label: string;
	skin: string;
	hair: string;
	clothes: string;
	styles: ReturnType<typeof createStyles>;
	onSelect: (optId: string) => void;
}

const OptionCard = React.memo(function OptionCard({
	optId,
	slot,
	isSelected,
	label,
	skin,
	hair,
	clothes,
	styles,
	onSelect,
}: OptionCardProps) {
	const previewConfig = useMemo<AvatarConfig>(
		() => ({
			...DEFAULT_AVATAR,
			skin,
			hair,
			clothes,
			[slot]: optId,
			background: 'transparent',
		}),
		[slot, optId, skin, hair, clothes],
	);

	return (
		<Pressable
			onPress={() => onSelect(optId)}
			style={[
				styles.optionCard,
				isSelected
					? styles.optionCardSelected
					: styles.optionCardUnselected,
			]}
		>
			<View style={styles.optionCardPreview}>
				<Avatar config={previewConfig} size={44} showShadow={false} />
			</View>
			<View style={styles.optionCardLabelContainer}>
				<StyledText
					style={[
						styles.optionCardLabel,
						isSelected
							? styles.optionCardLabelSelected
							: styles.optionCardLabelUnselected,
					]}
					numberOfLines={2}
				>
					{label}
				</StyledText>
			</View>
		</Pressable>
	);
});

export default function AvatarEditor({
	isOpen,
	onClose,
	initialConfig,
	currentPhotoUrl,
	isPhotoSaving = false,
	photoError,
	onSave,
	onUploadPhoto,
	onDeletePhoto,
	onClearPhotoError,
}: AvatarEditorProps) {
	const styles = useStyles(createStyles);
	const { colors } = useThemeColors();
	const { t, locale } = useT();

	const [activeTab, setActiveTab] = useState<'humation' | 'photo'>('humation');
	const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

	const {
		previewUri,
		isProcessing: isProcessingPhoto,
		photoError: localPhotoError,
		photoWarning,
		pickFromGallery,
		takePhoto,
		clearSelection,
		clearError: clearLocalPhotoError,
	} = useAvatarPhotoPicker(locale);

	const isBusy = isProcessingPhoto || isPhotoSaving;
	const displayedPhotoError = localPhotoError || photoError || null;

	// Copia local para editar sin guardar
	const [localConfig, setLocalConfig] = useState<AvatarConfig>({
		...DEFAULT_AVATAR,
	});

	// Pestaña activa de partes
	const [activeSlot, setActiveSlot] = useState<SlotKey>('head');
	// Diferir el montaje de la grilla pesada de SVGs hasta después del primer frame al abrir
	const [isGridReady, setIsGridReady] = useState(false);

	// Sincronizar estado local al abrir (ajuste durante render)
	const [lastIsOpen, setLastIsOpen] = useState(isOpen);
	if (isOpen !== lastIsOpen) {
		setLastIsOpen(isOpen);
		if (isOpen) {
			setLocalConfig({
				...DEFAULT_AVATAR,
				...initialConfig,
			});
			setActiveTab(currentPhotoUrl ? 'photo' : 'humation');
			setIsConfirmingDelete(false);
			setIsGridReady(false);
		} else {
			setIsConfirmingDelete(false);
			setIsGridReady(false);
		}
	}

	useEffect(() => {
		if (!isOpen) {
			clearSelection();
			onClearPhotoError?.();
		} else {
			clearLocalPhotoError();
			onClearPhotoError?.();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen]);

	useEffect(() => {
		if (!isOpen) return;
		const frameId = requestAnimationFrame(() => {
			setIsGridReady(true);
		});
		return () => cancelAnimationFrame(frameId);
	}, [isOpen]);

	// Colores activos según la parte seleccionada
	const activeColors = useMemo(() => {
		const list: (typeof COLORS_METADATA)[number][] = [];
		if (activeSlot === 'head') {
			const skin = COLORS_METADATA.find((c) => c.id === 'skin');
			const hair = COLORS_METADATA.find((c) => c.id === 'hair');
			if (skin) list.push(skin);
			if (hair) list.push(hair);
		} else if (activeSlot === 'body') {
			const clothes = COLORS_METADATA.find((c) => c.id === 'clothes');
			if (clothes) list.push(clothes);
		}
		// Siempre permitir cambiar el fondo
		const bg = COLORS_METADATA.find((c) => c.id === 'background');
		if (bg) list.push(bg);
		return list;
	}, [activeSlot]);

	// Nombre legible de la opción de parte
	const getOptionLabel = useCallback(
		(slot: string, id: string) => {
			const key = `${slot}-${id}`;
			if (AVATAR_LABELS[key]) return AVATAR_LABELS[key];
			if (id === '000') return t('common.none');
			return t('avatar.optionFallback', { num: parseInt(id, 10) });
		},
		[t],
	);

	const handleSelectOption = useCallback(
		(optId: string) => {
			setLocalConfig((prev) => ({
				...prev,
				[activeSlot]: optId,
			}));
		},
		[activeSlot],
	);

	// Randomizar avatar
	const handleRandomize = () => {
		const getRandomItem = <T,>(arr: T[]): T =>
			arr[Math.floor(Math.random() * arr.length)];

		const showCat = Math.random() > 0.5;

		setLocalConfig((prev) => ({
			head: getRandomItem(AVATAR_CATALOG.slots.head),
			body: getRandomItem(AVATAR_CATALOG.slots.body),
			glasses: getRandomItem(AVATAR_CATALOG.slots.glasses),
			item: !showCat ? getRandomItem(AVATAR_CATALOG.slots.item) : '000',
			cat: showCat ? getRandomItem(AVATAR_CATALOG.slots.cat) : '000',
			skin: prev.skin,
			hair: prev.hair,
			clothes: getRandomItem(AVATAR_CATALOG.colors.clothes),
			background: getRandomItem(AVATAR_CATALOG.colors.background),
		}));
	};

	const handleSwitchTab = (tab: 'humation' | 'photo') => {
		if (isBusy) return;
		setActiveTab(tab);
		setIsConfirmingDelete(false);
		clearLocalPhotoError();
		onClearPhotoError?.();
	};

	const handleSave = () => {
		if (isBusy) return;
		onSave({ ...localConfig });
		onClose();
	};

	const handleSavePhoto = () => {
		if (!previewUri || isBusy) return;
		clearLocalPhotoError();
		onClearPhotoError?.();
		onUploadPhoto?.(previewUri);
	};

	const handleConfirmDeletePhoto = () => {
		if (isBusy) return;
		setIsConfirmingDelete(false);
		clearLocalPhotoError();
		onClearPhotoError?.();
		onDeletePhoto?.();
	};

	const handleClose = () => {
		if (isBusy) return;
		onClose();
	};

	const currentSlotOptions = AVATAR_CATALOG.slots[activeSlot];

	const photoSaveLabel = isProcessingPhoto
		? t('profile.avatarPhotoOptimizing')
		: isPhotoSaving
			? t('profile.avatarPhotoUploading')
			: t('profile.avatarPhotoSave');

	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={handleClose}
			title={t('avatar.editorTitle')}
			snapPoints={['88%']}
		>
			{isOpen && (
				<>
					{/* Switcher de pestañas */}
					<View style={styles.modeSwitcher}>
						<Pressable
							accessibilityRole="tab"
							accessibilityState={{
								selected: activeTab === 'humation',
							}}
							disabled={isBusy}
							onPress={() => handleSwitchTab('humation')}
							style={[
								styles.modeTab,
								activeTab === 'humation'
									? styles.modeTabActive
									: styles.modeTabInactive,
							]}
						>
							<Ionicons
								name="sparkles-outline"
								size={15}
								color={
									activeTab === 'humation'
										? ACCENTS.white
										: colors.onSurfaceVariant
								}
							/>
							<StyledText
								style={[
									styles.modeTabText,
									activeTab === 'humation'
										? styles.modeTabTextActive
										: styles.modeTabTextInactive,
								]}
							>
								{t('profile.avatarTabHumation')}
							</StyledText>
						</Pressable>
						<Pressable
							accessibilityRole="tab"
							accessibilityState={{
								selected: activeTab === 'photo',
							}}
							disabled={isBusy}
							onPress={() => handleSwitchTab('photo')}
							style={[
								styles.modeTab,
								activeTab === 'photo'
									? styles.modeTabActive
									: styles.modeTabInactive,
							]}
						>
							<Ionicons
								name="camera-outline"
								size={15}
								color={
									activeTab === 'photo'
										? ACCENTS.white
										: colors.onSurfaceVariant
								}
							/>
							<StyledText
								style={[
									styles.modeTabText,
									activeTab === 'photo'
										? styles.modeTabTextActive
										: styles.modeTabTextInactive,
								]}
							>
								{t('profile.avatarTabPhoto')}
							</StyledText>
						</Pressable>
					</View>

					<ScrollView
						style={styles.scroll}
						showsVerticalScrollIndicator={false}
						keyboardShouldPersistTaps="handled"
						nestedScrollEnabled
						contentContainerStyle={styles.scrollContent}
					>
						{activeTab === 'photo' ? (
							<View style={styles.photoSection}>
								<View style={styles.photoPreviewContainer}>
									{previewUri ? (
										<View style={styles.photoPreviewFrame}>
											<Image
												source={{ uri: previewUri }}
												style={styles.photoPreviewImage}
												resizeMode="cover"
											/>
											{isBusy && (
												<View
													style={
														styles.photoBusyOverlay
													}
												>
													<ActivityIndicator
														size="large"
														color={ACCENTS.white}
													/>
													<StyledText
														style={
															styles.photoBusyText
														}
													>
														{photoSaveLabel}
													</StyledText>
												</View>
											)}
										</View>
									) : (
										<View style={styles.photoFallbackWrap}>
											<Avatar
												config={localConfig}
												photoUrl={currentPhotoUrl}
												size="xl"
												showShadow
												shape="circle"
												shadowOffset={2}
											/>
											{isBusy && (
												<View
													style={
														styles.photoBusyOverlayCircle
													}
												>
													<ActivityIndicator
														size="large"
														color={ACCENTS.white}
													/>
												</View>
											)}
										</View>
									)}
								</View>

								<View style={styles.photoCopyBlock}>
									<StyledText variant="h3">
										{t('profile.avatarPhotoTitle')}
									</StyledText>
									<StyledText variant="caption" muted>
										{t('profile.avatarPhotoHint')}
									</StyledText>
								</View>

								<View style={styles.photoButtonsRow}>
									<View style={{ flex: 1 }}>
										<Button
											variant="secondary"
											disabled={isBusy}
											onPress={() => {
												clearLocalPhotoError();
												onClearPhotoError?.();
												void pickFromGallery();
											}}
										>
											<Button.Icon>
												<Ionicons
													name="images-outline"
													size={18}
													color={colors.onSurface}
												/>
											</Button.Icon>
											<Button.Text className="uppercase">
												{t(
													'profile.avatarPhotoGallery',
												)}
											</Button.Text>
										</Button>
									</View>
									<View style={{ flex: 1 }}>
										<Button
											variant="secondary"
											disabled={isBusy}
											onPress={() => {
												clearLocalPhotoError();
												onClearPhotoError?.();
												void takePhoto();
											}}
										>
											<Button.Icon>
												<Ionicons
													name="camera-outline"
													size={18}
													color={colors.onSurface}
												/>
											</Button.Icon>
											<Button.Text className="uppercase">
												{t('profile.avatarPhotoCamera')}
											</Button.Text>
										</Button>
									</View>
								</View>

								{currentPhotoUrl ? (
									!isConfirmingDelete ? (
										<Button
											variant="danger"
											disabled={isBusy}
											onPress={() =>
												setIsConfirmingDelete(true)
											}
										>
											<Button.Icon>
												<Ionicons
													name="trash-outline"
													size={18}
													color="white"
												/>
											</Button.Icon>
											<Button.Text className="uppercase">
												{t('profile.avatarPhotoDelete')}
											</Button.Text>
										</Button>
									) : (
										<View style={styles.confirmDeleteBox}>
											<StyledText
												variant="captionBold"
												style={{ color: brand.danger }}
											>
												{t(
													'profile.avatarPhotoDeleteConfirm',
												)}
											</StyledText>
											<View
												style={
													styles.confirmDeleteButtons
												}
											>
												<View style={{ flex: 1 }}>
													<Button
														variant="danger"
														disabled={isBusy}
														onPress={
															handleConfirmDeletePhoto
														}
													>
														<Button.Text className="text-xs uppercase">
															{t(
																'profile.avatarPhotoDeleteYes',
															)}
														</Button.Text>
													</Button>
												</View>
												<View style={{ flex: 1 }}>
													<Button
														variant="nothing"
														disabled={isBusy}
														onPress={() =>
															setIsConfirmingDelete(
																false,
															)
														}
													>
														<Button.Text className="text-xs uppercase">
															{t(
																'profile.avatarPhotoDeleteNo',
															)}
														</Button.Text>
													</Button>
												</View>
											</View>
										</View>
									)
								) : null}

								{photoWarning ? (
									<View style={styles.warningBanner}>
										<Ionicons
											name="information-circle-outline"
											size={18}
											color={colors.onSurface}
										/>
										<StyledText
											variant="caption"
											style={{ flex: 1 }}
										>
											{photoWarning}
										</StyledText>
									</View>
								) : null}

								{displayedPhotoError ? (
									<View
										accessibilityRole="alert"
										style={styles.errorBanner}
									>
										<Ionicons
											name="alert-circle-outline"
											size={18}
											color={brand.danger}
										/>
										<StyledText
											variant="captionBold"
											style={{
												flex: 1,
												color: brand.danger,
											}}
										>
											{displayedPhotoError}
										</StyledText>
									</View>
								) : null}
							</View>
						) : (
							<>
								{/* Vista Previa y Botón Aleatorio */}
								<View style={styles.previewBlock}>
									<Avatar
										config={localConfig}
										size="xl"
										showShadow
										shape="circle"
										shadowOffset={2}
									/>

									<Button onPress={handleRandomize}>
										<Button.Icon>
											<Ionicons
												name="shuffle"
												size={18}
												color="white"
											/>
										</Button.Icon>
										<Button.Text className="uppercase">
											{t('avatar.random')}
										</Button.Text>
									</Button>

									{currentPhotoUrl ? (
										<View style={styles.priorityDivider}>
											<View style={styles.warningBanner}>
												<Ionicons
													name="information-circle-outline"
													size={18}
													color={colors.onSurface}
												/>
												<StyledText
													variant="caption"
													style={{ flex: 1 }}
												>
													{t(
														'profile.avatarPhotoPriorityNotice',
													)}
												</StyledText>
											</View>
										</View>
									) : null}
								</View>

						{/* Pestañas de Partes */}
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							nestedScrollEnabled
							contentContainerStyle={styles.slotTabsContent}
						>
							{SLOTS_METADATA.map((slot) => {
								const isActive = activeSlot === slot.id;
								return (
									<Pressable
										key={slot.id}
										onPress={() =>
											startTransition(() =>
												setActiveSlot(slot.id),
											)
										}
										style={[
											styles.slotChip,
											isActive
												? styles.slotChipActive
												: styles.slotChipInactive,
										]}
									>
								<Ionicons
									name={slot.icon}
									size={16}
									color={
										isActive
											? ACCENTS.white
											: ACCENTS.iconMuted
									}
								/>
								<StyledText
									style={[
										styles.slotChipText,
										isActive
											? styles.slotChipTextActive
											: styles.slotChipTextInactive,
									]}
								>
									{t(slot.labelKey)}
								</StyledText>
							</Pressable>
						);
					})}
				</ScrollView>

				{/* Grid unificado de Opciones de Partes */}
				{isGridReady && (
					<View style={styles.optionsGrid}>
						<View style={styles.optionsGridRow}>
							{currentSlotOptions.map((optId) => {
								const isSelected =
									localConfig[activeSlot] === optId;
								return (
									<OptionCard
										key={`${activeSlot}-${optId}`}
										optId={optId}
										slot={activeSlot}
										isSelected={isSelected}
										label={getOptionLabel(
											activeSlot,
											optId,
										)}
										skin={localConfig.skin}
										hair={localConfig.hair}
										clothes={localConfig.clothes}
										styles={styles}
										onSelect={handleSelectOption}
									/>
								);
							})}
						</View>
					</View>
				)}

				{/* Selectores de Color */}
				{activeColors.length > 0 && (
					<View style={styles.colorsSection}>
						{activeColors.map((colorAttr) => (
							<View
								key={colorAttr.id}
								style={styles.colorAttrBlock}
							>
								<View style={styles.colorAttrLabelRow}>
									<Ionicons
										name={colorAttr.icon}
										size={14}
										color={ACCENTS.iconMuted}
									/>
									<StyledText style={styles.colorAttrLabel}>
										{t('avatar.colorLabel', {
											name: t(colorAttr.labelKey),
										})}
									</StyledText>
								</View>
								<View style={styles.swatchContainer}>
									<View style={styles.swatchRow}>
										{AVATAR_CATALOG.colors[
											colorAttr.id
										].map((color) => {
											const isSelected =
												localConfig[
													colorAttr.id
												]?.toLowerCase() ===
												color.toLowerCase();
											return (
												<Pressable
													key={color}
													onPress={() =>
														setLocalConfig(
															(prev) => ({
																...prev,
																[colorAttr.id]:
																	color,
															}),
														)
													}
													style={[
														styles.swatch,
														{
															backgroundColor:
																color,
														},
													]}
												>
													{isSelected && (
														<View
															style={
																styles.swatchSelectedDot
															}
														/>
													)}
												</Pressable>
											);
										})}
									</View>
								</View>
							</View>
						))}
							</View>
					)}
							</>
						)}
					</ScrollView>

					{/* Botones de Acción */}
					<View style={styles.actionRow}>
						<View style={styles.actionButtonLeft}>
							<Button
								variant="nothing"
								disabled={isBusy}
								onPress={handleClose}
							>
								<Button.Text className="uppercase">
									{t('common.cancel')}
								</Button.Text>
							</Button>
						</View>
						<View style={styles.actionButton}>
							{activeTab === 'photo' ? (
								<Button
									variant="primary"
									disabled={!previewUri || isBusy}
									onPress={handleSavePhoto}
								>
									{isBusy ? (
										<Button.Icon>
											<ActivityIndicator
												size="small"
												color="white"
											/>
										</Button.Icon>
									) : null}
									<Button.Text className="uppercase">
										{photoSaveLabel}
									</Button.Text>
								</Button>
							) : (
								<Button variant="primary" onPress={handleSave}>
									<Button.Text className="uppercase">
										{t('common.save')}
									</Button.Text>
								</Button>
							)}
						</View>
					</View>
				</>
			)}
		</BottomSheet>
	);
}

const createStyles = (c: ThemeColors) =>
	StyleSheet.create({
		scroll: {
			flex: 1,
		},
		scrollContent: {
			gap: spacing.sp5,
			paddingBottom: spacing.sp6,
			paddingTop: spacing.sp2,
		},
		modeSwitcher: {
			flexDirection: 'row',
			gap: spacing.sp2,
			borderRadius: 20,
			borderWidth: 1,
			borderColor: c.outlineVariant,
			backgroundColor: c.surfaceContainer,
			padding: spacing.sp1_5,
			marginBottom: spacing.sp2,
		},
		modeTab: {
			flex: 1,
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp1_5,
			borderRadius: 9999,
			borderWidth: 2,
			borderColor: c.outline,
			paddingVertical: spacing.sp2,
			paddingHorizontal: spacing.sp3,
		},
		modeTabActive: {
			backgroundColor: ACCENTS.primary,
		},
		modeTabInactive: {
			backgroundColor: c.surface,
		},
		modeTabText: {
			fontSize: 12,
			fontWeight: '700',
			textTransform: 'uppercase',
		},
		modeTabTextActive: {
			color: ACCENTS.white,
		},
		modeTabTextInactive: {
			color: c.onSurfaceVariant,
		},
		photoSection: {
			gap: spacing.sp4,
			paddingVertical: spacing.sp2,
		},
		photoPreviewContainer: {
			alignItems: 'center',
			justifyContent: 'center',
		},
		photoPreviewFrame: {
			width: 144,
			height: 144,
			borderRadius: 9999,
			borderWidth: 4,
			borderColor: c.outline,
			overflow: 'hidden',
			backgroundColor: c.surfaceContainerHigh,
		},
		photoPreviewImage: {
			width: '100%',
			height: '100%',
		},
		photoFallbackWrap: {
			position: 'relative',
			alignItems: 'center',
			justifyContent: 'center',
		},
		photoBusyOverlay: {
			position: 'absolute',
			inset: 0,
			backgroundColor: 'rgba(0,0,0,0.5)',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp1,
		},
		photoBusyOverlayCircle: {
			position: 'absolute',
			width: 128,
			height: 128,
			borderRadius: 9999,
			backgroundColor: 'rgba(0,0,0,0.5)',
			alignItems: 'center',
			justifyContent: 'center',
		},
		photoBusyText: {
			color: ACCENTS.white,
			fontSize: 12,
			fontWeight: '700',
		},
		photoCopyBlock: {
			gap: spacing.sp1,
		},
		photoButtonsRow: {
			flexDirection: 'row',
			gap: spacing.sp2,
		},
		confirmDeleteBox: {
			gap: spacing.sp2,
			borderRadius: 12,
			borderWidth: 2,
			borderColor: brand.danger,
			backgroundColor: 'rgba(255, 107, 107, 0.12)',
			padding: spacing.sp3,
		},
		confirmDeleteButtons: {
			flexDirection: 'row',
			gap: spacing.sp2,
		},
		warningBanner: {
			flexDirection: 'row',
			alignItems: 'flex-start',
			gap: spacing.sp2,
			borderRadius: 12,
			borderWidth: 2,
			borderColor: brand.brutalistYellow,
			backgroundColor: 'rgba(255, 222, 89, 0.18)',
			padding: spacing.sp3,
		},
		errorBanner: {
			flexDirection: 'row',
			alignItems: 'flex-start',
			gap: spacing.sp2,
			borderRadius: 12,
			borderWidth: 2,
			borderColor: brand.danger,
			backgroundColor: 'rgba(255, 107, 107, 0.12)',
			padding: spacing.sp3,
		},
		priorityDivider: {
			width: '100%',
			borderTopWidth: 1,
			borderTopColor: c.outlineVariant,
			paddingTop: spacing.sp3,
		},
		previewBlock: {
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp6,
			paddingVertical: spacing.sp2,
		},
		slotTabsContent: {
			gap: spacing.sp2,
			paddingHorizontal: spacing.sp1,
		},
		slotChip: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1_5,
			borderRadius: 9999,
			borderWidth: 2,
			borderColor: ACCENTS.black,
			paddingHorizontal: 16,
			paddingVertical: spacing.sp2,
		},
		slotChipActive: {
			backgroundColor: ACCENTS.primary,
		},
		slotChipInactive: {
			backgroundColor: c.surface,
		},
		slotChipText: {
			fontSize: 12,
			fontWeight: '700',
		},
		slotChipTextActive: {
			color: ACCENTS.white,
		},
		slotChipTextInactive: {
			color: c.onSurfaceVariant,
		},
		optionsGrid: {
			borderRadius: 16,
			backgroundColor: c.surface,
			padding: spacing.sp3,
		},
		optionsGridRow: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'space-between',
			rowGap: spacing.sp2,
		},
		optionCard: {
			width: '48%',
			flexDirection: 'row',
			alignItems: 'center',
			overflow: 'hidden',
			borderRadius: 12,
			borderWidth: 2,
		},
		optionCardSelected: {
			backgroundColor: c.inverseSurfaceContainerHigh,
			borderColor: c.outline,
		},
		optionCardUnselected: {
			backgroundColor: c.surfaceContainer,
			borderColor: c.outlineVariant,
		},
		optionCardPreview: {
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: ACCENTS.bluePreview,
			borderRightWidth: 1,
			borderColor: c.outlineVariant,
			padding: spacing.sp1,
		},
		optionCardLabelContainer: {
			flex: 1,
			padding: spacing.sp2,
		},
		optionCardLabel: {
			fontSize: 12,
			fontWeight: '700',
		},
		optionCardLabelSelected: {
			color: c.inverseOnSurface,
		},
		optionCardLabelUnselected: {
			color: c.onSurface,
		},
		colorsSection: {
			gap: spacing.sp3,
		},
		colorAttrBlock: {
			gap: spacing.sp2,
		},
		colorAttrLabelRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1_5,
		},
		colorAttrLabel: {
			fontSize: 12,
			fontWeight: '700',
			color: ACCENTS.iconMuted,
			textTransform: 'uppercase',
		},
		swatchContainer: {
			borderRadius: 16,
			borderWidth: 2,
			borderColor: ACCENTS.black,
			backgroundColor: c.surfaceContainerHigh,
			padding: spacing.sp3,
		},
		swatchRow: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: 10,
		},
		swatch: {
			width: 36,
			height: 36,
			borderRadius: 9999,
			borderWidth: 2,
			borderColor: ACCENTS.black,
			alignItems: 'center',
			justifyContent: 'center',
		},
		swatchSelectedDot: {
			width: 12,
			height: 12,
			borderRadius: 9999,
			borderWidth: 1,
			borderColor: ACCENTS.white,
			backgroundColor: ACCENTS.black,
		},
		actionRow: {
			flexDirection: 'row',
			gap: spacing.sp3,
			paddingTop: spacing.sp2,
		},
		actionButton: {
			flex: 1,
		},
		actionButtonLeft: {
			flex: 1,
			paddingLeft: spacing.sp1,
		},
	});
