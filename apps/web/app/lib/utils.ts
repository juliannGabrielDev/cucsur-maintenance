import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const formatDateShort = (dateStr?: string | null) => {
	if (!dateStr) return '—';
	const date = new Date(dateStr);
	return new Intl.DateTimeFormat('es-ES', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	}).format(date);
};

export const formatDateTime = (dateStr?: string | null) => {
	if (!dateStr) return '—';
	const date = new Date(dateStr);

	if (isNaN(date.getTime())) return '—';

	return new Intl.DateTimeFormat('es-ES', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).format(date);
};
