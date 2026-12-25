import { onBeforeUnmount, onMounted, ref } from 'vue';

export function useNetworkStatus() {
	const isOffline = ref(false);

	function updateOnlineStatus() {
		isOffline.value = typeof navigator !== 'undefined' ? !navigator.onLine : false;
	}

	onMounted(() => {
		updateOnlineStatus();
		window.addEventListener('online', updateOnlineStatus);
		window.addEventListener('offline', updateOnlineStatus);
	});

	onBeforeUnmount(() => {
		window.removeEventListener('online', updateOnlineStatus);
		window.removeEventListener('offline', updateOnlineStatus);
	});

	return { isOffline };
}
