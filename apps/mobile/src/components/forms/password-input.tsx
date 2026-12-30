import { useT } from '@/hooks/use-t';
import { useThemeColors } from '@/hooks/use-theme';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { type ComponentRef, forwardRef, useState } from 'react';
import { Pressable, TextInput, type TextInputProps } from 'react-native';
import { Input } from './input';

interface PasswordInputProps extends TextInputProps {
	label: string;
	error?: string;
	icon?: any;
	required?: boolean;
}

/*
 * Password Input.
 *
 * Usage:
 *   <PasswordInput icon="lock-outline" label="Password" error="Error" />
 */
export const PasswordInput = forwardRef<
	ComponentRef<typeof TextInput>,
	PasswordInputProps
>(
	({ label, error, icon, required, ...props }, ref) => {
		const [isVisible, setIsVisible] = useState(false);
		const { colors } = useThemeColors();
		const { t } = useT();

		const toggleVisibility = () => {
			Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
			setIsVisible(!isVisible);
		};

		return (
			<Input hasError={!!error}>
				<Input.Label required={required}>{label}</Input.Label>
				<Input.Container>
					{icon && <Input.Icon name={icon} />}
					<Input.Field
						ref={ref}
						secureTextEntry={!isVisible}
						placeholder="••••••••"
						autoCapitalize="none"
						autoCorrect={false}
						{...props}
					/>
					<Pressable
						onPress={toggleVisibility}
						accessibilityRole="button"
						accessibilityLabel={
							isVisible
								? t('ui.hidePassword')
								: t('ui.showPassword')
						}
						accessibilityState={{ selected: isVisible }}
						hitSlop={8}
						style={{
							minHeight: 44,
							minWidth: 44,
							alignItems: 'center',
							justifyContent: 'center',
							paddingRight: 8,
						}}
					>
						<Feather
							name={isVisible ? 'eye-off' : 'eye'}
							size={20}
							color={colors.onSurface}
						/>
					</Pressable>
				</Input.Container>
				<Input.Error>{error}</Input.Error>
			</Input>
		);
	},
);

PasswordInput.displayName = 'PasswordInput';
