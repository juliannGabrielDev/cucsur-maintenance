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
import { useThemeColors } from '@/hooks/use-theme';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { credentialsSchema, identitySchema } from '@/schemas/auth.zod';
import { api } from '@/services/api';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import { ROLE_LABELS, SPECIALTY_LABELS } from '@/utils/labels';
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
		meta: { errorMessage: 'No se pudieron cargar las áreas.' },
	});
	const invitation = useMutation({
		mutationFn: async () =>
			(
				await api.post<Invitation>('/auth/validate-code', {
					code: code.trim(),
				})
			).data,
		meta: { errorMessage: 'No se pudo validar la invitación.' },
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
		meta: { errorMessage: 'No se pudo completar el registro.' },
		gcTime: 0,
	});
	const resendLink = useMutation({
		mutationFn: async (email: string) => {
			await api.post('/auth/resend-verification', { email });
		},
		meta: { errorMessage: 'No se pudo reenviar el enlace.' },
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
				setError(errorText(err) ?? 'Revisa tus datos e inténtalo de nuevo.');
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
			if (method !== 'public' && !code.trim()) return setError('Escribe tu código.');
			if (method === 'staff' && !invitation.data) {
				invitation.mutate(undefined, {
					onSuccess: ({ role }) => {
						if (role !== Role.TECHNICIAN) go('identity');
					},
					onError: (err) => setError(errorText(err) ?? 'Revisa el código de invitación.'),
				});
				return;
			}
			if (technician && !specialties.length)
				return setError('Selecciona al menos una especialidad.');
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
		identity: 'Datos personales',
		affiliation: method === 'staff' ? 'Código de activación' : 'Carrera o área (opcional)',
		password: 'Seguridad',
		sent: 'Revisa tu correo',
		resend: 'Solicita otro enlace',
	};

	function switchMethod(next: RegistrationMethod) {
		setMethod(next);
		setDepartmentId('');
		changeCode('');
	}
	const action = {
		identity: 'Siguiente',
		affiliation:
			method === 'public' && !departmentId
				? 'Omitir'
				: method === 'staff' && !invitation.data
					? 'Validar código'
					: 'Siguiente',
		password: 'Crear cuenta',
		sent: 'Iniciar sesión',
		resend: 'Reenviar enlace',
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
								CUCSur
							</StyledText>
							<StyledText
								variant={compact ? 'captionSemiBold' : 'bodyBold'}
								muted
								style={styles.center}
							>
								Reportes de Mantenimiento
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
										{staff ? 'Registro de personal' : '¡Regístrate!'}
									</StyledText>
									<StyledText variant="label" muted>
										Paso {progress} de 3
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
									Código validado ·{' '}
									{[
										ROLE_LABELS[invitation.data.role],
										invitation.data.departmentName,
									]
										.filter(Boolean)
										.join(' · ')}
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
														? 'Correo institucional'
														: 'Nombre completo'}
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
																? 'nombre@cucsur.udg.mx'
																: 'Nombre y apellidos'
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
										Ingresa el código que te proporcionó la administración para
										validar tu rol.
									</StyledText>
								)}
								{method !== 'staff' && (
									<View className="mb-5 gap-3">
										<StyledText muted>
											Puedes crear tu cuenta sin elegir una carrera o área.
										</StyledText>
										<Checkbox
											label="Tengo un código de área privada"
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
											placeholder="Sin carrera o área"
											options={[
												{ label: 'Sin carrera o área', value: '' },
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
											<ActionText>Recargar áreas</ActionText>
										</Pressable>
									)
								) : (
									<Input>
										<Input.Label required>
											{method === 'staff'
												? 'Código de acceso'
												: 'Código de área privada'}
										</Input.Label>
										<Input.Container>
											<Input.Icon name="key-outline" />
											<Input.Field
												editable={!busy}
												value={code}
												onChangeText={changeCode}
												autoCorrect={false}
												autoCapitalize="none"
												placeholder="Escribe el código recibido"
											/>
										</Input.Container>
									</Input>
								)}
								{technician && (
									<View className="mt-3 gap-2">
										<StyledText variant="labelBold">
											Elige una o más especialidades
										</StyledText>
										{Object.values(TechnicianSpecialty).map((item) => (
											<Checkbox
												key={item}
												label={SPECIALTY_LABELS[item]}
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
									Usa al menos 6 caracteres.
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
														? 'Contraseña'
														: 'Confirmar contraseña'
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
										? 'Si la cuenta sigue pendiente, recibirás un enlace en'
										: 'Enviamos un enlace de verificación a'}
								</StyledText>
								<StyledText variant="bodyBold">{email}</StyledText>
								<StyledText muted>
									Abre el enlace en tu navegador y vuelve a la app para iniciar
									sesión. El enlace vence en 24 horas y solo se puede usar una
									vez.
								</StyledText>
								<Pressable
									disabled={busy}
									accessibilityRole="button"
									onPress={() => resendLink.mutate(email)}
									className="py-3"
								>
									<ActionText bold>
										{resendLink.isPending ? 'Enviando…' : 'Reenviar enlace'}
									</ActionText>
								</Pressable>
								{resendLink.isSuccess && (
									<StyledText accessibilityLiveRegion="polite" variant="label">
										Solicitud enviada. Revisa también el correo no deseado.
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
										accessibilityLabel="Atrás"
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
										<ActionText>Volver al registro de miembro</ActionText>
									) : (
										<ActionText>
											Soy{' '}
											<StyledText variant="labelBold">
												Jefe de Área
											</StyledText>{' '}
											o parte del{' '}
											<StyledText variant="labelBold">
												Personal de Mantenimiento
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
								¿Ya tienes una cuenta?{' '}
								<StyledText variant="labelBold">Iniciar sesión</StyledText>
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
