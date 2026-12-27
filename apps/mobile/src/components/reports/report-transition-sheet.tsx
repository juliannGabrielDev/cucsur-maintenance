import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { Input } from '@/components/forms/input';
import BottomSheet from '@/components/ui/bottom-sheets';
import { spacing, useStyles, type ThemeColors } from '@/hooks/use-theme';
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
		title: string;
		description: string;
		confirmLabel: string;
		confirmVariant?: 'primary' | 'danger' | 'nothing';
		commentRequired: boolean;
		commentMaxLength?: number;
		commentLabel: string;
		placeholder: string;
	}
> = {
	APPROVED: {
		title: 'Aprobar Reporte',
		description:
			'El reporte pasará a la cola de Servicios Generales para su asignación.',
		confirmLabel: 'Aprobar',
		commentLabel: 'Comentario (opcional)',
		placeholder: 'Escribe un comentario (5 a 500 caracteres)...',
		commentRequired: false,
	},
	REJECTED: {
		title: 'Rechazar Reporte',
		description:
			'El reporte será marcado como rechazado. Indica el motivo del rechazo.',
		confirmLabel: 'Rechazar',
		confirmVariant: 'danger',
		commentLabel: 'Motivo del rechazo',
		placeholder: 'Describe el motivo (mínimo 5 caracteres)...',
		commentRequired: true,
		commentMaxLength: 250,
	},
	IN_PROGRESS: {
		title: 'Iniciar Trabajo',
		description:
			'El estado del reporte cambiará a "En Progreso" y comenzará la atención del mantenimiento.',
		confirmLabel: 'Iniciar',
		commentLabel: 'Comentario (opcional)',
		placeholder: 'Escribe un comentario (5 a 500 caracteres)...',
		commentRequired: false,
	},
	RESOLVED: {
		title: 'Marcar como Resuelto',
		description:
			'Confirma que la falla o servicio ha sido resuelto por el personal técnico.',
		confirmLabel: 'Resolver',
		commentLabel: 'Comentario (opcional)',
		placeholder: 'Escribe un comentario (5 a 500 caracteres)...',
		commentRequired: false,
	},
	CLOSED: {
		title: 'Cerrar Reporte',
		description:
			'Verificarás y cerrarás el reporte resuelto. Esta acción es definitiva.',
		confirmLabel: 'Cerrar',
		commentLabel: 'Comentario (opcional)',
		placeholder: 'Escribe un comentario (5 a 500 caracteres)...',
		commentRequired: false,
	},
	REOPENED: {
		title: 'Reabrir Reporte',
		description:
			'El reporte volverá a estado "En Progreso" para que el técnico atienda las observaciones.',
		confirmLabel: 'Reabrir',
		confirmVariant: 'danger',
		commentLabel: 'Motivo de la reapertura',
		placeholder: 'Describe el motivo (5 a 500 caracteres)...',
		commentRequired: true,
		commentMaxLength: 500,
	},
	CANCELLED: {
		title: 'Cancelar Reporte',
		description:
			'El reporte será marcado como cancelado y ya no podrá ser atendido.',
		confirmLabel: 'Cancelar',
		commentLabel: 'Comentario (opcional)',
		placeholder: 'Escribe un comentario (5 a 500 caracteres)...',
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
	const [comment, setComment] = useState('');
	const [error, setError] = useState<string | undefined>(undefined);

	const config = TRANSITION_CONFIG[action];
	const maxLength = config.commentMaxLength ?? 500;

	const handleConfirm = () => {
		const trimmed = comment.trim();

		if (config.commentRequired && !trimmed) {
			setError('El motivo es obligatorio.');
			return;
		}

		if (trimmed) {
			if (trimmed.length < 5 || trimmed.length > maxLength) {
				setError(
					config.commentRequired
						? `El motivo debe tener entre 5 y ${maxLength} caracteres.`
						: `El comentario debe tener entre 5 y ${maxLength} caracteres.`,
				);
				return;
			}
		}

		onConfirm(trimmed || undefined);
	};

	return (
		<View style={styles.container}>
			<StyledText variant="bodyMedium" muted>
				{config.description}
			</StyledText>

			<Input hasError={!!error}>
				<View style={styles.labelRow}>
					<Input.Label className="mb-0">{config.commentLabel}</Input.Label>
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
						placeholder={config.placeholder}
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
					<Button.Text className="uppercase">Volver</Button.Text>
				</Button>
				<Button
					variant={config.confirmVariant}
					onPress={handleConfirm}
					disabled={isPending}
				>
					<Button.Text className="uppercase">
						{config.confirmLabel}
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
	return (
		<BottomSheet
			isOpen={isOpen}
			onClose={onClose}
			title={TRANSITION_CONFIG[action].title}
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
