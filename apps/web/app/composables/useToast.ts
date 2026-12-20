import { ref } from 'vue';

export interface ToastOptions {
	message: string;
	duration?: number;
	actionLabel?: string;
	onAction?: () => void;
	onClose?: () => void;
}

const isVisible = ref(false);
const message = ref('');
const duration = ref(5);
const actionLabel = ref('');
let actionHandler: (() => void) | null = null;
let closeHandler: (() => void) | null = null;

export const useToast = () => {
	const showToast = (options: ToastOptions | string) => {
		if (typeof options === 'string') {
			message.value = options;
			duration.value = 5;
			actionLabel.value = '';
			actionHandler = null;
			closeHandler = null;
		} else {
			message.value = options.message;
			duration.value = options.duration ?? 5;
			actionLabel.value = options.actionLabel ?? '';
			actionHandler = options.onAction ?? null;
			closeHandler = options.onClose ?? null;
		}
		isVisible.value = true;
	};

	const hideToast = () => {
		isVisible.value = false;
	};

	const handleAction = () => {
		if (actionHandler) {
			actionHandler();
		}
	};

	const handleClose = () => {
		if (closeHandler) {
			closeHandler();
		}
	};

	return {
		isVisible,
		message,
		duration,
		actionLabel,
		showToast,
		hideToast,
		handleAction,
		handleClose,
	};
};
