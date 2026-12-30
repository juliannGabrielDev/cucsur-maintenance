import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import BottomSheet from '@/components/ui/bottom-sheets';
import { brand, rounded, spacing } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles, type ThemeColors } from '@/hooks/use-theme';
import { Priority } from '@/types/domain.types';
import { getPriorityLabel } from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

interface PrioritySheetProps {
	isOpen: boolean;
	currentPriority: Priority;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (priority: Priority) => void;
}

const PRIORITY_OPTIONS: Priority[] = [
	Priority.LOW,
	Priority.NORMAL,
	Priority.HIGH,
	Priority.URGENT,
];

function PriorityForm({
	currentPriority,
	isPending,
	onClose,
	onConfirm,
}: {
	currentPriority: Priority;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (priority: Priority) => void;
}) {
	const styles = useStyles(createStyles);
	const { t, locale } = useT();
	const [selected, setSelected] = useState<Priority>(currentPriority);
	const isUnchanged = selected === currentPriority;

	return (
		<View style={styles.content}>
			<StyledText variant="label" muted>
				{t('reports.priority.description')}
			</StyledText>

			<View style={styles.optionsList}>
				{PRIORITY_OPTIONS.map((option) => {
					const isSelected = selected === option;
					return (
						<Pressable
							key={option}
							accessibilityRole="radio"
							accessibilityState={{ selected: isSelected }}
							onPress={() => setSelected(option)}
							style={[
								styles.option,
								isSelected && styles.optionSelected,
							]}
						>
							<StyledText
								variant="bodyBold"
								style={
									isSelected
										? styles.optionTextSelected
										: undefined
								}
							>
								{getPriorityLabel(option, locale)}
							</StyledText>
							{isSelected && (
								<Ionicons
									name="checkmark-circle"
									size={20}
									color={styles.optionIconSelected.color}
								/>
							)}
						</Pressable>
					);
				})}
			</View>

			<View style={styles.actions}>
				<Button
					variant="nothing"
					onPress={onClose}
					disabled={isPending}
					style={{ flex: 1 }}
				>
					<Button.Text className="uppercase">
						{t('common.cancel')}
					</Button.Text>
				</Button>
				<Button
					onPress={() => onConfirm(selected)}
					disabled={isPending || isUnchanged}
					style={{ flex: 1 }}
				>
					<Button.Text className="uppercase">
						{isPending
							? t('reports.priority.saving')
							: t('common.save')}
					</Button.Text>
				</Button>
			</View>
		</View>
	);
}

export default function PrioritySheet({
	isOpen,
	currentPriority,
	isPending,
	onClose,
	onConfirm,
}: PrioritySheetProps) {
	const { t } = useT();
	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title={t('reports.priority.title')}
		>
			{isOpen && (
				<PriorityForm
					key={currentPriority}
					currentPriority={currentPriority}
					isPending={isPending}
					onClose={onClose}
					onConfirm={onConfirm}
				/>
			)}
		</BottomSheet>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		content: {
			gap: spacing.sp4,
			paddingTop: spacing.sp2,
		},
		optionsList: {
			gap: spacing.sp2,
		},
		option: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			borderWidth: 2,
			borderColor: colors.outline,
			borderRadius: rounded.lg,
			backgroundColor: colors.surfaceContainerHigh,
			paddingHorizontal: spacing.sp4,
			paddingVertical: spacing.sp3,
		},
		optionSelected: {
			borderColor: brand.primary,
			backgroundColor: colors.surfaceFieldFocus,
		},
		optionTextSelected: {
			color: brand.primary,
		},
		optionIconSelected: {
			color: brand.primary,
		},
		actions: {
			flexDirection: 'row',
			gap: spacing.sp3,
			paddingTop: spacing.sp2,
		},
	});
