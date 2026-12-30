import AlertComponent from '@/components/ui/alert-component';
import { useT } from '@/hooks/use-t';
import {
	AlertQueueItem,
	dequeueAlert,
	enqueueAlert,
} from '@/utils/alert-queue';
import React, { createContext, useCallback, useContext, useState } from 'react';

export interface AlertOptions {
	message?: string;
	confirmText?: string;
	cancelText?: string;
	onConfirm?: () => void;
	onCancel?: () => void;
	destructive?: boolean;
}

interface AlertContextType {
	showAlert: (title: string, options?: AlertOptions) => void;
	hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: React.ReactNode }) {
	const [queue, setQueue] = useState<AlertQueueItem<AlertOptions>[]>([]);
	const { t } = useT();

	const current = queue[0];
	const visible = Boolean(current);

	const showAlert = useCallback((titleStr: string, opts?: AlertOptions) => {
		setQueue((prev) => enqueueAlert(prev, { title: titleStr, options: opts }));
	}, []);

	const dismissCurrent = useCallback((runCallback: 'confirm' | 'cancel') => {
		setQueue((prev) => {
			const active = prev[0];
			if (active) {
				if (runCallback === 'confirm' && active.options?.onConfirm) {
					queueMicrotask(active.options.onConfirm);
				} else if (runCallback === 'cancel' && active.options?.onCancel) {
					queueMicrotask(active.options.onCancel);
				}
			}
			return dequeueAlert(prev);
		});
	}, []);

	const hideAlert = useCallback(() => {
		dismissCurrent('cancel');
	}, [dismissCurrent]);

	const handleConfirm = useCallback(() => {
		dismissCurrent('confirm');
	}, [dismissCurrent]);

	const handleDismiss = useCallback(() => {
		dismissCurrent('cancel');
	}, [dismissCurrent]);

	return (
		<AlertContext.Provider value={{ showAlert, hideAlert }}>
			{children}
			<AlertComponent
				visible={visible}
				title={current?.title ?? ''}
				message={current?.options?.message}
				confirmText={current?.options?.confirmText || t('ui.alertAccept')}
				cancelText={current?.options?.cancelText}
				destructive={current?.options?.destructive}
				onConfirm={handleConfirm}
				onDismiss={handleDismiss}
			/>
		</AlertContext.Provider>
	);
}

export function useCustomAlert() {
	const context = useContext(AlertContext);
	if (!context) {
		throw new Error('useCustomAlert must be used within an AlertProvider');
	}
	return context;
}
