export const SUPPORTED_LOCALES = ['es-MX', 'en'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'es-MX';

export const LOCALE_STORAGE_KEY = 'localePreference';

export type TranslationParams = Record<string, string | number>;

export type TranslationDictionary = Record<string, string>;
