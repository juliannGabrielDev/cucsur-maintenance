/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching';

declare const self: ServiceWorkerGlobalScope;

// Activa la nueva versión del SW sin esperar a cerrar pestañas (registerType: autoUpdate)
self.skipWaiting();
self.addEventListener('activate', (event) => {
	event.waitUntil(self.clients.claim());
});

// Precaching inyectado por Workbox en el build
precacheAndRoute(self.__WB_MANIFEST);

const DEFAULT_ICON = '/favicon/web-app-manifest-192x192.png';
const DEFAULT_URL = '/member/notifications';

interface PushPayload {
	title?: string;
	body?: string;
	message?: string;
	icon?: string;
	url?: string;
	reportId?: string | null;
	report?: { id?: string | null } | null;
	data?: {
		url?: string;
		reportId?: string | null;
		report?: { id?: string | null } | null;
	};
}

function resolveTargetUrl(data: PushPayload): { url: string; reportId: string | null } {
	const reportId =
		data.reportId ??
		data.data?.reportId ??
		data.report?.id ??
		data.data?.report?.id ??
		null;
	const rawUrl = data.url ?? data.data?.url;

	if (reportId) {
		return { url: `/member/reports/${reportId}`, reportId };
	}

	if (rawUrl && rawUrl !== '/') {
		return { url: rawUrl, reportId: null };
	}

	return { url: DEFAULT_URL, reportId: null };
}

// 1. Push en segundo plano (app cerrada o en background)
self.addEventListener('push', (event) => {
	let data: PushPayload = {};
	try {
		data = event.data?.json() ?? {};
	} catch {
		data = { body: event.data?.text() ?? '' };
	}

	const { url, reportId } = resolveTargetUrl(data);

	const options: NotificationOptions = {
		body: data.body ?? data.message ?? '',
		icon: data.icon ?? DEFAULT_ICON,
		badge: DEFAULT_ICON,
		data: {
			url,
			reportId,
		},
		// Agrupa/reemplaza notificaciones del mismo reporte
		tag: reportId ? `report-${reportId}` : 'general-notification',
	};

	event.waitUntil(
		self.registration.showNotification(data.title ?? 'Nueva notificación', options),
	);
});

// 2. Click en la notificación del sistema operativo
self.addEventListener('notificationclick', (event) => {
	event.notification.close();

	const notifData = (event.notification.data ?? {}) as {
		url?: string;
		reportId?: string | null;
	};
	const target = notifData.reportId
		? `/member/reports/${notifData.reportId}`
		: notifData.url && notifData.url !== '/'
			? notifData.url
			: DEFAULT_URL;
	const targetUrl = new URL(target, self.location.origin).href;

	event.waitUntil(
		(async () => {
			const windowClients = await self.clients.matchAll({
				type: 'window',
				includeUncontrolled: true,
			});

			// Si hay alguna pestaña abierta, la enfocamos y navegamos al reporte
			const firstClient = windowClients[0] as WindowClient | undefined;
			if (firstClient) {
				await firstClient.focus();
				await firstClient.navigate(targetUrl);
				return;
			}

			// Si la app estaba cerrada, abrimos una ventana nueva
			await self.clients.openWindow(targetUrl);
		})(),
	);
});
