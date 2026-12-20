# Implementación de PWA: Screenshots e Instalación Personalizada

Este documento sirve como guía/nota para implementar el flujo enriquecido de instalación de la PWA (Richer PWA Install UI) y la instalación personalizada controlada por código en Nuxt 3.

---

## 1. Richer PWA Install UI (Nativo del Navegador)

Para habilitar la ventana de instalación enriquecida con imágenes y descripción, edita [nuxt.config.ts](file:///home/juliann/dev/reportes-web/nuxt.config.ts) bajo la clave `pwa.manifest`:

```typescript
pwa: {
	manifest: {
		// ... otros campos (nombre, descripción, etc.)
		screenshots: [
			{
				src: '/screenshots/desktop-home.png',
				sizes: '1280x720',
				type: 'image/png',
				form_factor: 'wide',
				label: 'Pantalla principal en Escritorio',
			},
			{
				src: '/screenshots/mobile-home.png',
				sizes: '750x1334',
				type: 'image/png',
				form_factor: 'narrow',
				label: 'Pantalla principal en Móvil',
			},
		];
	}
}
```

> [!NOTE]
>
> - Las imágenes deben guardarse en la carpeta pública del proyecto, por ejemplo: `public/screenshots/desktop-home.png`.
> - La propiedad `form_factor` con valor `"wide"` es requerida para escritorios. Para móviles, puedes omitirla o usar `"narrow"`.

---

## 2. Instalación Personalizada (Custom Install Banner/Button)

Los navegadores móviles y de escritorio disparan el evento `beforeinstallprompt` cuando detectan que una aplicación cumple los requisitos de PWA y puede instalarse. Podemos capturar este evento para mostrar un botón propio en la interfaz.

### Ejemplo de Composable de Reactividad (`composables/usePwaInstall.ts`)

Puedes crear un composable sencillo para manejar el estado del prompt de instalación de forma global o local:

```typescript
import { ref, onMounted, onUnmounted } from 'vue';

export const usePwaInstall = () => {
	const installPrompt = ref<any>(null);
	const isInstallable = ref(false);

	const handlePrompt = (e: Event) => {
		// Prevenir que el navegador muestre su banner automático por defecto
		e.preventDefault();
		// Guardar el evento para dispararlo después
		installPrompt.value = e;
		isInstallable.value = true;
	};

	const triggerInstall = async () => {
		if (!installPrompt.value) return;

		// Mostrar el prompt nativo
		installPrompt.value.prompt();

		// Esperar la respuesta del usuario
		const { outcome } = await installPrompt.value.userChoice;
		console.log(`Usuario eligió instalar: ${outcome}`);

		// Limpiar el prompt ya usado
		installPrompt.value = null;
		isInstallable.value = false;
	};

	onMounted(() => {
		window.addEventListener('beforeinstallprompt', handlePrompt);
	});

	onUnmounted(() => {
		window.removeEventListener('beforeinstallprompt', handlePrompt);
	});

	return {
		isInstallable,
		triggerInstall,
	};
};
```

### Ejemplo de Uso en un Componente/Layout (`components/PwaInstallBanner.vue`)

```vue
<script setup lang="ts">
	const { isInstallable, triggerInstall } = usePwaInstall();
</script>

<template>
	<div
		v-if="isInstallable"
		class="fixed right-4 bottom-4 z-50 flex items-center gap-4 rounded-lg bg-blue-600 p-4 text-white shadow-lg transition-all"
	>
		<div>
			<p class="font-bold">¡Instala la App!</p>
			<p class="text-xs opacity-90">Accede más rápido desde tu pantalla de inicio.</p>
		</div>
		<button
			@click="triggerInstall"
			class="rounded bg-white px-3 py-1.5 text-sm font-semibold text-blue-600 transition-colors hover:bg-gray-100"
		>
			Instalar
		</button>
	</div>
</template>
```
