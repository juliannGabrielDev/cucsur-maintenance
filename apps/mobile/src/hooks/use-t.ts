import {
	getIntlLocale,
	translate,
	type Locale,
	type TranslationKey,
	type TranslationParams,
} from '@/i18n';
import { useLocaleStore } from '@/stores/use-locale-store';
import { useCallback } from 'react';

export function useT() {
	const locale = useLocaleStore((state) => state.locale);
	const setLocale = useLocaleStore((state) => state.setLocale);

	const t = useCallback(
		(key: TranslationKey, params?: TranslationParams) =>
			translate(locale, key, params),
		[locale],
	);

	return {
		t,
		locale: locale as Locale,
		intlLocale: getIntlLocale(locale),
		setLocale,
	};
}
