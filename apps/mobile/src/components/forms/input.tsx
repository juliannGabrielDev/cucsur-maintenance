import StyledText from '@/components/common/styled-text';
import { useThemeColors } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { Ionicons } from '@expo/vector-icons';
import React, {
	type ComponentRef,
	createContext,
	forwardRef,
	useContext,
	useState,
} from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
	FadeIn,
	FadeOut,
	LinearTransition,
} from 'react-native-reanimated';

// Contexto interno
interface InputContextType {
	isFocused: boolean;
	setIsFocused: (focused: boolean) => void;
	hasError: boolean;
}

const InputContext = createContext<InputContextType | undefined>(undefined);

function useInputContext() {
	const context = useContext(InputContext);
	if (!context)
		throw new Error(
			'Los sub-componentes de Input deben estar dentro de <Input />',
		);
	return context;
}

/*
 * Componente de formulario compuesto: Input con sub-componentes para etiqueta, campo, ícono y mensaje de error.
 *
 * Uso:
 * <Input>
 *   <Input.Label>Nombre</Input.Label>
 *   <Input.Container>
 *     <Input.Icon name="person" />
 *     <Input.Field placeholder="Ingresa tu nombre" />
 *   </Input.Container>
 *   <Input.Error>Este campo es obligatorio</Input.Error>
 * </Input>
 */
function InputRoot({
	children,
	style,
	hasError = false,
}: {
	children: React.ReactNode;
	style?: string;
	hasError?: boolean;
}) {
	const [isFocused, setIsFocused] = useState(false);

	return (
		<InputContext.Provider value={{ isFocused, setIsFocused, hasError }}>
			<Animated.View
				layout={LinearTransition.springify()}
				className={cn('mb-4 w-full', style)}
			>
				{children}
			</Animated.View>
		</InputContext.Provider>
	);
}

// InputLabel ==================================================================
function InputLabel({
	children,
	className,
	required,
}: {
	children: React.ReactNode;
	className?: string;
	required?: boolean;
}) {
	return (
		<StyledText variant="labelBold" className={cn('mb-2', className)}>
			{children}
			{required && (
				<StyledText className="text-brutalist-red">*</StyledText>
			)}
		</StyledText>
	);
}

// InputContainer ==============================================================
function InputContainer({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	const { isFocused, hasError } = useInputContext();

	return (
		// Capa de sombra offset (efecto brutalista)
		<View className="bg-shadow rounded-xl">
			<View
				className={cn(
					'bg-surface-container-high border-outline -translate-x-0.5 -translate-y-0.5 flex-row items-center rounded-xl border-2',
					isFocused && 'bg-surface-field-focus',
					hasError && 'border-danger',
					className,
				)}
			>
				{children}
			</View>
		</View>
	);
}

// InputField ==============================================================
const InputField = forwardRef<
	ComponentRef<typeof TextInput>,
	TextInputProps & { className?: string }
>(({ className, onFocus, onBlur, ...props }, ref) => {
	const { setIsFocused } = useInputContext();
	const { colors } = useThemeColors();

	return (
		<TextInput
			ref={ref}
			className={cn(
				'font-sans-medium text-on-surface flex-1 px-2 py-4 text-base',
				className,
			)}
			placeholderTextColor={colors.onSurfaceVariant}
			onFocus={(e) => {
				setIsFocused(true);
				onFocus?.(e);
			}}
			onBlur={(e) => {
				setIsFocused(false);
				onBlur?.(e);
			}}
			{...props}
		/>
	);
});

InputField.displayName = 'InputField';

// InputIcon ===================================================================
function InputIcon({
	name,
	size = 20,
	className,
}: {
	name: keyof typeof Ionicons.glyphMap;
	size?: number;
	className?: string;
}) {
	const { colors } = useThemeColors();

	return (
		<View className={cn('pl-4', className)}>
			<Ionicons name={name} size={size} color={colors.onSurface} />
		</View>
	);
}

// InputError ==================================================================
function InputError({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	if (!children) return null;
	return (
		<Animated.Text
			entering={FadeIn}
			exiting={FadeOut}
			accessibilityRole="alert"
			className={cn(
				'text-brutalist-red font-sans-bold mt-1 text-sm',
				className,
			)}
			testID="input-error"
		>
			{children}
		</Animated.Text>
	);
}

export const Input = Object.assign(InputRoot, {
	Label: InputLabel,
	Container: InputContainer,
	Field: InputField,
	Icon: InputIcon,
	Error: InputError,
});
