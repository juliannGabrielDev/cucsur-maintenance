import {
	THEME_PREFERENCE_STORAGE_KEY,
	ThemePreference,
	isValidThemePreference,
} from '@/utils/settings';
import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';
import { Uniwind } from 'uniwind';
import { create } from 'zustand';

interface ThemeState {
	preference: ThemePreference;
	setPreference: (preference: ThemePreference) => Promise<void>;
	restorePreference: () => Promise<void>;
}

function applyThemePreference(preference: ThemePreference) {
	try {
		Uniwind.setTheme(preference);
	} catch {
		// Ignore if Uniwind theme registry is not ready (e.g. non-native tests)
	}
	try {
		if (typeof Appearance.setColorScheme === 'function') {
			Appearance.setColorScheme(
				preference === 'system' ? 'unspecified' : preference,
			);
		}
	} catch {
		// Ignore unsupported platform overrides
	}
}

export const useThemeStore = create<ThemeState>((set) => ({
	preference: 'system',

	setPreference: async (preference) => {
		set({ preference });
		applyThemePreference(preference);
		try {
			await SecureStore.setItemAsync(
				THEME_PREFERENCE_STORAGE_KEY,
				preference,
			);
		} catch (error) {
			console.error('Error guardando preferencia de tema:', error);
		}
	},

	restorePreference: async () => {
		try {
			const stored = await SecureStore.getItemAsync(
				THEME_PREFERENCE_STORAGE_KEY,
			);
			if (isValidThemePreference(stored)) {
				set({ preference: stored });
				applyThemePreference(stored);
			}
		} catch {
			// Keep default 'system' preference on storage error
		}
	},
}));
