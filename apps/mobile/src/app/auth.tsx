import { ActionText } from '@/components/common/action-text';
import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Checkbox } from '@/components/forms/checkbox';
import { Input } from '@/components/forms/input';
import { PasswordInput } from '@/components/forms/password-input';
import { DotBackground } from '@/components/ui/dot-background';
import KeyboardAvoidingView from '@/components/ui/keyboard-avoiding-view';
import { loginSchema, type LoginFormData } from '@/schemas/auth.zod';
import { useAuthStore } from '@/stores/use-auth-store';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { Image } from 'expo-image';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const REMEMBERED_EMAIL_KEY = 'remembered_user_email';

export default function AuthScreen() {
	const insets = useSafeAreaInsets();
	const [rememberEmail, setRememberEmail] = useState(false);
	const [loginError, setLoginError] = useState<string | null>(null);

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

	const onSubmit = async (data: LoginFormData) => {
		setLoginError(null);
		try {
			if (rememberEmail) {
				await SecureStore.setItemAsync(
					REMEMBERED_EMAIL_KEY,
					data.email,
				);
			} else {
				await SecureStore.deleteItemAsync(REMEMBERED_EMAIL_KEY);
			}
			await login(data);
		} catch (err: any) {
			setLoginError(
				err?.response?.data?.message ?? 'Error al iniciar sesión.',
			);
		}
	};

	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<KeyboardAvoidingView>
				<ScrollView
					className="flex-1"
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
							CUCSur
						</StyledText>
						<StyledText variant="bodyBold" muted>
							Reportes de Mantenimiento
						</StyledText>
					</View>

					{/* form */}
					<Animated.View
						layout={LinearTransition.springify()}
						className="card w-full p-6"
					>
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
											placeholder="Ingrese su correo electrónico"
											autoComplete="email"
											keyboardType="email-address"
											autoCapitalize="none"
											onChangeText={onChange}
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

						<Controller
							control={control}
							name="password"
							render={({
								field: { onChange, onBlur, value },
							}) => (
								<PasswordInput
									icon="lock-closed-outline"
									label="Contraseña"
									placeholder="••••••••"
									required
									onChangeText={onChange}
									onBlur={onBlur}
									value={value}
									error={errors.password?.message}
								/>
							)}
						/>

						<Checkbox
							label="Recordar mi correo"
							checked={rememberEmail}
							onChange={(nextValue) =>
								setRememberEmail(nextValue)
							}
						/>

						<Button
							className="mt-6 mb-2 self-end"
							disabled={isSubmitting}
							onPress={handleSubmit(onSubmit)}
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
									? 'Cargando...'
									: 'Iniciar Sesión'}
							</Button.Text>
						</Button>

						<Input.Error className="text-center">
							{loginError}
						</Input.Error>
						<Link href="./register" asChild>
							<Pressable
								style={{
									minHeight: 44,
									justifyContent: 'center',
								}}
							>
								<ActionText bold>Crear una cuenta</ActionText>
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
									Reenviar enlace de verificación
								</ActionText>
							</Pressable>
						</Link>
					</Animated.View>
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}
