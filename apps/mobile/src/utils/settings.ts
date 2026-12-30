export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_PREFERENCE_STORAGE_KEY = 'themePreference';

export interface ThemeOption {
	value: ThemePreference;
	label: string;
	description: string;
	icon: 'sunny-outline' | 'moon-outline' | 'contrast-outline';
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
	{
		value: 'light',
		label: 'Claro',
		description: 'Fondo luminoso',
		icon: 'sunny-outline',
	},
	{
		value: 'dark',
		label: 'Oscuro',
		description: 'Menor brillo',
		icon: 'moon-outline',
	},
	{
		value: 'system',
		label: 'Sistema',
		description: 'Según tu equipo',
		icon: 'contrast-outline',
	},
];

export function isValidThemePreference(
	value: unknown,
): value is ThemePreference {
	return value === 'light' || value === 'dark' || value === 'system';
}

export function formatSessionDate(
	iso: string,
	locale: 'es-MX' | 'en' = 'es-MX',
): string {
	try {
		const intlLocale = locale === 'en' ? 'en-US' : 'es-MX';
		return new Intl.DateTimeFormat(intlLocale, {
			dateStyle: 'medium',
			timeStyle: 'short',
		}).format(new Date(iso));
	} catch {
		return iso;
	}
}

export function getSessionIconName(
	deviceLabel?: string | null,
): 'phone-portrait-outline' | 'laptop-outline' {
	if (deviceLabel && /mobile|android|ios|iphone|ipad/i.test(deviceLabel)) {
		return 'phone-portrait-outline';
	}
	return 'laptop-outline';
}

export function resolveMobileDeviceLabel(params: {
	os: string;
	modelName?: string | null;
	brand?: string | null;
}): string {
	const osLabel =
		params.os === 'ios'
			? 'iOS'
			: params.os === 'android'
				? 'Android'
				: params.os === 'web'
					? 'Web'
					: 'Móvil';
	const model = params.modelName?.trim();
	const brand = params.brand?.trim();

	if (model) {
		const prefix =
			brand && !model.toLowerCase().includes(brand.toLowerCase())
				? `${brand} ${model}`
				: model;
		return `Mobile · ${prefix} (${osLabel})`;
	}
	return `Mobile App (${osLabel})`;
}
