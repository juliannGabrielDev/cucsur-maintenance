import StyledText from '@/components/common/styled-text';
import BottomSheet from '@/components/ui/bottom-sheets';
import { useT } from '@/hooks/use-t';
import { useThemeColors } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

export type SelectOption = {
	label: string;
	value: string;
};

type SelectProps = {
	label?: string;
	placeholder?: string;
	required?: boolean;
	value: SelectOption | null;
	options: SelectOption[];
	onChange: (option: SelectOption | null) => void;
	iconName?: keyof typeof Ionicons.glyphMap;
	error?: string;
	className?: string;
};

export function Select({
	label,
	placeholder,
	required = false,
	value,
	options,
	onChange,
	iconName,
	error,
	className,
}: SelectProps) {
	const [isOpen, setIsOpen] = useState(false);
	const { colors } = useThemeColors();
	const { t } = useT();
	const hasError = !!error;
	const resolvedPlaceholder = placeholder ?? t('ui.selectPlaceholder');

	return (
		<View className={cn('mb-4 w-full', className)}>
			{label && (
				<StyledText variant="labelBold" className="mb-2">
					{label}
					{required && (
						<StyledText className="text-brutalist-red">
							*
						</StyledText>
					)}
				</StyledText>
			)}

			<View className="bg-shadow rounded-xl">
				<Pressable
					onPress={() => setIsOpen(true)}
					className={cn(
						'bg-surface-container-high border-outline -translate-x-0.5 -translate-y-0.5 flex-row items-center justify-between rounded-xl border-2 px-4 py-4',
						hasError && 'border-brutalist-red',
					)}
				>
					<View className="flex-1 flex-row items-center gap-3">
						{iconName && (
							<Ionicons
								name={iconName}
								size={20}
								color={colors.onSurface}
							/>
						)}
						<StyledText
							variant="body"
							className={
								value
									? 'text-on-surface font-sans-medium'
									: 'text-on-surface-variant'
							}
						>
							{value?.label ?? resolvedPlaceholder}
						</StyledText>
					</View>

					<Ionicons
						name="chevron-down"
						size={22}
						color={colors.onSurface}
					/>
				</Pressable>
			</View>

			{error && (
				<StyledText className="text-brutalist-red font-sans-bold mt-1 text-sm">
					{error}
				</StyledText>
			)}

			<BottomSheet
				isOpen={isOpen}
				onClose={() => setIsOpen(false)}
				title={label || t('ui.selectOptionTitle')}
			>
				<View className="gap-2 py-2">
					{options.map((option) => {
						const isSelected = value?.value === option.value;

						return (
							<Pressable
								key={option.value}
								onPress={() => {
									onChange(option);
									setIsOpen(false);
								}}
								className={cn(
									'flex-row items-center justify-between rounded-xl border-2 border-transparent p-4',
									isSelected
										? 'bg-primary border-outline'
										: 'bg-surface-field-focus',
								)}
							>
								<StyledText
									variant="bodyBold"
									className={
										isSelected
											? 'text-white'
											: 'text-on-surface'
									}
								>
									{option.label}
								</StyledText>

								{isSelected && (
									<Ionicons
										name="checkmark-circle"
										size={22}
										color="white"
									/>
								)}
							</Pressable>
						);
					})}
				</View>
			</BottomSheet>
		</View>
	);
}
