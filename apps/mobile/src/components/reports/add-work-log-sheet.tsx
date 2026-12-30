import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Checkbox } from '@/components/forms/checkbox';
import { Input } from '@/components/forms/input';
import BottomSheet from '@/components/ui/bottom-sheets';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles, type ThemeColors } from '@/hooks/use-theme';
import {
	validateWorkLogComment,
	WORK_LOG_MAX_LENGTH,
} from '@/utils/work-log';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

interface AddWorkLogSheetProps {
	isOpen: boolean;
	isPending: boolean;
	onClose: () => void;
	onConfirm: (payload: {
		comment: string;
		requiresManagerAttention: boolean;
	}) => void;
}

function AddWorkLogForm({
	isPending,
	onClose,
	onConfirm,
}: Omit<AddWorkLogSheetProps, 'isOpen'>) {
	const styles = useStyles(createStyles);
	const { t } = useT();
	const [comment, setComment] = useState('');
	const [requiresManagerAttention, setRequiresManagerAttention] =
		useState(false);
	const [error, setError] = useState<string | undefined>(undefined);

	const handleConfirm = () => {
		const result = validateWorkLogComment(comment);

		if (!result.ok) {
			setError(result.error);
			return;
		}

		onConfirm({
			comment: result.comment,
			requiresManagerAttention,
		});
	};

	return (
		<View style={styles.container}>
			<StyledText variant="bodyMedium" muted>
				{t('reports.workLog.description')}
			</StyledText>

			<Input hasError={!!error}>
				<View style={styles.labelRow}>
					<Input.Label required className="mb-0">
						{t('reports.workLog.label')}
					</Input.Label>
					<StyledText variant="caption" muted>
						{comment.length}/{WORK_LOG_MAX_LENGTH}
					</StyledText>
				</View>
				<Input.Container>
					<Input.Icon name="journal-outline" />
					<Input.Field
						value={comment}
						onChangeText={(text) => {
							setComment(text);
							if (error) setError(undefined);
						}}
						maxLength={WORK_LOG_MAX_LENGTH}
						multiline
						style={{ minHeight: 120, textAlignVertical: 'top' }}
						placeholder={t('reports.workLog.placeholder')}
						editable={!isPending}
					/>
				</Input.Container>
				<Input.Error>{error}</Input.Error>
			</Input>

			<Checkbox
				label={t('reports.workLog.requiresAttention')}
				checked={requiresManagerAttention}
				onChange={setRequiresManagerAttention}
				disabled={isPending}
			/>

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
				<Button onPress={handleConfirm} disabled={isPending}>
					<Button.Text className="uppercase">
						{t('common.save')}
					</Button.Text>
				</Button>
			</View>
		</View>
	);
}

export default function AddWorkLogSheet({
	isOpen,
	isPending,
	onClose,
	onConfirm,
}: AddWorkLogSheetProps) {
	const { t } = useT();
	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title={t('reports.workLog.title')}
		>
			{isOpen ? (
				<AddWorkLogForm
					isPending={isPending}
					onClose={onClose}
					onConfirm={onConfirm}
				/>
			) : null}
		</BottomSheet>
	);
}

const createStyles = (_colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			gap: spacing.sp3,
		},
		labelRow: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			marginBottom: spacing.sp1,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			marginTop: spacing.sp6,
		},
	});
