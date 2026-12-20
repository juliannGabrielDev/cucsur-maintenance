import { useThemeColors } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import StyledText from '../common/styled-text';

type CheckboxProps = {
	label: string;
	checked: boolean;
	onChange: (nextValue: boolean) => void;
	disabled?: boolean;
};

/*
Checkbox

Usage:

  <Checkbox
    label="Checkbox"
    checked={checked}
    onChange={(nextValue) => setValue(nextValue)}
  />
*/
export function Checkbox({
	label,
	checked,
	onChange,
	disabled = false,
}: CheckboxProps) {
	const { colors } = useThemeColors();

	return (
		<Pressable
			onPress={() => onChange(!checked)}
			disabled={disabled}
			accessibilityRole="checkbox"
			accessibilityState={{ checked, disabled }}
			className="mt-1 flex-row items-center gap-2"
		>
			<View
				className="border-outline h-5 w-5 items-center justify-center rounded-md border-2"
				style={{
					backgroundColor: checked ? colors.onSurface : 'transparent',
					opacity: disabled ? 0.5 : 1,
				}}
			>
				{checked ? (
					<Ionicons
						name="checkmark"
						size={16}
						color={colors.surface}
					/>
				) : null}
			</View>

			<StyledText
				variant="label"
				style={{ opacity: disabled ? 0.65 : 1 }}
			>
				{label}
			</StyledText>
		</Pressable>
	);
}
