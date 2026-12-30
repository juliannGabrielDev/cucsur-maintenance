import { Box } from '@/components/common/box';
import { Button } from '@/components/common/button';
import { ErrorState } from '@/components/common/error-state';
import SectionTitle from '@/components/common/section-title';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import { Select } from '@/components/forms/select';
import BottomSheet from '@/components/ui/bottom-sheets';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { campusOptions } from '@/constants/campus-options';
import { impactOptions } from '@/constants/reports/impact-options';
import { EvidencePreviewModal } from '@/components/reports/evidence-preview';
import {
	FAULT_SUBJECTS,
	SERVICE_SUBJECTS,
} from '@/constants/subjects';
import {
	brand,
	fontSizes,
	rounded,
	spacing,
	ThemeColors,
} from '@/constants/theme';
import { useMyDepartments } from '@/hooks/use-departments';
import { useEvidenceImages } from '@/hooks/use-evidence-images';
import { useHaptics } from '@/hooks/use-haptics';
import { useCreateReport } from '@/hooks/use-reports';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { useAuthStore } from '@/stores/use-auth-store';
import {
	CreateReportFormValues,
	CreateReportSchema,
} from '@/schemas/reports.zod';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import {
	Campus,
	FaultCategory,
	ImpactLevel,
	ReportCategory,
	ReportType,
	Role,
	ServiceCategory,
} from '@/types/domain.types';
import type { ApiCreateReportRequest } from '@/types/reports.types';
import {
	CAMPUS_LABELS,
	FAULT_CATEGORY_CONFIG,
	SERVICE_CATEGORY_CONFIG,
	getCampusLabel,
	getImpactLabel,
	getLocalizedCategoryLabel,
} from '@/utils/labels';
import {
	getReportLocationLabel,
	getReportSubmitErrorMessage,
	isReportFormDirty,
} from '@/utils/report-form';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, type FieldErrors, useForm, useWatch } from 'react-hook-form';
import {
	Alert,
	Image,
	ImageBackground,
	Pressable,
	ScrollView,
	StyleSheet,
	TextInput,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface NewReportFormProps {
	reportType: ReportType.FAULT | ReportType.SERVICE_REQUEST;
}

const LAST_SEDE_KEY = 'last_selected_sede';
const OTHER_SUBJECT_OPTION = 'Otro';
const OTHER_SERVICE_SUBJECT_OPTION = 'Otros materiales';

const getFieldLabels = (isFault: boolean): Record<string, string> => ({
	category: 'Categoría',
	subject: 'Asunto',
	departmentId: 'Área',
	sede: 'Sede',
	location: getReportLocationLabel(isFault),
	description: 'Detalles',
	impact: 'Impacto',
});

const IMPACT_COLORS: Record<ImpactLevel, string> = {
	[ImpactLevel.LOW]: brand.brutalistTeal,
	[ImpactLevel.MEDIUM]: brand.brutalistYellow,
	[ImpactLevel.HIGH]: brand.brutalistRed,
};

const IMPACT_DESC_KEYS: Record<ImpactLevel, 'reports.new.impactLowDesc' | 'reports.new.impactMediumDesc' | 'reports.new.impactHighDesc'> = {
	[ImpactLevel.LOW]: 'reports.new.impactLowDesc',
	[ImpactLevel.MEDIUM]: 'reports.new.impactMediumDesc',
	[ImpactLevel.HIGH]: 'reports.new.impactHighDesc',
};

const isOtherSubject = (sub: string, isFault: boolean) =>
	isFault
		? sub === OTHER_SUBJECT_OPTION
		: sub === OTHER_SERVICE_SUBJECT_OPTION;

export default function NewReportForm({ reportType }: NewReportFormProps) {
	const router = useRouter();
	const navigation = useNavigation();
	const { t, locale } = useT();
	const user = useAuthStore((state) => state.user);
	const {
		data: myDepartments = [],
		isError: isDepartmentsError,
		refetch: refetchDepartments,
	} = useMyDepartments(user?.role === Role.DEPARTMENT_HEAD);
	const isMultiDepartmentHead =
		user?.role === Role.DEPARTMENT_HEAD && myDepartments.length > 1;
	const departmentOptions = useMemo(
		() => myDepartments.map((d) => ({ label: d.name, value: d.id })),
		[myDepartments],
	);
	const localizedCampusOptions = useMemo(
		() =>
			(Object.keys(CAMPUS_LABELS) as Campus[]).map((value) => ({
				value,
				label: getCampusLabel(value, locale),
			})),
		[locale],
	);
	const createReportMutation = useCreateReport();
	const haptics = useHaptics();
	const insets = useSafeAreaInsets();

	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const styles = useStyles((c) => createStyles(c));
	const { colors } = useThemeColors();

	const isFault = reportType === ReportType.FAULT;
	const fieldLabels = useMemo<Record<string, string>>(
		() => ({
			category: t('reports.new.categoryLabel'),
			subject: t('reports.new.subjectLabel'),
			departmentId: t('reports.new.departmentLabel'),
			sede: t('reports.new.campusLabel'),
			location: isFault
				? t('reports.new.locationFaultLabel')
				: t('reports.new.locationServiceLabel'),
			description: t('reports.new.detailsLabel'),
			impact: t('reports.new.impactLabel'),
		}),
		[isFault, t],
	);

	const [isImageSheetOpen, setIsImageSheetOpen] = useState(false);
	const [previewUri, setPreviewUri] = useState<string | null>(null);
	const [otherSubject, setOtherSubject] = useState('');
	const [otherSubjectError, setOtherSubjectError] = useState<string | null>(
		null,
	);
	const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const isSubmittingSuccessRef = useRef(false);
	const uploadedEvidenceIdsRef = useRef<Map<string, string>>(new Map());
	const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const otherSubjectInputRef = useRef<ComponentRef<typeof TextInput>>(null);
	const descriptionInputRef = useRef<ComponentRef<typeof TextInput>>(null);
	const locationInputRef = useRef<ComponentRef<typeof TextInput>>(null);

	const {
		control,
		handleSubmit,
		setValue,
		reset,
		formState: { errors },
	} = useForm<CreateReportFormValues>({
		resolver: zodResolver(CreateReportSchema),
		mode: 'onTouched',
		reValidateMode: 'onChange',
		defaultValues: {
			type: reportType,
			category: undefined,
			subject: '',
			sede: undefined,
			location: '',
			description: '',
			evidenceUrls: [],
			impact: ImpactLevel.LOW,
			departmentId: undefined,
		},
	});

	const watchedDepartmentId = useWatch({ control, name: 'departmentId' });

	useEffect(() => {
		if (!isMultiDepartmentHead || myDepartments.length === 0) return;
		if (
			watchedDepartmentId &&
			myDepartments.some((d) => d.id === watchedDepartmentId)
		) {
			return;
		}
		const memberDeptId = user?.department?.id;
		const fallbackId =
			memberDeptId && myDepartments.some((d) => d.id === memberDeptId)
				? memberDeptId
				: myDepartments[0]?.id;
		if (fallbackId) {
			setValue('departmentId', fallbackId);
		}
	}, [
		isMultiDepartmentHead,
		myDepartments,
		user?.department?.id,
		watchedDepartmentId,
		setValue,
	]);

	useEffect(() => {
		async function loadSavedSede() {
			try {
				const savedSede = await SecureStore.getItemAsync(LAST_SEDE_KEY);
				if (
					savedSede &&
					campusOptions.some((opt) => opt.value === savedSede)
				) {
					setValue('sede', savedSede as Campus, {
						shouldValidate: true,
					});
				}
			} catch (e) {
				console.warn('Error loading saved sede:', e);
			}
		}
		loadSavedSede();
	}, [setValue]);

	const formValues = useWatch({ control });
	const watchedCategory = useWatch({ control, name: 'category' });
	const watchedSubject = useWatch({ control, name: 'subject' });
	const watchedSede = useWatch({ control, name: 'sede' });

	const selectedSubjects = isFault
		? watchedCategory
			? [
					...(FAULT_SUBJECTS[watchedCategory as FaultCategory] ?? []),
					OTHER_SUBJECT_OPTION,
				]
			: undefined
		: watchedCategory
			? SERVICE_SUBJECTS[watchedCategory as ServiceCategory]
			: undefined;

	const selectedCampus =
		localizedCampusOptions.find((opt) => opt.value === watchedSede) || null;
	const selectedDepartmentOption =
		departmentOptions.find((opt) => opt.value === watchedDepartmentId) ||
		null;

	const {
		evidenceImages,
		evidenceError,
		isProcessing,
		pickFromGallery,
		takePhoto,
		removeEvidenceImage,
		clearEvidenceImages,
	} = useEvidenceImages(2);

	const isDirty = useMemo(
		() =>
			isReportFormDirty({
				category: watchedCategory,
				subject: watchedSubject,
				otherSubject,
				description: formValues.description,
				location: formValues.location,
				evidenceCount: evidenceImages.length,
				impact: formValues.impact,
				defaultImpact: ImpactLevel.LOW,
			}),
		[
			watchedCategory,
			watchedSubject,
			otherSubject,
			formValues.description,
			formValues.location,
			formValues.impact,
			evidenceImages.length,
		],
	);

	useEffect(() => {
		type BeforeRemoveEvent = {
			preventDefault: () => void;
			data: { action: Parameters<typeof navigation.dispatch>[0] };
		};
		const addListener = navigation.addListener as unknown as (
			type: 'beforeRemove',
			callback: (event: BeforeRemoveEvent) => void,
		) => () => void;

		const unsubscribe = addListener('beforeRemove', (event) => {
			if (!isDirty || isSubmittingSuccessRef.current) return;
			event.preventDefault();
			Alert.alert(
				t('reports.new.unsavedTitle'),
				t('reports.new.unsavedMessage'),
				[
					{ text: t('reports.new.keepEditing'), style: 'cancel' },
					{
						text: t('reports.new.discardChanges'),
						style: 'destructive',
						onPress: () => navigation.dispatch(event.data.action),
					},
				],
			);
		});
		return unsubscribe;
	}, [navigation, isDirty, t]);

	const missingFields = useMemo(() => {
		const missing = new Set<string>();
		const result = CreateReportSchema.safeParse(formValues);
		if (!result.success) {
			result.error.issues.forEach((issue) => {
				const key = String(issue.path[0] ?? '');
				if (key) missing.add(key);
			});
		}
		if (
			isOtherSubject(watchedSubject, isFault) &&
			!otherSubject.trim()
		) {
			missing.add('subject');
		}
		return Array.from(missing);
	}, [formValues, watchedSubject, otherSubject, isFault]);

	const clearSubmitFeedback = () => {
		if (submitError) setSubmitError(null);
	};

	const onInvalid = (invalidErrors: FieldErrors<CreateReportFormValues>) => {
		setHasAttemptedSubmit(true);
		clearSubmitFeedback();

		if (isOtherSubject(watchedSubject, isFault) && !otherSubject.trim()) {
			setOtherSubjectError(
				isFault
					? t('reports.new.otherFaultError')
					: t('reports.new.otherServiceError'),
			);
		}

		if (invalidErrors.category || invalidErrors.subject) {
			scrollViewRef.current?.scrollTo({ y: 0, animated: true });
		} else if (
			isOtherSubject(watchedSubject, isFault) &&
			!otherSubject.trim()
		) {
			otherSubjectInputRef.current?.focus();
		} else if (invalidErrors.description) {
			descriptionInputRef.current?.focus();
		} else if (invalidErrors.location) {
			locationInputRef.current?.focus();
		} else {
			scrollViewRef.current?.scrollTo({ y: 0, animated: true });
		}
	};

	const onSubmit = (values: CreateReportFormValues) => {
		setHasAttemptedSubmit(true);
		setSubmitError(null);

		if (isOtherSubject(values.subject, isFault) && !otherSubject.trim()) {
			setOtherSubjectError(
				isFault
					? t('reports.new.otherFaultError')
					: t('reports.new.otherServiceError'),
			);
			otherSubjectInputRef.current?.focus();
			return;
		}
		setOtherSubjectError(null);

		if (!values.category) return;
		const finalSubject = isOtherSubject(values.subject, isFault)
			? otherSubject.trim()
			: values.subject;

		const payload: Omit<ApiCreateReportRequest, 'evidenceIds'> = isFault
			? {
					type: ReportType.FAULT,
					category: values.category,
					subject: finalSubject,
					sede: values.sede,
					location: values.location,
					description: (values.description ?? '').trim(),
					impact: values.impact,
					...(values.departmentId
						? { departmentId: values.departmentId }
						: {}),
				}
			: {
					type: ReportType.SERVICE_REQUEST,
					category: values.category,
					subject: finalSubject,
					sede: values.sede,
					location: values.location,
					description: (values.description ?? '').trim(),
					...(values.departmentId
						? { departmentId: values.departmentId }
						: {}),
				};

		createReportMutation.mutate(
			{
				data: payload,
				evidenceUris: isFault ? evidenceImages : [],
				uploadedEvidenceIds: uploadedEvidenceIdsRef.current,
			},
			{
				onSuccess: (response) => {
					isSubmittingSuccessRef.current = true;
					uploadedEvidenceIdsRef.current.clear();
					const currentSede = values.sede;
					const currentDepartmentId = values.departmentId;
					reset({
						type: reportType,
						category: undefined,
						subject: '',
						sede: currentSede,
						location: '',
						description: '',
						evidenceUrls: [],
						impact: ImpactLevel.LOW,
						departmentId: currentDepartmentId,
					});
					setOtherSubject('');
					setOtherSubjectError(null);
					setHasAttemptedSubmit(false);
					clearEvidenceImages();

					router.push(`/reports/${response.id}`);
				},
				onError: (err) => {
					setSubmitError(getReportSubmitErrorMessage(err, isFault));
				},
			},
		);
	};

	const typeConfigEntries = (
		Object.entries(
			isFault ? FAULT_CATEGORY_CONFIG : SERVICE_CATEGORY_CONFIG,
		) as [
			ReportCategory,
			(
				| (typeof FAULT_CATEGORY_CONFIG)[FaultCategory]
				| (typeof SERVICE_CATEGORY_CONFIG)[ServiceCategory]
			),
		][]
	)
		.filter(([key]) => !isFault || key !== FaultCategory.OTHER)
		.map(([key, config]) => ({ key, config }));

	const typeOptionsRows: (typeof typeConfigEntries)[] = [];
	for (let i = 0; i < typeConfigEntries.length; i += 2) {
		typeOptionsRows.push(typeConfigEntries.slice(i, i + 2));
	}

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<KeyboardAvoidingView>
			<ScrollView
				ref={scrollViewRef}
				className="flex-1"
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={[
					screenStyles.screen,
					styles.screenContent,
				]}
				showsVerticalScrollIndicator={false}
			>
				<ImageBackground
					source={
						isFault
							? require('@/assets/images/header-new-fault.webp')
							: require('@/assets/images/header-new-service.webp')
					}
					style={styles.headerImage}
				>
					<LinearGradient
						colors={['transparent', 'rgba(0, 0, 0, 1)']}
						style={styles.headerGradient}
					>
						<View style={styles.headerTitleContainer}>
							<StyledText
								variant="super"
								style={styles.headerTitle}
							>
								{isFault
									? t('reports.new.faultHeader')
									: t('reports.new.serviceHeader')}
							</StyledText>
						</View>
					</LinearGradient>
				</ImageBackground>

				<SectionTitle
					title={
						isFault
							? t('reports.new.whatHappened')
							: t('reports.new.whatNeeded')
					}
					indicatorClassName={
						isFault ? 'bg-brutalist-purple' : 'bg-brutalist-teal'
					}
				/>

				<View style={[sharedStyles.card, styles.card]}>
					<View style={styles.labelRow}>
						<StyledText variant="labelBold">
							{isFault
								? t('reports.new.faultType')
								: t('reports.new.serviceType')}
						</StyledText>
						<StyledText variant="labelBold" style={styles.required}>
							*
						</StyledText>
					</View>

					<Controller
						control={control}
						name="category"
						render={({ field: { value, onChange } }) => (
							<View style={styles.typeOptionsGrid}>
								{typeOptionsRows.map((row, rowIndex) => (
									<View
										key={rowIndex}
										style={styles.typeOptionsRow}
									>
										{row.map(({ key, config }) => {
											const isSelected = value === key;

											return (
												<Box
													borderRadius={12}
													shadowOffset={0.5}
													key={key}
													className="flex-1"
													contentStyle={[
														styles.typeOptionContent,
														isSelected && {
															backgroundColor:
																config.color,
														},
													]}
													onPress={() => {
														onChange(key);
														setValue(
															'subject',
															'',
															{
																shouldValidate: false,
																shouldTouch: false,
															},
														);
														setOtherSubject('');
													}}
												>
													<Ionicons
														name={config.icon}
														size={24}
														color={
															isSelected
																? config.textColor
																: colors.onSurface
														}
													/>
													<StyledText
														variant="captionBold"
														style={{
															color: isSelected
																? config.textColor
																: colors.onSurface,
														}}
													>
														{getLocalizedCategoryLabel(
															key,
															locale,
														)}
													</StyledText>
												</Box>
											);
										})}
										{row.length === 1 && (
											<View
												style={styles.typeOptionSpacer}
											/>
										)}
									</View>
								))}
							</View>
						)}
					/>
					{errors.category && (
						<StyledText style={styles.formError}>
							{errors.category.message}
						</StyledText>
					)}

					{selectedSubjects && (
						<View>
							<View style={styles.labelRow}>
								<StyledText variant="labelBold">
									{t('reports.new.subjectLabel')}
								</StyledText>
								<StyledText
									variant="labelBold"
									style={styles.required}
								>
									*
								</StyledText>
							</View>

							<Controller
								control={control}
								name="subject"
								render={({ field: { value, onChange } }) => (
									<View style={styles.subcategoryList}>
										{selectedSubjects.map((sub) => {
											const isSelected = value === sub;

											return (
												<Pressable
													key={sub}
													style={
														styles.subcategoryItem
													}
													onPress={() => {
														haptics.light();
														onChange(sub);
														if (
															!isOtherSubject(
																sub,
																isFault,
															)
														) {
															setOtherSubject(
																'',
															);
														}
													}}
												>
													<Ionicons
														name={
															isSelected
																? 'radio-button-on'
																: 'radio-button-off'
														}
														size={22}
														color={
															isSelected
																? brand.primary
																: colors.onSurface
														}
													/>
													<StyledText
														variant="body"
														className={
															isSelected
																? 'font-sans-bold'
																: undefined
														}
													>
														{sub}
													</StyledText>
												</Pressable>
											);
										})}
									</View>
								)}
							/>
							{errors.subject && (
								<StyledText style={styles.formError}>
									{errors.subject.message}
								</StyledText>
							)}

							{isOtherSubject(
								watchedSubject,
								isFault,
							) && (
								<View style={styles.customInputContainer}>
									<Input hasError={!!otherSubjectError}>
										<Input.Label required>
											{isFault
												? t('reports.new.specifyFault')
												: t(
														'reports.new.specifyService',
													)}
										</Input.Label>
										<Input.Container>
											<Input.Icon name="create-outline" />
											<Input.Field
												ref={otherSubjectInputRef}
												placeholder={
													isFault
														? t(
																'reports.new.otherFaultPlaceholder',
															)
														: t(
																'reports.new.otherServicePlaceholder',
															)
												}
												value={otherSubject}
												onChangeText={(text) => {
													clearSubmitFeedback();
													if (otherSubjectError) {
														setOtherSubjectError(null);
													}
													setOtherSubject(text);
												}}
											/>
										</Input.Container>
										{otherSubjectError && (
											<Input.Error>
												{otherSubjectError}
											</Input.Error>
										)}
									</Input>
								</View>
							)}
						</View>
					)}

					<Controller
						control={control}
						name="description"
						render={({
							field: { value, onChange, onBlur },
							fieldState: { error },
						}) => (
							<Input hasError={!!error}>
								<Input.Label required>
									{t('reports.new.detailsLabel')}
								</Input.Label>
								<Input.Container>
									<Input.Icon name="chatbubble-ellipses-outline" />
									<Input.Field
										ref={descriptionInputRef}
										placeholder={
											isFault
												? t(
														'reports.new.detailsFaultPlaceholder',
													)
												: t(
														'reports.new.detailsServicePlaceholder',
													)
										}
										value={value}
										onChangeText={(text) => {
											clearSubmitFeedback();
											onChange(text);
										}}
										onBlur={onBlur}
										multiline
										numberOfLines={4}
										textAlignVertical="top"
										style={styles.descriptionInput}
									/>
								</Input.Container>
								{error && (
									<Input.Error>{error.message}</Input.Error>
								)}
							</Input>
						)}
					/>
				</View>

				<SectionTitle
					title={t('reports.new.whereTitle')}
					indicatorClassName="bg-brutalist-cyan"
				/>

				<View
					style={[sharedStyles.card, styles.card, styles.whereCard]}
				>
					{user?.role === Role.DEPARTMENT_HEAD && isDepartmentsError && (
						<ErrorState
							compact
							title={t('reports.new.departmentsErrorTitle')}
							description={t('reports.new.departmentsErrorDesc')}
							onRetry={() => {
								void refetchDepartments();
							}}
						/>
					)}

					{isMultiDepartmentHead && (
						<Controller
							control={control}
							name="departmentId"
							render={({ field: { onChange }, fieldState: { error } }) => (
								<Select
									label={t('reports.new.departmentLabel')}
									required
									placeholder={t(
										'reports.new.departmentPlaceholder',
									)}
									value={selectedDepartmentOption}
									options={departmentOptions}
									onChange={(opt) =>
										onChange(opt ? opt.value : undefined)
									}
									error={error?.message}
								/>
							)}
						/>
					)}

					<Controller
						control={control}
						name="sede"
						render={({
							field: { value, onChange },
							fieldState: { error },
						}) => (
							<Select
								label={t('reports.new.campusLabel')}
								required
								placeholder={t('reports.new.campusPlaceholder')}
								value={selectedCampus}
								options={localizedCampusOptions}
								onChange={(opt) => {
									const val = opt ? opt.value : undefined;
									onChange(val);
									if (val) {
										SecureStore.setItemAsync(
											LAST_SEDE_KEY,
											val,
										).catch((e) =>
											console.warn(
												'Error saving last_selected_sede:',
												e,
											),
										);
									}
								}}
								error={error?.message}
							/>
						)}
					/>

					<Controller
						control={control}
						name="location"
						render={({
							field: { value, onChange, onBlur },
							fieldState: { error },
						}) => (
							<Input hasError={!!error}>
								<Input.Label required>
									{isFault
										? t('reports.new.locationFaultLabel')
										: t('reports.new.locationServiceLabel')}
								</Input.Label>
								<Input.Container>
									<Input.Icon name="location-outline" />
									<Input.Field
										ref={locationInputRef}
										placeholder={
											isFault
												? t(
														'reports.new.locationFaultPlaceholder',
													)
												: t(
														'reports.new.locationServicePlaceholder',
													)
										}
										value={value}
										onChangeText={(text) => {
											clearSubmitFeedback();
											onChange(text);
										}}
										onBlur={onBlur}
									/>
								</Input.Container>
								{error && (
									<Input.Error>{error.message}</Input.Error>
								)}
							</Input>
						)}
					/>
				</View>

				{isFault && (
					<>
						<SectionTitle
							title={t('reports.new.evidenceTitle')}
							subtitle={t('reports.new.evidenceSubtitle')}
							indicatorClassName="bg-brutalist-orange"
						/>

						<View style={[sharedStyles.card, styles.card]}>
							<Pressable
								onPress={() => {
									haptics.light();
									setIsImageSheetOpen(true);
								}}
								disabled={
									evidenceImages.length >= 2 || isProcessing
								}
								style={[
									styles.evidenceAdd,
									evidenceImages.length >= 2
										? styles.evidenceAddSolid
										: styles.evidenceAddDashed,
								]}
							>
								<Ionicons
									name="camera-outline"
									size={36}
									color={colors.onSurface}
								/>
								<StyledText
									variant="bodyBold"
									style={styles.evidenceAddTitle}
								>
									{isProcessing
										? t('reports.new.processingPhoto')
										: evidenceImages.length >= 2
											? t('reports.new.limitReached')
											: t('reports.new.addPhotos')}
								</StyledText>
								<StyledText
									variant="caption"
									muted
									style={styles.evidenceAddHint}
								>
									{t('reports.new.maxTwo')}
								</StyledText>
							</Pressable>

							<BottomSheet
								isOpen={isImageSheetOpen}
								onClose={() => setIsImageSheetOpen(false)}
								title={t('reports.new.selectEvidenceTitle')}
							>
								<View style={styles.bottomSheetActions}>
									<Button
										variant="primary"
										onPress={() => {
											setIsImageSheetOpen(false);
											takePhoto();
										}}
									>
										<Button.Icon>
											<Ionicons
												name="camera-outline"
												size={22}
												color="white"
											/>
										</Button.Icon>
										<Button.Text className="uppercase">
											{t('reports.new.takePhoto')}
										</Button.Text>
									</Button>

									<Button
										variant="nothing"
										onPress={() => {
											setIsImageSheetOpen(false);
											pickFromGallery();
										}}
									>
										<Button.Icon>
											<Ionicons
												name="images-outline"
												size={22}
												color={colors.onSurface}
											/>
										</Button.Icon>
										<Button.Text className="uppercase">
											{t('reports.new.chooseGallery')}
										</Button.Text>
									</Button>
								</View>
							</BottomSheet>

							{evidenceError ? (
								<StyledText
									accessibilityRole="alert"
									style={styles.formError}
								>
									{evidenceError}
								</StyledText>
							) : null}

							{evidenceImages.length > 0 && (
								<View style={styles.evidenceRow}>
									{evidenceImages.map((imageUri, index) => (
										<View
											key={imageUri}
											style={styles.evidenceThumbnail}
										>
											<Pressable
												accessibilityRole="button"
												accessibilityLabel={t(
													'reports.new.enlargeEvidenceA11y',
													{ index: index + 1 },
												)}
												style={styles.evidenceThumbnail}
												onPress={() => {
													haptics.light();
													setPreviewUri(imageUri);
												}}
											>
												<Image
													source={{ uri: imageUri }}
													style={styles.evidenceImage}
													resizeMode="cover"
												/>
											</Pressable>
											<Pressable
												accessibilityRole="button"
												accessibilityLabel={t(
													'reports.new.removeEvidenceA11y',
													{ index: index + 1 },
												)}
												onPress={() => {
													haptics.light();
													uploadedEvidenceIdsRef.current.delete(
														imageUri,
													);
													removeEvidenceImage(
														imageUri,
													);
												}}
												style={styles.evidenceRemoveBtn}
											>
												<Ionicons
													name="close"
													size={16}
													color="white"
												/>
											</Pressable>
										</View>
									))}
								</View>
							)}

							<EvidencePreviewModal
								source={previewUri ? { uri: previewUri } : undefined}
								onClose={() => setPreviewUri(null)}
							/>
						</View>

						<SectionTitle
							title={t('reports.new.impactSectionTitle')}
							subtitle={t('reports.new.impactSectionSubtitle')}
							indicatorClassName="bg-brutalist-pink"
						/>

						<View style={[sharedStyles.card, styles.card]}>
							<View style={styles.labelRow}>
								<StyledText variant="labelBold">
									{t('reports.new.impactLabel')}
								</StyledText>
								<StyledText
									variant="h2"
									style={styles.required}
								>
									*
								</StyledText>
							</View>

							<Controller
								control={control}
								name="impact"
								render={({ field: { value, onChange } }) => (
									<View style={styles.subcategoryList}>
										{impactOptions.map((impact) => {
											const isSelected =
												value === impact.value;
											const impactColor =
												IMPACT_COLORS[
													impact.value as ImpactLevel
												];

											return (
												<Pressable
													key={impact.value}
													onPress={() => {
														haptics.light();
														onChange(impact.value);
													}}
													style={styles.impactShadow}
												>
													<View
														style={[
															styles.impactSurface,
															isSelected && {
																borderColor:
																	impactColor,
															},
														]}
													>
														<View
															style={[
																styles.impactDot,
																{
																	backgroundColor:
																		impactColor,
																},
															]}
														/>
														<View
															style={
																styles.impactInfo
															}
														>
															<StyledText variant="labelBold">
																{getImpactLabel(
																	impact.value as ImpactLevel,
																	locale,
																)}
															</StyledText>
															<StyledText
																variant="caption"
																muted
																style={
																	styles.impactDescription
																}
															>
																{t(
																	IMPACT_DESC_KEYS[
																		impact.value as ImpactLevel
																	],
																)}
															</StyledText>
														</View>
														{isSelected && (
															<View
																style={[
																	styles.impactCheck,
																	{
																		backgroundColor:
																			impactColor,
																	},
																]}
															>
																<Ionicons
																	name="checkmark"
																	size={18}
																	color="white"
																/>
															</View>
														)}
													</View>
												</Pressable>
											);
										})}
									</View>
								)}
							/>
							{errors.impact && (
								<StyledText style={styles.formError}>
									{errors.impact.message}
								</StyledText>
							)}
						</View>
					</>
				)}

				{hasAttemptedSubmit && missingFields.length > 0 && (
					<View
						accessibilityRole="alert"
						style={[sharedStyles.card, { gap: spacing.sp3 }]}
					>
						<View style={styles.missingHeader}>
							<StyledText variant="bodyBold">
								{t('reports.new.missingFieldsTitle')}
							</StyledText>
						</View>
						<View style={styles.missingList}>
							{missingFields.map((key) => (
								<View key={key} style={styles.missingItem}>
									<Ionicons
										name="close-circle"
										size={18}
										color={brand.brutalistRed}
									/>
									<StyledText variant="bodyMedium">
										{fieldLabels[key] ?? key}
									</StyledText>
								</View>
							))}
						</View>
					</View>
				)}

				{submitError ? (
					<View
						accessibilityRole="alert"
						accessibilityLiveRegion="assertive"
						style={styles.submitErrorBanner}
					>
						<Ionicons
							name="alert-circle-outline"
							size={20}
							color={brand.danger}
						/>
						<StyledText
							variant="labelBold"
							style={styles.submitErrorText}
						>
							{submitError}
						</StyledText>
					</View>
				) : null}

				<View style={styles.submitContainer}>
					<Button
						variant="primary"
						onPress={handleSubmit(onSubmit, onInvalid)}
						disabled={
							createReportMutation.isPending || isProcessing
						}
					>
						{createReportMutation.isPending ? (
							<Button.Spinner />
						) : (
							<>
								<Button.Icon>
									<Ionicons
										name="send-outline"
										size={22}
										color="white"
									/>
								</Button.Icon>
								<Button.Text className="uppercase">
									{t('reports.new.submit')}
								</Button.Text>
							</>
						)}
					</Button>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		screenContent: {
			flexGrow: 1,
		},
		headerImage: {
			height: 160,
			overflow: 'hidden',
			borderRadius: rounded.rnd3xl,
		},
		headerGradient: {
			flex: 1,
			justifyContent: 'flex-end',
			padding: spacing.sp4,
		},
		headerTitleContainer: {
			alignItems: 'center',
		},
		headerTitle: {
			fontSize: fontSizes.fz4xl.size,
			lineHeight: fontSizes.fz4xl.lineHeight,
			color: '#FFFFFF',
			textAlign: 'center',
		},
		card: {
			gap: spacing.sp4,
		},
		labelRow: {
			flexDirection: 'row',
			alignItems: 'center',
		},
		required: {
			color: brand.brutalistRed,
		},
		typeOptionsGrid: {
			gap: spacing.sp2,
		},
		typeOptionsRow: {
			flexDirection: 'row',
			gap: spacing.sp2,
		},
		typeOptionContent: {
			width: '100%',
			flexDirection: 'column',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp1,
			padding: spacing.sp3,
			backgroundColor: colors.surfaceContainerHigh,
		},
		typeOptionSpacer: {
			flex: 1,
		},
		subcategoryList: {
			gap: spacing.sp3,
		},
		subcategoryItem: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp3,
		},
		customInputContainer: {
			marginTop: spacing.sp4,
		},
		formError: {
			color: brand.brutalistRed,
			fontWeight: '700',
			fontSize: 14,
			marginTop: spacing.sp1,
		},
		descriptionInput: {
			height: 128,
			paddingTop: spacing.sp3,
		},
		whereCard: {
			zIndex: 50,
		},
		evidenceAdd: {
			alignItems: 'center',
			justifyContent: 'center',
			paddingVertical: 48,
			paddingHorizontal: spacing.sp4,
			borderRadius: 16,
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainer,
		},
		evidenceAddDashed: {
			borderStyle: 'dashed',
		},
		evidenceAddSolid: {
			borderStyle: 'solid',
		},
		evidenceAddTitle: {
			marginTop: spacing.sp3,
			textAlign: 'center',
		},
		evidenceAddHint: {
			marginTop: spacing.sp1,
			textAlign: 'center',
		},
		bottomSheetActions: {
			gap: spacing.sp3,
			paddingVertical: spacing.sp2,
		},
		evidenceRow: {
			flexDirection: 'row',
			gap: spacing.sp3,
			marginTop: spacing.sp4,
		},
		evidenceThumbnail: {
			width: 112,
			height: 112,
			borderRadius: 16,
			overflow: 'hidden',
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: '#FFFFFF',
		},
		evidenceImage: {
			width: '100%',
			height: '100%',
		},
		evidenceRemoveBtn: {
			position: 'absolute',
			top: spacing.sp1,
			right: spacing.sp1,
			borderRadius: 999,
			backgroundColor: 'rgba(0, 0, 0, 0.7)',
			padding: spacing.sp1,
		},
		impactShadow: {
			borderRadius: 16,
			backgroundColor: colors.shadow,
		},
		impactSurface: {
			borderRadius: 16,
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainer,
			flexDirection: 'row',
			alignItems: 'center',
			padding: spacing.sp4,
			transform: [{ translateX: -2 }, { translateY: -2 }],
		},
		impactDot: {
			width: 16,
			height: 16,
			borderRadius: 8,
			marginRight: spacing.sp4,
		},
		impactInfo: {
			flex: 1,
		},
		impactDescription: {
			marginTop: spacing.sp1,
		},
		impactCheck: {
			width: 28,
			height: 28,
			borderRadius: 14,
			alignItems: 'center',
			justifyContent: 'center',
			marginLeft: spacing.sp3,
		},
		missingHeader: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1_5,
		},
		missingList: {
			gap: spacing.sp2,
		},
		missingItem: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
		},
		submitErrorBanner: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
			padding: spacing.sp3,
			borderRadius: rounded.lg,
			borderWidth: 2,
			borderColor: brand.danger,
			backgroundColor: 'rgba(255, 107, 107, 0.12)',
		},
		submitErrorText: {
			flex: 1,
			color: brand.danger,
		},
		submitContainer: {
			alignItems: 'flex-end',
			marginTop: spacing.sp4,
			marginBottom: 32,
		},
	});
