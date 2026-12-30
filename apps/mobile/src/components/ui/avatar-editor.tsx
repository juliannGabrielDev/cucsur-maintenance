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
import { useT } from '@/hooks/use-t';
import { useStyles } from '@/hooks/use-theme';
import type { TranslationKey } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import React, {
	startTransition,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

export interface AvatarEditorProps {
	isOpen: boolean;
	onClose: () => void;
	initialConfig?: Partial<AvatarConfig> | null;
	onSave: (config: AvatarConfig) => void;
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
	onSave,
}: AvatarEditorProps) {
	const styles = useStyles(createStyles);
	const { t } = useT();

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
			setIsGridReady(false);
		} else {
			setIsGridReady(false);
		}
	}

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

	const handleSave = () => {
		onSave({ ...localConfig });
		onClose();
	};

	const currentSlotOptions = AVATAR_CATALOG.slots[activeSlot];

	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title={t('avatar.editorTitle')}
			snapPoints={['88%']}
		>
			{isOpen && (
				<>
					<ScrollView
						style={styles.scroll}
						showsVerticalScrollIndicator={false}
						keyboardShouldPersistTaps="handled"
						nestedScrollEnabled
						contentContainerStyle={styles.scrollContent}
					>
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
					</ScrollView>

					{/* Botones de Acción */}
					<View style={styles.actionRow}>
						<View style={styles.actionButtonLeft}>
							<Button variant="nothing" onPress={onClose}>
								<Button.Text className="uppercase">
									{t('common.cancel')}
								</Button.Text>
							</Button>
						</View>
						<View style={styles.actionButton}>
							<Button variant="primary" onPress={handleSave}>
								<Button.Text className="uppercase">
									{t('common.save')}
								</Button.Text>
							</Button>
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
