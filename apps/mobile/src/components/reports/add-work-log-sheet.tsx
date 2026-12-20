import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Checkbox } from '@/components/forms/checkbox';
import { Input } from '@/components/forms/input';
import BottomSheet from '@/components/ui/bottom-sheets';
import { spacing, useStyles, type ThemeColors } from '@/hooks/use-theme';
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

export default function AddWorkLogSheet({
	isOpen,
	isPending,
	onClose,
	onConfirm,
}: AddWorkLogSheetProps) {
	const styles = useStyles(createStyles);
	const [comment, setComment] = useState('');
	const [requiresManagerAttention, setRequiresManagerAttention] =
		useState(false);
	const [error, setError] = useState<string | undefined>(undefined);

	const handleConfirm = () => {
		const trimmed = comment.trim();

		if (!trimmed) {
			setError('El comentario es obligatorio.');
			return;
		}

		if (trimmed.length < 5 || trimmed.length > 500) {
			setError('El comentario debe tener entre 5 y 500 caracteres.');
			return;
		}

		onConfirm({ comment: trimmed, requiresManagerAttention });
	};

	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title="Agregar Registro de Trabajo"
		>
			<View style={styles.container}>
				<StyledText variant="bodyMedium" muted>
					Describe el avance, trabajo realizado o pendiente en este
					reporte.
				</StyledText>

				<Input hasError={!!error}>
					<Input.Label required>Registro de trabajo</Input.Label>
					<Input.Container>
						<Input.Icon name="journal-outline" />
						<Input.Field
							value={comment}
							onChangeText={setComment}
							multiline
							style={{ minHeight: 120, textAlignVertical: 'top' }}
							placeholder="Escribe el avance o trabajo realizado (5 a 500 caracteres)..."
							editable={!isPending}
						/>
					</Input.Container>
					<Input.Error>{error}</Input.Error>
				</Input>

				<Checkbox
					label="Requiere atención del manager"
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
						<Button.Text className="uppercase">Volver</Button.Text>
					</Button>
					<Button
						onPress={handleConfirm}
						disabled={isPending || !comment.trim()}
					>
						<Button.Text className="uppercase">Guardar</Button.Text>
					</Button>
				</View>
			</View>
		</BottomSheet>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			gap: spacing.sp3,
		},
		buttonGroup: {
			flexDirection: 'row',
			justifyContent: 'flex-end',
			gap: spacing.sp2,
			marginTop: spacing.sp6,
		},
	});
