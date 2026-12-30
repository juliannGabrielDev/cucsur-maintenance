import { en } from './en';
import { esMX, type TranslationKey } from './es-MX';
import {
	DEFAULT_LOCALE,
	LOCALE_STORAGE_KEY,
	SUPPORTED_LOCALES,
	type Locale,
	type TranslationParams,
} from './types';

export {
	DEFAULT_LOCALE,
	LOCALE_STORAGE_KEY,
	SUPPORTED_LOCALES,
	en,
	esMX,
	type Locale,
	type TranslationKey,
	type TranslationParams,
};

export const dictionaries: Record<Locale, Record<TranslationKey, string>> = {
	'es-MX': esMX,
	en,
};

export function isValidLocale(value: unknown): value is Locale {
	return value === 'es-MX' || value === 'en';
}

export function getIntlLocale(locale: Locale = DEFAULT_LOCALE): string {
	return locale === 'en' ? 'en-US' : 'es-MX';
}

export function translate(
	locale: Locale | string | undefined,
	key: TranslationKey,
	params?: TranslationParams,
): string {
	const resolvedLocale: Locale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
	const template =
		dictionaries[resolvedLocale]?.[key] ??
		dictionaries[DEFAULT_LOCALE][key] ??
		String(key);

	if (!params) {
		return template;
	}

	return template.replace(/\{(\w+)\}/g, (match, token: string) => {
		if (Object.prototype.hasOwnProperty.call(params, token)) {
			return String(params[token]);
		}
		return match;
	});
}
