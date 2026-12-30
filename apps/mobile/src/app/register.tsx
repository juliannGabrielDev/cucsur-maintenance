import { ActionText } from '@/components/common/action-text';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/common/button';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Checkbox } from '@/components/forms/checkbox';
import { Input } from '@/components/forms/input';
import { PasswordInput } from '@/components/forms/password-input';
import { Select } from '@/components/forms/select';
import { DotBackground } from '@/components/ui/dot-background';
import { brand } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useThemeColors } from '@/hooks/use-theme';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { credentialsSchema, identitySchema } from '@/schemas/auth.zod';
import { api } from '@/services/api';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import { getRoleLabel, getSpecialtyLabel } from '@/utils/labels';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
	Keyboard,
	Pressable,
	ScrollView,
	StyleSheet,
	useWindowDimensions,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import {
	registrationAffiliation,
	registrationSteps,
	type RegistrationMethod,
} from '@/utils/registration';

type Invitation = { role: Role; departmentName: string | null };
type Step = 'identity' | 'affiliation' | 'password' | 'sent' | 'resend';
const schema = z.intersection(identitySchema, credentialsSchema);
type Form = z.infer<typeof schema>;

function errorText(error: unknown) {
	if (!isAxiosError(error)) return;
	const message = error.response?.data?.message;
	return Array.isArray(message)
		? message.join(' ')
		: typeof message === 'string'
			? message
			: undefined;
}

export default function RegisterScreen() {
	const insets = useSafeAreaInsets();
	const { colors } = useThemeColors();
	const { t, locale } = useT();
	const { width, height } = useWindowDimensions();
	const gutter = width < 360 ? 16 : 20;
	const { resend } = useLocalSearchParams<{ resend?: string }>();
	const [step, setStep] = useState<Step>(resend === '1' ? 'resend' : 'identity');
	const [method, setMethod] = useState<RegistrationMethod>('public');
	const [departmentId, setDepartmentId] = useState('');
	const [code, setCode] = useState('');
	const [specialties, setSpecialties] = useState<TechnicianSpecialty[]>([]);
	const [error, setError] = useState('');
	const [email, setEmail] = useState('');
	const { control, trigger, handleSubmit, getValues, reset } = useForm<Form>({
		resolver: zodResolver(schema),
		defaultValues: {
			name: '',
			email: '',
			password: '',
			confirmPassword: '',
		},
	});
	const departments = useQuery({
		queryKey: ['public-departments'],
		enabled: step === 'affiliation' && method === 'public',
		queryFn: async () =>
			(await api.get<{ id: string; name: string }[]>('/departments/public/list')).data.map(
				({ id, name }) => ({ value: id, label: name }),
			),
		meta: { errorMessage: t('register.errorDepartments') },
	});
	const invitation = useMutation({
		mutationFn: async () =>
			(
				await api.post<Invitation>('/auth/validate-code', {
					code: code.trim(),
				})
			).data,
		meta: { errorMessage: t('register.errorValidateCode') },
		gcTime: 0,
	});
	const staff = method === 'staff';
	const steps = registrationSteps(method);
	const progress = steps.findIndex((item) => item === step) + 1;
	const technician = staff && invitation.data?.role === Role.TECHNICIAN;
	const registration = useMutation({
		mutationFn: async ({ name, email, password }: Form) => {
			const affiliation = registrationAffiliation(
				method,
				departmentId,
				code,
				technician,
				specialties,
			);
			await api.post('/auth/register', {
				name,
				email,
				password,
				...affiliation,
			});
		},
		meta: { errorMessage: t('register.errorRegister') },
		gcTime: 0,
	});
	const resendLink = useMutation({
		mutationFn: async (email: string) => {
			await api.post('/auth/resend-verification', { email });
		},
		meta: { errorMessage: t('register.errorResend') },
		gcTime: 0,
	});
	const busy = invitation.isPending || registration.isPending || resendLink.isPending;
	function go(next: Step) {
		Keyboard.dismiss();
		setError('');
		setStep(next);
	}
	function changeCode(value: string) {
		setCode(value);
		setSpecialties([]);
		invitation.reset();
		setError('');
	}
	function login() {
		router.dismissTo('/auth');
	}
	const submit = handleSubmit((values) => {
		registration.mutate(values, {
			onSuccess: () => {
				setEmail(values.email);
				reset();
				registration.reset();
				changeCode('');
				go('sent');
			},
			onError: (err) => {
				setError(errorText(err) ?? t('register.errorFallback'));
				registration.reset();
			},
		});
	});
	async function advance() {
		if (busy) return;
		setError('');
		if (step === 'identity') {
			if (await trigger(['name', 'email'])) go(steps[progress]);
		} else if (step === 'affiliation') {
			if (method !== 'public' && !code.trim())
				return setError(t('register.errorEmptyCode'));
			if (method === 'staff' && !invitation.data) {
				invitation.mutate(undefined, {
					onSuccess: ({ role }) => {
						if (role !== Role.TECHNICIAN) go('identity');
					},
					onError: (err) =>
						setError(
							errorText(err) ?? t('register.errorCheckCode'),
						),
				});
				return;
			}
			if (technician && !specialties.length)
				return setError(t('register.errorSelectSpecialty'));
			go(steps[progress]);
		} else if (step === 'password') {
			await submit();
		} else if (step === 'resend') {
			if (!(await trigger('email'))) return;
			const address = getValues('email').trim().toLowerCase();
			resendLink.mutate(address, {
				onSuccess: () => {
					setEmail(address);
					go('sent');
				},
			});
		} else login();
	}
	const titles = {
		identity: t('register.titleIdentity'),
		affiliation:
			method === 'staff'
				? t('register.titleAffiliationStaff')
				: t('register.titleAffiliationMember'),
		password: t('register.titlePassword'),
		sent: t('register.titleSent'),
		resend: t('register.titleResend'),
	};

	function switchMethod(next: RegistrationMethod) {
		setMethod(next);
		setDepartmentId('');
		changeCode('');
	}
	const action = {
		identity: t('common.next'),
		affiliation:
			method === 'public' && !departmentId
				? t('common.skip')
				: method === 'staff' && !invitation.data
					? t('register.validateCode')
					: t('common.next'),
		password: t('register.createAccount'),
		sent: t('auth.signIn'),
		resend: t('register.resendButton'),
	}[step];

	function toggleSpecialty(item: TechnicianSpecialty, checked: boolean) {
		setError('');
		setSpecialties((prev) => (checked ? [...prev, item] : prev.filter((s) => s !== item)));
	}

	const compact = height < 730 || (step === 'affiliation' && technician);
	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<KeyboardAvoidingView>
				<ScrollView
					key={step + (staff ? '-staff' : '-member')}
					style={styles.scroll}
					keyboardShouldPersistTaps="handled"
					contentContainerStyle={[
						styles.content,
						{
							paddingTop: insets.top + 16,
							paddingBottom: insets.bottom + 12,
							paddingLeft: insets.left + gutter,
							paddingRight: insets.right + gutter,
						},
					]}
				>
					<View style={[styles.brand, compact && styles.compact]}>
						<Image
							source={require('@/assets/images/logo.png')}
							style={compact ? styles.smallLogo : styles.logo}
						/>
						<View style={styles.wordmark}>
							<StyledText
								variant="super"
								style={{
									fontSize: compact ? 28 : 44,
									lineHeight: compact ? 34 : 52,
								}}
							>
								{t('common.appName')}
							</StyledText>
							<StyledText
								variant={compact ? 'captionSemiBold' : 'bodyBold'}
								muted
								style={styles.center}
							>
								{t('common.appSubtitle')}
							</StyledText>
						</View>
					</View>
					<View
						className="card"
						style={[styles.form, { padding: width < 360 ? 16 : 22 }]}
					>
						{progress > 0 && (
							<View style={styles.progress}>
								<View style={styles.heading}>
									<StyledText variant="h1">
										{staff
											? t('register.staffHeading')
											: t('register.memberHeading')}
									</StyledText>
									<StyledText variant="label" muted>
										{t('register.stepProgress', {
											step: progress,
											total: 3,
										})}
									</StyledText>
								</View>
								<View style={styles.track}>
									{[1, 2, 3].map((n) => (
										<View
											key={n}
											style={[
												styles.segment,
												{
													backgroundColor:
														n <= progress
															? brand.brutalistGreen
															: colors.surfaceContainerHighest,
												},
											]}
										/>
									))}
								</View>
							</View>
						)}
						<StyledText variant={progress ? 'h3' : 'h1'} style={styles.title}>
							{titles[step]}
						</StyledText>
						{staff &&
							(step === 'identity' || step === 'affiliation') &&
							invitation.data && (
								<StyledText
									variant="bodyBold"
									style={styles.title}
									accessibilityLiveRegion="polite"
								>
									{t('register.validatedCode', {
										details: [
											getRoleLabel(
												invitation.data.role,
												locale,
											),
											invitation.data.departmentName,
										]
											.filter(Boolean)
											.join(' · '),
									})}
								</StyledText>
							)}
						{(step === 'identity' || step === 'resend') &&
							(['name', 'email'] as const).map((name) => {
								if (step === 'resend' && name === 'name') return null;
								const mail = name === 'email';
								return (
									<Controller
										key={name}
										control={control}
										name={name}
										render={({ field, fieldState }) => (
											<Input hasError={!!fieldState.error}>
												<Input.Label required>
													{mail
														? t(
																'register.institutionalEmailLabel',
															)
														: t(
																'register.fullNameLabel',
															)}
												</Input.Label>
												<Input.Container>
													<Input.Icon
														name={
															mail ? 'mail-outline' : 'person-outline'
														}
													/>
													<Input.Field
														value={field.value}
														onChangeText={field.onChange}
														onBlur={field.onBlur}
														editable={!busy}
														autoComplete={mail ? 'email' : 'name'}
														autoCorrect={false}
														autoCapitalize={mail ? 'none' : 'words'}
														keyboardType={
															mail ? 'email-address' : 'default'
														}
														placeholder={
															mail
																? t(
																		'register.institutionalEmailPlaceholder',
																	)
																: t(
																		'register.fullNamePlaceholder',
																	)
														}
													/>
												</Input.Container>
												<Input.Error>
													{fieldState.error?.message}
												</Input.Error>
											</Input>
										)}
									/>
								);
							})}
						{step === 'affiliation' && (
							<>
								{staff && !invitation.data && (
									<StyledText muted style={styles.title}>
										{t('register.staffInstructions')}
									</StyledText>
								)}
								{method !== 'staff' && (
									<View className="mb-5 gap-3">
										<StyledText muted>
											{t('register.memberOptionalHint')}
										</StyledText>
										<Checkbox
											label={t('register.hasPrivateCode')}
											checked={method === 'private'}
											onChange={(checked) =>
												switchMethod(checked ? 'private' : 'public')
											}
										/>
									</View>
								)}
								{method === 'public' ? (
									departments.isPending ? (
										<Skeleton height={56} />
									) : departments.data?.length ? (
										<Select
											placeholder={t(
												'register.noDepartment',
											)}
											options={[
												{
													label: t(
														'register.noDepartment',
													),
													value: '',
												},
												...departments.data,
											]}
											value={
												departments.data.find(
													(o) => o.value === departmentId,
												) ?? null
											}
											onChange={(option) => {
												setDepartmentId(option?.value ?? '');
												setError('');
											}}
										/>
									) : (
										<Pressable
											accessibilityRole="button"
											style={styles.invitation}
											onPress={() => departments.refetch()}
										>
											<ActionText>
												{t(
													'register.reloadDepartments',
												)}
											</ActionText>
										</Pressable>
									)
								) : (
									<Input>
										<Input.Label required>
											{method === 'staff'
												? t('register.staffCodeLabel')
												: t(
														'register.privateCodeLabel',
													)}
										</Input.Label>
										<Input.Container>
											<Input.Icon name="key-outline" />
											<Input.Field
												editable={!busy}
												value={code}
												onChangeText={changeCode}
												autoCorrect={false}
												autoCapitalize="none"
												placeholder={t(
													'register.codePlaceholder',
												)}
											/>
										</Input.Container>
									</Input>
								)}
								{technician && (
									<View className="mt-3 gap-2">
										<StyledText variant="labelBold">
											{t('register.selectSpecialties')}
										</StyledText>
										{Object.values(TechnicianSpecialty).map((item) => (
											<Checkbox
												key={item}
												label={getSpecialtyLabel(
													item,
													locale,
												)}
												checked={specialties.includes(item)}
												onChange={(checked) =>
													toggleSpecialty(item, checked)
												}
											/>
										))}
									</View>
								)}
							</>
						)}
						{step === 'password' && (
							<>
								<StyledText className="mb-4" muted>
									{t('register.passwordHint')}
								</StyledText>
								{(['password', 'confirmPassword'] as const).map((name) => (
									<Controller
										key={name}
										name={name}
										control={control}
										render={({ field, fieldState }) => (
											<PasswordInput
												required
												editable={!busy}
												label={
													name === 'password'
														? t(
																'register.passwordLabel',
															)
														: t(
																'register.confirmPasswordLabel',
															)
												}
												autoComplete="new-password"
												value={field.value}
												onBlur={field.onBlur}
												onChangeText={field.onChange}
												error={fieldState.error?.message}
											/>
										)}
									/>
								))}
							</>
						)}
						{step === 'sent' && (
							<View className="gap-3">
								<StyledText>
									{resend === '1'
										? t('register.sentResendText')
										: t('register.sentDefaultText')}
								</StyledText>
								<StyledText variant="bodyBold">{email}</StyledText>
								<StyledText muted>
									{t('register.sentInstructions')}
								</StyledText>
								<Pressable
									disabled={busy}
									accessibilityRole="button"
									onPress={() => resendLink.mutate(email)}
									className="py-3"
								>
									<ActionText bold>
										{resendLink.isPending
											? t('register.sending')
											: t('register.resendButton')}
									</ActionText>
								</Pressable>
								{resendLink.isSuccess && (
									<StyledText accessibilityLiveRegion="polite" variant="label">
										{t('register.resendSuccess')}
									</StyledText>
								)}
							</View>
						)}
						<Input.Error>{error}</Input.Error>
						<View style={styles.actions}>
							<View style={styles.navigation}>
								{progress > 1 ? (
									<Button
										variant="secondary"
										contentClassName="px-3 py-3"
										disabled={busy}
										accessibilityRole="button"
										accessibilityLabel={t('common.back')}
										onPress={() => go(steps[progress - 2])}
									>
										<Ionicons name="arrow-back" size={21} color="white" />
									</Button>
								) : (
									<View />
								)}
								<Button
									disabled={busy}
									onPress={advance}
									accessibilityRole="button"
									accessibilityLabel={action}
									contentClassName="py-3 px-4"
								>
									{busy && <Button.Spinner size={18} />}
									<Button.Text>{action}</Button.Text>
									{!busy && progress > 0 && progress < 3 && (
										<Ionicons name="arrow-forward" size={20} color="white" />
									)}
								</Button>
							</View>
							{(step === 'identity' || step === 'affiliation') && (
								<Pressable
									style={styles.invitation}
									accessibilityRole="link"
									disabled={busy}
									onPress={() => {
										const next = staff ? 'public' : 'staff';
										switchMethod(next);
										go(registrationSteps(next)[0]);
									}}
								>
									{staff ? (
										<ActionText>
											{t('register.switchToMember')}
										</ActionText>
									) : (
										<ActionText>
											{t('register.switchToStaffPrefix')}
											<StyledText variant="labelBold">
												{t(
													'register.switchToStaffRole1',
												)}
											</StyledText>
											{t('register.switchToStaffMiddle')}
											<StyledText variant="labelBold">
												{t(
													'register.switchToStaffRole2',
												)}
											</StyledText>
										</ActionText>
									)}
								</Pressable>
							)}
						</View>
					</View>
					{step !== 'sent' && (
						<Pressable
							accessibilityRole="link"
							onPress={login}
							disabled={busy}
							style={styles.login}
						>
							<ActionText>
								{t('register.alreadyHaveAccount')}
								<StyledText variant="labelBold">
									{t('register.loginAction')}
								</StyledText>
							</ActionText>
						</Pressable>
					)}
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}

const styles = StyleSheet.create({
	scroll: { flex: 1 },
	content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
	brand: {
		flexGrow: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 24,
		gap: 12,
	},
	compact: { flexDirection: 'row', paddingVertical: 16, flexGrow: 0 },
	logo: { width: 72, height: 72, borderRadius: 18 },
	smallLogo: { width: 48, height: 48, borderRadius: 12 },
	wordmark: { alignItems: 'center', flexShrink: 1 },
	center: { textAlign: 'center' },
	form: { width: '100%', maxWidth: 500 },
	progress: { gap: 12, marginBottom: 20 },
	heading: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'space-between',
		alignItems: 'center',
		gap: 6,
	},
	track: { flexDirection: 'row', gap: 8 },
	segment: { height: 6, flex: 1, borderRadius: 3 },
	title: { marginBottom: 16 },
	actions: { marginTop: 12, gap: 16 },
	navigation: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	invitation: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
	login: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingVertical: 16,
	},
});
