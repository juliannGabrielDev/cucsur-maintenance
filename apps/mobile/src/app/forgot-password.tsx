import { ActionText } from '@/components/common/action-text';
import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { brand } from '@/constants/theme';
import { useStyles, useThemeColors, type ThemeColors } from '@/hooks/use-theme';
import {
	forgotPasswordSchema,
	type ForgotPasswordFormData,
} from '@/schemas/auth.zod';
import { api } from '@/services/api';
import { getLoginErrorMessage } from '@/utils/auth-error';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
	LinearTransition,
	useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		errorBanner: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 8,
			marginTop: 12,
			padding: 12,
			borderRadius: 12,
			borderWidth: 2,
			borderColor: brand.danger,
			backgroundColor: 'rgba(255, 107, 107, 0.12)',
		},
		errorBannerText: {
			flex: 1,
			color: brand.danger,
		},
		iconBadge: {
			width: 64,
			height: 64,
			borderRadius: 16,
			borderWidth: 2,
			borderColor: colors.outline,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: 'rgba(52, 211, 153, 0.25)',
			marginBottom: 12,
		},
	});

export default function ForgotPasswordScreen() {
	const insets = useSafeAreaInsets();
	const reduceMotion = useReducedMotion();
	const { colors } = useThemeColors();
	const styles = useStyles((c) => createStyles(c));
	const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);

	const [submitted, setSubmitted] = useState(false);
	const [successMessage, setSuccessMessage] = useState('');
	const [formError, setFormError] = useState<string | null>(null);
	const [cooldownSeconds, setCooldownSeconds] = useState(0);

	useEffect(() => {
		if (cooldownSeconds <= 0) return;
		const timer = setInterval(() => {
			setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
		}, 1000);
		return () => clearInterval(timer);
	}, [cooldownSeconds > 0]);

	const {
		control,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ForgotPasswordFormData>({
		resolver: zodResolver(forgotPasswordSchema),
		mode: 'onTouched',
		reValidateMode: 'onChange',
		defaultValues: {
			email: '',
		},
	});

	const clearFormError = () => {
		if (formError) setFormError(null);
	};

	const goToLogin = () => {
		router.dismissTo('/auth');
	};

	const onInvalid = () => {
		emailInputRef.current?.focus();
	};

	const onSubmit = async (data: ForgotPasswordFormData) => {
		setFormError(null);
		try {
			const response = await api.post<{
				success: boolean;
				message?: string;
			}>('/auth/forgot-password', { email: data.email });
			setSuccessMessage(
				response.data?.message ||
					'Si el correo está registrado y activo, recibirás un enlace para restablecer tu contraseña.',
			);
			setCooldownSeconds(60);
			setSubmitted(true);
		} catch (err: unknown) {
			setFormError(getLoginErrorMessage(err));
		}
	};

	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<KeyboardAvoidingView>
				<ScrollView
					className="flex-1"
					keyboardShouldPersistTaps="handled"
					contentContainerStyle={{
						paddingBottom: insets.bottom + 20,
					}}
					contentContainerClassName="items-center grow justify-end p-5"
				>
					<View
						className="flex-1 items-center justify-center pb-6"
						style={{ paddingTop: insets.top + 24 }}
					>
						<Image
							source={require('@/assets/images/logo.png')}
							style={{
								width: 72,
								height: 72,
								marginBottom: 12,
								borderRadius: 18,
							}}
						/>
						<StyledText variant="super" className="text-4xl">
							CUCSur
						</StyledText>
						<StyledText variant="bodyBold" muted>
							Reportes de Mantenimiento
						</StyledText>
					</View>

					<Animated.View
						layout={
							reduceMotion
								? undefined
								: LinearTransition.springify()
						}
						className="card w-full p-6"
					>
						{submitted ? (
							<View
								accessibilityLiveRegion="polite"
								className="items-center gap-3"
							>
								<View style={styles.iconBadge}>
									<Ionicons
										name="mail-open-outline"
										size={32}
										color={colors.onSurface}
									/>
								</View>
								<StyledText
									variant="h2"
									className="text-center"
								>
									Revisa tu correo
								</StyledText>
								<StyledText
									variant="body"
									muted
									className="text-center"
								>
									{successMessage}
								</StyledText>
								<StyledText
									variant="caption"
									muted
									className="text-center"
								>
									Abre el enlace desde tu correo para elegir
									tu nueva contraseña en el navegador. El
									enlace es de un solo uso y vence en 1 hora.
								</StyledText>

								<Button
									className="mt-3 w-full"
									onPress={goToLogin}
								>
									<Button.Text>
										Volver a iniciar sesión
									</Button.Text>
								</Button>

								<Pressable
									accessibilityRole="button"
									accessibilityState={{
										disabled: cooldownSeconds > 0,
									}}
									disabled={cooldownSeconds > 0}
									onPress={() => {
										setSubmitted(false);
										setFormError(null);
									}}
									style={{
										minHeight: 44,
										justifyContent: 'center',
										opacity:
											cooldownSeconds > 0 ? 0.65 : 1,
									}}
								>
									{cooldownSeconds > 0 ? (
										<StyledText variant="labelBold" muted>
											{`Reenviar disponible en ${cooldownSeconds} s`}
										</StyledText>
									) : (
										<ActionText>
											Usar otro correo o reenviar
										</ActionText>
									)}
								</Pressable>
							</View>
						) : (
							<View className="gap-3">
								<View className="gap-1">
									<StyledText variant="h2">
										¿Olvidaste tu contraseña?
									</StyledText>
									<StyledText variant="body" muted>
										Escribe tu correo institucional y te
										enviaremos un enlace para crear una
										nueva contraseña.
									</StyledText>
								</View>

								<Controller
									control={control}
									name="email"
									render={({
										field: { onChange, onBlur, value },
									}) => (
										<Input hasError={!!errors.email}>
											<Input.Label required>
												Correo Electrónico
											</Input.Label>
											<Input.Container>
												<Input.Icon name="mail-outline" />
												<Input.Field
													ref={emailInputRef}
													placeholder="nombre@cucsur.udg.mx"
													accessibilityLabel="Correo Electrónico"
													autoComplete="email"
													autoCorrect={false}
													keyboardType="email-address"
													autoCapitalize="none"
													returnKeyType="send"
													onSubmitEditing={() => {
														void handleSubmit(
															onSubmit,
															onInvalid,
														)();
													}}
													onChangeText={(text) => {
														clearFormError();
														onChange(text);
													}}
													onBlur={onBlur}
													value={value}
												/>
											</Input.Container>
											<Input.Error>
												{errors.email?.message}
											</Input.Error>
										</Input>
									)}
								/>

								{formError ? (
									<View
										accessibilityRole="alert"
										accessibilityLiveRegion="assertive"
										style={styles.errorBanner}
									>
										<Ionicons
											name="alert-circle-outline"
											size={20}
											color={
												brand.danger ?? colors.onSurface
											}
										/>
										<StyledText
											variant="labelBold"
											style={styles.errorBannerText}
										>
											{formError}
										</StyledText>
									</View>
								) : null}

								<Button
									className="mt-2 self-end"
									disabled={isSubmitting}
									onPress={handleSubmit(onSubmit, onInvalid)}
								>
									<Button.Icon>
										{isSubmitting ? (
											<Button.Spinner size={20} />
										) : (
											<Ionicons
												name="send-outline"
												size={18}
												color="white"
											/>
										)}
									</Button.Icon>
									<Button.Text className="uppercase">
										{isSubmitting
											? 'Enviando...'
											: 'Enviar enlace'}
									</Button.Text>
								</Button>

								<Pressable
									accessibilityRole="button"
									onPress={goToLogin}
									style={{
										minHeight: 44,
										justifyContent: 'center',
									}}
								>
									<ActionText>
										Volver a iniciar sesión
									</ActionText>
								</Pressable>
							</View>
						)}
					</Animated.View>
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}
