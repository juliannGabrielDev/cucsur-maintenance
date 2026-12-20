const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
	const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
	const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
	const rawData = window.atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; ++i) {
		outputArray[i] = rawData.charCodeAt(i);
	}
	return outputArray;
};

export const useWebPush = () => {
	const { $api } = useNuxtApp();
	const config = useRuntimeConfig();

	const isSupported = ref(false);
	const isSubscribed = ref(false);
	const permission = ref<NotificationPermission>('default');

	const getRegistration = async (): Promise<ServiceWorkerRegistration | null> => {
		if (import.meta.server || !('serviceWorker' in navigator)) return null;

		let reg = await navigator.serviceWorker.getRegistration();
		if (!reg) {
			reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
		}

		const readyPromise = navigator.serviceWorker.ready;
		const timeoutPromise = new Promise<ServiceWorkerRegistration>((_, reject) =>
			setTimeout(() => reject(new Error('Timeout esperando Service Worker activo')), 4000),
		);

		return Promise.race([readyPromise, timeoutPromise]).catch(() => reg);
	};

	const syncSubscription = async (subscription: PushSubscription) => {
		const { endpoint, keys } = subscription.toJSON();
		await $api('/notifications/subscribe', {
			method: 'POST',
			body: { endpoint, keys },
		});
	};

	const checkStatus = async () => {
		if (import.meta.server) return;

		isSupported.value =
			'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
		if (!isSupported.value) return;

		permission.value = Notification.permission;

		try {
			const registration = await getRegistration();
			if (registration) {
				const subscription = await registration.pushManager.getSubscription();
				if (subscription) {
					await syncSubscription(subscription);
				}
				isSubscribed.value = !!subscription;
			}
		} catch (error) {
			console.error('Error consultando la suscripción push:', error);
		}
	};

	/**
	 * Pide permiso y registra la suscripción en el backend.
	 * Debe llamarse dentro de un gesto del usuario (click).
	 */
	const subscribe = async (): Promise<boolean> => {
		if (!isSupported.value) {
			throw new Error('Web Push no está soportado en este navegador.');
		}

		const perm = await Notification.requestPermission();
		permission.value = perm;
		if (perm !== 'granted') return false;

		const registration = await getRegistration();
		if (!registration) {
			throw new Error('No se pudo inicializar el Service Worker.');
		}

		let subscription = await registration.pushManager.getSubscription();
		const isNew = !subscription;

		if (!subscription) {
			const publicKey = config.public.vapidPublicKey as string;
			if (!publicKey) {
				throw new Error('Falta la VAPID public key en la configuración.');
			}

			subscription = await registration.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: urlBase64ToUint8Array(publicKey),
			});
		}

		try {
			await syncSubscription(subscription);
		} catch (error) {
			if (isNew) await subscription.unsubscribe().catch(() => {});
			throw error;
		}

		isSubscribed.value = true;
		return true;
	};

	const unsubscribe = async (): Promise<boolean> => {
		if (import.meta.server || !isSupported.value) return false;

		const registration = await getRegistration();
		if (!registration) return false;

		const subscription = await registration.pushManager.getSubscription();
		if (!subscription) {
			isSubscribed.value = false;
			return false;
		}

		await $api('/notifications/unsubscribe', {
			method: 'DELETE',
			body: { endpoint: subscription.endpoint },
		});

		await subscription.unsubscribe();
		isSubscribed.value = false;
		return true;
	};

	const sendTestPush = async () => {
		return $api('/notifications/push-test', {
			method: 'POST',
		});
	};

	return {
		isSupported,
		isSubscribed,
		permission,
		subscribe,
		unsubscribe,
		sendTestPush,
		checkStatus,
	};
};
