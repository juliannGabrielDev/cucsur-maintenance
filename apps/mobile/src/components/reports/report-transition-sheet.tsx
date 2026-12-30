import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import BottomSheet from '@/components/ui/bottom-sheets';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles, type ThemeColors } from '@/hooks/use-theme';
import type { TranslationKey } from '@/i18n';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

export type ReportTransitionAction =
	| 'APPROVED'
	| 'REJECTED'
	| 'IN_PROGRESS'
	| 'RESOLVED'
	| 'CLOSED'
	| 'REOPENED'
	| 'CANCELLED';

interface TransitionSheetProps {
	isOpen: boolean;
	action: ReportTransitionAction;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (comment?: string) => void;
}

const TRANSITION_CONFIG: Record<
	ReportTransitionAction,
	{
		titleKey: TranslationKey;
		descriptionKey: TranslationKey;
		confirmLabelKey: TranslationKey;
		confirmVariant?: 'primary' | 'danger' | 'nothing';
		commentRequired: boolean;
		commentMaxLength?: number;
		commentLabelKey: TranslationKey;
		placeholderKey: TranslationKey;
	}
> = {
	APPROVED: {
		titleKey: 'reports.transition.APPROVED.title',
		descriptionKey: 'reports.transition.APPROVED.desc',
		confirmLabelKey: 'reports.transition.APPROVED.confirm',
		commentLabelKey: 'reports.transition.commentOptional',
		placeholderKey: 'reports.transition.commentPlaceholder',
		commentRequired: false,
	},
	REJECTED: {
		titleKey: 'reports.transition.REJECTED.title',
		descriptionKey: 'reports.transition.REJECTED.desc',
		confirmLabelKey: 'reports.transition.REJECTED.confirm',
		confirmVariant: 'danger',
		commentLabelKey: 'reports.transition.REJECTED.label',
		placeholderKey: 'reports.transition.REJECTED.placeholder',
		commentRequired: true,
		commentMaxLength: 250,
	},
	IN_PROGRESS: {
		titleKey: 'reports.transition.IN_PROGRESS.title',
		descriptionKey: 'reports.transition.IN_PROGRESS.desc',
		confirmLabelKey: 'reports.transition.IN_PROGRESS.confirm',
		commentLabelKey: 'reports.transition.commentOptional',
		placeholderKey: 'reports.transition.commentPlaceholder',
		commentRequired: false,
	},
	RESOLVED: {
		titleKey: 'reports.transition.RESOLVED.title',
		descriptionKey: 'reports.transition.RESOLVED.desc',
		confirmLabelKey: 'reports.transition.RESOLVED.confirm',
		commentLabelKey: 'reports.transition.commentOptional',
		placeholderKey: 'reports.transition.commentPlaceholder',
		commentRequired: false,
	},
	CLOSED: {
		titleKey: 'reports.transition.CLOSED.title',
		descriptionKey: 'reports.transition.CLOSED.desc',
		confirmLabelKey: 'reports.transition.CLOSED.confirm',
		commentLabelKey: 'reports.transition.commentOptional',
		placeholderKey: 'reports.transition.commentPlaceholder',
		commentRequired: false,
	},
	REOPENED: {
		titleKey: 'reports.transition.REOPENED.title',
		descriptionKey: 'reports.transition.REOPENED.desc',
		confirmLabelKey: 'reports.transition.REOPENED.confirm',
		confirmVariant: 'danger',
		commentLabelKey: 'reports.transition.REOPENED.label',
		placeholderKey: 'reports.transition.REOPENED.placeholder',
		commentRequired: true,
		commentMaxLength: 500,
	},
	CANCELLED: {
		titleKey: 'reports.transition.CANCELLED.title',
		descriptionKey: 'reports.transition.CANCELLED.desc',
		confirmLabelKey: 'reports.transition.CANCELLED.confirm',
		commentLabelKey: 'reports.transition.commentOptional',
		placeholderKey: 'reports.transition.commentPlaceholder',
		commentRequired: false,
	},
};

function TransitionForm({
	action,
	isPending,
	onClose,
	onConfirm,
}: {
	action: ReportTransitionAction;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (comment?: string) => void;
}) {
	const styles = useStyles(createStyles);
	const { t } = useT();
	const [comment, setComment] = useState('');
	const [error, setError] = useState<string | undefined>(undefined);

	const config = TRANSITION_CONFIG[action];
	const maxLength = config.commentMaxLength ?? 500;

	const handleConfirm = () => {
		const trimmed = comment.trim();

		if (config.commentRequired && !trimmed) {
			setError(t('reports.transition.requiredError'));
			return;
		}

		if (trimmed) {
			if (trimmed.length < 5 || trimmed.length > maxLength) {
				setError(
					config.commentRequired
						? t('reports.transition.reasonLengthError', {
								max: maxLength,
							})
						: t('reports.transition.commentLengthError', {
								max: maxLength,
							}),
				);
				return;
			}
		}

		onConfirm(trimmed || undefined);
	};

	return (
		<View style={styles.container}>
			<StyledText variant="bodyMedium" muted>
				{t(config.descriptionKey)}
			</StyledText>

			<Input hasError={!!error}>
				<View style={styles.labelRow}>
					<Input.Label className="mb-0">
						{t(config.commentLabelKey)}
					</Input.Label>
					<StyledText variant="caption" muted>
						{comment.length}/{maxLength}
					</StyledText>
				</View>
				<Input.Container>
					<Input.Icon name="chatbox-ellipses-outline" />
					<Input.Field
						value={comment}
						onChangeText={(text) => {
							setComment(text);
							if (error) setError(undefined);
						}}
						maxLength={maxLength}
						multiline
						placeholder={t(config.placeholderKey)}
						editable={!isPending}
					/>
				</Input.Container>
				<Input.Error>{error}</Input.Error>
			</Input>

			<View style={styles.buttonGroup}>
				<Button
					variant="nothing"
					onPress={onClose}
					disabled={isPending}
				>
					<Button.Text className="uppercase">
						{t('reports.assign.back')}
					</Button.Text>
				</Button>
				<Button
					variant={config.confirmVariant}
					onPress={handleConfirm}
					disabled={isPending}
				>
					<Button.Text className="uppercase">
						{t(config.confirmLabelKey)}
					</Button.Text>
				</Button>
			</View>
		</View>
	);
}

export default function TransitionSheet({
	isOpen,
	action,
	isPending,
	onClose,
	onConfirm,
}: TransitionSheetProps) {
	const { t } = useT();
	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title={t(TRANSITION_CONFIG[action].titleKey)}
		>
			<TransitionForm
				key={`${action}-${isOpen}`}
				action={action}
				isPending={isPending}
				onClose={onClose}
				onConfirm={onConfirm}
			/>
		</BottomSheet>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			gap: spacing.sp4,
		},
		labelRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: spacing.sp2,
			marginBottom: spacing.sp2,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			marginTop: spacing.sp2,
		},
	});
