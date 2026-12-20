# Sobrescribir Enlace Activo de Navegación Dinámicamente

Este documento explica cómo usar la implementación de sobrescritura de enlaces activos en la barra de navegación para subrutas dinámicas que no contienen el nombre del módulo en su URL (por ejemplo, `/manager/reports/[id]` en lugar de `/manager/reports/faults/[id]`).

---

## 1. El Problema

Cuando navegamos a una ruta de detalle compartida como `/manager/reports/[id]`, el componente de diseño (layout) no tiene forma de saber a través de la URL si se trata de una **Falla** o de un **Servicio**. Como resultado:

1. El enlace de la barra de navegación (como "Fallas" o "Servicios") pierde el estilo de activo (`navbar__link--active`).
2. El sistema cae en la ruta por defecto (`/manager`) e ilumina "Inicio".

---

## 2. La Solución: `useState` de Nuxt

Nuxt provee un estado global compartido y reactivo mediante `useState`. Usamos una variable de estado compartida llamada `active-navbar-href-override` para indicarle al layout cuál enlace debe marcar como activo.

### A. Configuración en el Layout (ej. `app/layouts/manager.vue`)

En el layout, debemos declarar el `useState` y verificar si tiene un valor antes de evaluar la ruta del navegador:

```typescript
// Declarar el estado compartido (inicializado en null)
const activeNavbarHrefOverride = useState<string | null>('active-navbar-href-override', () => null);

const isLinkActive = (href: string) => {
	// 1. Si hay un override activo, ignoramos la ruta del navegador y usamos el override
	if (activeNavbarHrefOverride.value) {
		return activeNavbarHrefOverride.value === href;
	}

	// 2. Lógica estándar basada en route.path...
	if (href === '/manager') {
		// ...
	}
	return route.path === href || route.path.startsWith(href + '/');
};
```

---

## 3. Uso en Componentes y Páginas (ej. `app/components/reports/ReportDetail.vue`)

Cuando la página o componente carga los datos (por ejemplo, después de consultar a la API), debe actualizar el estado de override. Además, **debe limpiar el estado cuando se desmonte** para evitar que afecte a otras páginas.

### Ejemplo de Implementación:

```vue
<script setup lang="ts">
	import { onUnmounted, watch } from 'vue';
	import { useRoute } from 'vue-router';

	const route = useRoute();

	// 1. Obtener la referencia al estado compartido
	const activeNavbarHrefOverride = useState<string | null>(
		'active-navbar-href-override',
		() => null,
	);

	// 2. Limpiar cualquier estado previo al inicializar
	activeNavbarHrefOverride.value = null;

	// 3. Reactivamente asignar el override al tener los datos
	watch(
		() => report.value,
		(newReport) => {
			if (newReport && route.path.startsWith('/manager')) {
				activeNavbarHrefOverride.value =
					newReport.type === 'FAULT' // O tu enum ReportType.FAULT
						? '/manager/reports/faults'
						: '/manager/reports/services';
			}
		},
		{ immediate: true },
	);

	// 4. IMPORTANTE: Limpiar el override al salir de la página
	onUnmounted(() => {
		if (route.path.startsWith('/manager')) {
			activeNavbarHrefOverride.value = null;
		}
	});
</script>
```

---

## 4. Buenas Prácticas y Casos Comunes

1. **Limpieza en `onUnmounted`:** Si olvidas limpiar el estado en `onUnmounted`, cuando el usuario navegue a "Inicio" u otra sección, la barra de navegación seguirá marcando como activa la sección del reporte anterior.
2. **Defensa en el montaje:** Siempre limpia el valor en la inicialización del componente (`activeNavbarHrefOverride.value = null`) por si acaso un componente anterior no completó la limpieza debido a un error crítico.
3. **Validación de rol/prefijo:** Al aplicar el override, asegúrate de comprobar si la ruta actual coincide con el contexto del layout (`route.path.startsWith('/manager')`). Esto previene que se sobrescriba la barra de navegación de otros roles (como técnicos o jefes de área) si comparten el mismo componente.
