import { useEffect, useState } from 'react';

/**
 * Hook reutilizable para aplicar un retardo (debounce) a un valor que cambia con frecuencia (ej. búsqueda).
 *
 * @param value Valor a aplicar debounce
 * @param delay Tiempo de espera en ms (por defecto 500ms)
 */
export function useDebounce<T>(value: T, delay: number = 500): T {
	const [debouncedValue, setDebouncedValue] = useState<T>(value);

	useEffect(() => {
		const timer = setTimeout(() => {
			setDebouncedValue(value);
		}, delay);

		return () => {
			clearTimeout(timer);
		};
	}, [value, delay]);

	return debouncedValue;
}
