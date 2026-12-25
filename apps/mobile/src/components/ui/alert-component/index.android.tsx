import { brand } from '@/constants/theme';
import { AlertDialog, Host, Text, TextButton } from '@expo/ui/jetpack-compose';
import { AlertComponentProps } from './types';

export default function AlertComponent({
	visible,
	title,
	message,
	confirmText,
	cancelText,
	destructive,
	onConfirm,
	onDismiss,
}: AlertComponentProps) {
	if (!visible) return null;

	return (
		<Host
			matchContents
			style={{ position: 'absolute', width: 0, height: 0 }}
		>
			<AlertDialog onDismissRequest={onDismiss}>
				<AlertDialog.Title>
					<Text>{title}</Text>
				</AlertDialog.Title>
				{message && (
					<AlertDialog.Text>
						<Text>{message}</Text>
					</AlertDialog.Text>
				)}
				<AlertDialog.ConfirmButton>
					<TextButton onClick={onConfirm}>
						<Text color={destructive ? brand.danger : undefined}>
							{confirmText}
						</Text>
					</TextButton>
				</AlertDialog.ConfirmButton>
				{cancelText && (
					<AlertDialog.DismissButton>
						<TextButton onClick={onDismiss}>
							<Text>{cancelText}</Text>
						</TextButton>
					</AlertDialog.DismissButton>
				)}
			</AlertDialog>
		</Host>
	);
}
