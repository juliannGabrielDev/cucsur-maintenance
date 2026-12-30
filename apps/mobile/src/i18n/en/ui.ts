import type { ui as esUi } from '../es-MX/ui';

export const ui: Record<keyof typeof esUi, string> = {
	// FilterDrawerBar
	'ui.filters': 'Filters',
	'ui.clearFilters': 'Clear',
	'ui.apply': 'Apply',
	'ui.viewResults': 'View {count} results',

	// Select
	'ui.selectPlaceholder': 'Select an option...',
	'ui.selectOptionTitle': 'Select option',

	// PasswordInput
	'ui.showPassword': 'Show password',
	'ui.hidePassword': 'Hide password',

	// AlertProvider
	'ui.alertAccept': 'OK',

	// AvatarEditor
	'avatar.editorTitle': 'Customize your Avatar!',
	'avatar.random': 'Random',
	'avatar.slot.head': 'Hair',
	'avatar.slot.body': 'Outfit',
	'avatar.slot.glasses': 'Glasses',
	'avatar.slot.cat': 'Pet',
	'avatar.slot.item': 'Accessory',
	'avatar.color.skin': 'Skin',
	'avatar.color.hair': 'Hair',
	'avatar.color.clothes': 'Outfit',
	'avatar.color.background': 'Background',
	'avatar.colorLabel': '{name} color',
	'avatar.optionFallback': 'Option {num}',
};
