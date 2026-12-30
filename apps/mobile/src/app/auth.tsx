import { ActionText } from '@/components/common/action-text';
import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Checkbox } from '@/components/forms/checkbox';
import { Input } from '@/components/forms/input';
import { PasswordInput } from '@/components/forms/password-input';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { brand } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useThemeColors, useStyles, type ThemeColors } from '@/hooks/use-theme';
import { loginSchema, type LoginFormData } from '@/schemas/auth.zod';
import { useAuthStore } from '@/stores/use-auth-store';
import { getLoginErrorMessage } from '@/utils/auth-error';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
	Controller,
	type FieldErrors,
	useForm,
} from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
	LinearTransition,
	useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const REMEMBERED_EMAIL_KEY = 'remembered_user_email';

const createStyles = (_colors: ThemeColors) =>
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
	});

export default function AuthScreen() {
	const insets = useSafeAreaInsets();
	const reduceMotion = useReducedMotion();
	const { colors } = useThemeColors();
	const styles = useStyles((c) => createStyles(c));
	const { t } = useT();
	const [rememberEmail, setRememberEmail] = useState(false);
	const [loginError, setLoginError] = useState<string | null>(null);

	const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
	const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);
	const fieldOffsetsRef = useRef<{ email: number; password: number }>({
		email: 0,
		password: 0,
	});

	// ==========================================
	// login
	// ==========================================
	const login = useAuthStore((state) => state.login);

	const {
		control,
		handleSubmit,
		setValue,
		formState: { errors, isSubmitting },
	} = useForm<LoginFormData>({
		resolver: zodResolver(loginSchema),
		mode: 'onTouched',
		reValidateMode: 'onChange',
		defaultValues: {
			email: '',
			password: '',
		},
	});

	useEffect(() => {
		async function loadSavedEmail() {
			try {
				const savedEmail =
					await SecureStore.getItemAsync(REMEMBERED_EMAIL_KEY);
				if (savedEmail) {
					setValue('email', savedEmail);
					setRememberEmail(true);
				}
			} catch (err) {
				console.error('Error al cargar correo guardado:', err);
			}
		}
		loadSavedEmail();
	}, [setValue]);

	const clearLoginError = () => {
		if (loginError) {
			setLoginError(null);
		}
	};

	const onInvalid = (invalidErrors: FieldErrors<LoginFormData>) => {
		const scrollToField = (y: number) => {
			scrollViewRef.current?.scrollTo({
				y: Math.max(0, y - 16),
				animated: !reduceMotion,
			});
		};

		if (invalidErrors.email) {
			scrollToField(fieldOffsetsRef.current.email);
			emailInputRef.current?.focus();
		} else if (invalidErrors.password) {
			scrollToField(fieldOffsetsRef.current.password);
			passwordInputRef.current?.focus();
		}
	};

	const onSubmit = async (data: LoginFormData) => {
		setLoginError(null);
		try {
			await login(data);

			// Persist only the normalized email after authentication succeeds.
			try {
				if (rememberEmail) {
					await SecureStore.setItemAsync(
						REMEMBERED_EMAIL_KEY,
						data.email,
					);
				} else {
					await SecureStore.deleteItemAsync(REMEMBERED_EMAIL_KEY);
				}
			} catch (storageErr) {
				console.error('Error al guardar correo recordado:', storageErr);
			}
		} catch (err: unknown) {
			setLoginError(getLoginErrorMessage(err));
		}
	};

	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<KeyboardAvoidingView>
				<ScrollView
					ref={scrollViewRef}
					className="flex-1"
					keyboardShouldPersistTaps="handled"
					contentContainerStyle={{
						paddingBottom: insets.bottom + 20,
					}}
					contentContainerClassName="items-center grow justify-end p-5"
				>
					{/* brand */}
					<View
						className="flex-1 items-center justify-center pb-6"
						style={{ paddingTop: insets.top + 24 }}
					>
						<Image
							source={require('@/assets/images/logo.png')}
							style={{
								width: 80,
								height: 80,
								marginBottom: 16,
								borderRadius: 20,
							}}
						/>
						<StyledText variant="super" className="text-6xl">
							{t('common.appName')}
						</StyledText>
						<StyledText variant="bodyBold" muted>
							{t('common.appSubtitle')}
						</StyledText>
					</View>

					{/* form */}
					<Animated.View
						layout={
							reduceMotion
								? undefined
								: LinearTransition.springify()
						}
						className="card w-full p-6"
					>
						<View
							onLayout={(event) => {
								fieldOffsetsRef.current.email =
									event.nativeEvent.layout.y;
							}}
						>
							<Controller
								control={control}
								name="email"
								render={({
									field: { onChange, onBlur, value },
								}) => (
									<Input hasError={!!errors.email}>
										<Input.Label required>
											{t('auth.emailLabel')}
										</Input.Label>
										<Input.Container>
											<Input.Icon name="mail-outline" />
											<Input.Field
												ref={emailInputRef}
												placeholder={t(
													'auth.emailPlaceholder',
												)}
												accessibilityLabel={t(
													'auth.emailLabel',
												)}
												autoComplete="email"
												autoCorrect={false}
												keyboardType="email-address"
												autoCapitalize="none"
												returnKeyType="next"
												onSubmitEditing={() =>
													passwordInputRef.current?.focus()
												}
												onChangeText={(text) => {
													clearLoginError();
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
						</View>

						<View
							onLayout={(event) => {
								fieldOffsetsRef.current.password =
									event.nativeEvent.layout.y;
							}}
						>
							<Controller
								control={control}
								name="password"
								render={({
									field: { onChange, onBlur, value },
								}) => (
									<PasswordInput
										ref={passwordInputRef}
										icon="lock-closed-outline"
										label={t('auth.passwordLabel')}
										accessibilityLabel={t(
											'auth.passwordLabel',
										)}
										placeholder="••••••••"
										autoComplete="current-password"
										returnKeyType="go"
										onSubmitEditing={() => {
											void handleSubmit(
												onSubmit,
												onInvalid,
											)();
										}}
										required
										onChangeText={(text) => {
											clearLoginError();
											onChange(text);
										}}
										onBlur={onBlur}
										value={value}
										error={errors.password?.message}
									/>
								)}
							/>
						</View>

						<Checkbox
							label={t('auth.rememberEmail')}
							checked={rememberEmail}
							onChange={(nextValue) =>
								setRememberEmail(nextValue)
							}
						/>

						{loginError ? (
							<View
								accessibilityRole="alert"
								accessibilityLiveRegion="assertive"
								style={styles.errorBanner}
							>
								<Ionicons
									name="alert-circle-outline"
									size={20}
									color={brand.danger ?? colors.onSurface}
								/>
								<StyledText
									variant="labelBold"
									style={styles.errorBannerText}
								>
									{loginError}
								</StyledText>
							</View>
						) : null}

						<Button
							className="mt-6 mb-2 self-end"
							disabled={isSubmitting}
							onPress={handleSubmit(onSubmit, onInvalid)}
						>
							<Button.Icon>
								{isSubmitting ? (
									<Button.Spinner size={20} />
								) : (
									<Ionicons
										name="enter"
										size={20}
										color="white"
									/>
								)}
							</Button.Icon>
							<Button.Text className="uppercase">
								{isSubmitting
									? t('common.loading')
									: t('auth.signIn')}
							</Button.Text>
						</Button>

						<Link href="./forgot-password" asChild>
							<Pressable
								style={{
									minHeight: 44,
									justifyContent: 'center',
								}}
							>
								<ActionText>
									{t('auth.forgotPasswordLink')}
								</ActionText>
							</Pressable>
						</Link>
						<Link href="./register" asChild>
							<Pressable
								style={{
									minHeight: 44,
									justifyContent: 'center',
								}}
							>
								<ActionText bold>
									{t('auth.createAccountLink')}
								</ActionText>
							</Pressable>
						</Link>
						<Link href="./register?resend=1" asChild>
							<Pressable
								style={{
									minHeight: 44,
									justifyContent: 'center',
								}}
							>
								<ActionText>
									{t('auth.resendLink')}
								</ActionText>
							</Pressable>
						</Link>
					</Animated.View>
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}
