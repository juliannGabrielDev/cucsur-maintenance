// composables/usePwa.ts
import { ref } from 'vue';

// Estado global y único
const installEvent = ref<any>(null);
const canInstall = ref(false);

if (typeof window !== 'undefined') {
	window.addEventListener('beforeinstallprompt', (e) => {
		// Evita que el navegador muestre su propio prompt automáticamente al inicio
		e.preventDefault();
		// Guarda el evento para usarlo después
		installEvent.value = e;
		canInstall.value = true;
	});

	window.addEventListener('appinstalled', () => {
		installEvent.value = null;
		canInstall.value = false;
	});
}

export const usePwa = () => {
	const installApp = async () => {
		if (!installEvent.value) return;

		// Muestra el prompt nativo guardado
		installEvent.value.prompt();

		// Espera la respuesta del usuario
		const { outcome } = await installEvent.value.userChoice;
		if (outcome === 'accepted') {
			installEvent.value = null;
			canInstall.value = false;
		}
	};

	return {
		canInstall,
		installApp,
	};
};
