import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * @description Utility function to merge tailwind classes with clsx and tailwind-merge.
 */
export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/**
 * @description Format a date to a string with the format "Se unió en [month] [year]"
 * @param {string | Date} createdAt - The date to format
 * @returns {string} The formatted date
 */
export function formatJoinDate(
	createdAt?: string | Date,
	locale: 'es-MX' | 'en' = 'es-MX',
): string {
	if (!createdAt) {
		return locale === 'en' ? 'Unknown date' : 'Fecha desconocida';
	}
	const date = new Date(createdAt);
	const intlLocale = locale === 'en' ? 'en-US' : 'es-MX';
	const formatter = new Intl.DateTimeFormat(intlLocale, {
		month: 'long',
		year: 'numeric',
	});
	const formatted = formatter.format(date);
	const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
	return locale === 'en' ? `Joined ${capitalized}` : `Se unió en ${capitalized}`;
}

/**
 * @description Format a date to a string with the format "Creado en [month] de [year]"
 * @param {string | Date} createdAt - The date to format
 * @returns {string} The formatted date
 */
export function formatCreatedDate(
	createdAt?: string | Date,
	locale: 'es-MX' | 'en' = 'es-MX',
): string {
	if (!createdAt) {
		return locale === 'en' ? 'Unknown date' : 'Fecha desconocida';
	}
	const date = new Date(createdAt);
	const intlLocale = locale === 'en' ? 'en-US' : 'es-MX';
	const formatter = new Intl.DateTimeFormat(intlLocale, {
		month: 'long',
		year: 'numeric',
	});
	const formatted = formatter.format(date);
	const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
	return locale === 'en' ? `Created ${capitalized}` : `Creado en ${capitalized}`;
}

/**
 * @description Format a date to a string with the format "dd/mm/yyyy, hh:mm"
 * @param {string | Date} createdAt - The date to format
 * @returns {string} The formatted date
 */
export function formatReportDate(
	createdAt?: string | Date,
	locale: 'es-MX' | 'en' = 'es-MX',
): string {
	if (!createdAt) {
		return locale === 'en' ? 'Unknown date' : 'Fecha desconocida';
	}
	const date = new Date(createdAt);
	const intlLocale = locale === 'en' ? 'en-US' : 'es-MX';
	const formatter = new Intl.DateTimeFormat(intlLocale, {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});
	const formatted = formatter.format(date);
	return formatted.replace(',', '');
}
