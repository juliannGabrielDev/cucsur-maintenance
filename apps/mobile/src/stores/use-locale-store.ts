import {
	DEFAULT_LOCALE,
	LOCALE_STORAGE_KEY,
	isValidLocale,
	type Locale,
} from '@/i18n';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

interface LocaleState {
	locale: Locale;
	setLocale: (locale: Locale) => Promise<void>;
	restoreLocale: () => Promise<void>;
}

export const useLocaleStore = create<LocaleState>((set) => ({
	locale: DEFAULT_LOCALE,

	setLocale: async (locale) => {
		const nextLocale: Locale = isValidLocale(locale)
			? locale
			: DEFAULT_LOCALE;
		set({ locale: nextLocale });
		try {
			await SecureStore.setItemAsync(LOCALE_STORAGE_KEY, nextLocale);
		} catch (error) {
			console.error('Error saving locale preference:', error);
		}
	},

	restoreLocale: async () => {
		try {
			const stored = await SecureStore.getItemAsync(LOCALE_STORAGE_KEY);
			if (isValidLocale(stored)) {
				set({ locale: stored });
			}
		} catch {
			// Keep default 'es-MX' locale on storage error
		}
	},
}));
