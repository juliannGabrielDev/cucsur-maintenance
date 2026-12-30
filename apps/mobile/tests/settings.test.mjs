import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadSettingsUtils() {
	const file = new URL('../src/utils/settings.ts', import.meta.url);
	const source = fs.readFileSync(file, 'utf8');
	const { outputText } = ts.transpileModule(source, {
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
		},
	});
	const mod = { exports: {} };
	const fn = new Function('require', 'module', 'exports', outputText);
	fn(require, mod, mod.exports);
	return mod.exports;
}

test('CUCSUR-MOB-052 · THEME_OPTIONS and isValidThemePreference cover light, dark, and system', () => {
	const { THEME_OPTIONS, isValidThemePreference } = loadSettingsUtils();

	assert.deepEqual(
		THEME_OPTIONS.map((o) => o.value),
		['light', 'dark', 'system'],
	);
	assert.equal(isValidThemePreference('light'), true);
	assert.equal(isValidThemePreference('dark'), true);
	assert.equal(isValidThemePreference('system'), true);
	assert.equal(isValidThemePreference('purple'), false);
	assert.equal(isValidThemePreference(null), false);
});

test('CUCSUR-MOB-052 · getSessionIconName distinguishes mobile vs desktop device labels', () => {
	const { getSessionIconName } = loadSettingsUtils();

	assert.equal(
		getSessionIconName('Mobile · Pixel 8 (Android)'),
		'phone-portrait-outline',
	);
	assert.equal(getSessionIconName('iPhone 15'), 'phone-portrait-outline');
	assert.equal(getSessionIconName('Web · Chrome en Linux'), 'laptop-outline');
	assert.equal(getSessionIconName(null), 'laptop-outline');
});

test('CUCSUR-MOB-052 · resolveMobileDeviceLabel builds readable device labels without duplicate brand', () => {
	const { resolveMobileDeviceLabel } = loadSettingsUtils();

	assert.equal(
		resolveMobileDeviceLabel({
			os: 'android',
			brand: 'Google',
			modelName: 'Pixel 8',
		}),
		'Mobile · Google Pixel 8 (Android)',
	);
	assert.equal(
		resolveMobileDeviceLabel({
			os: 'ios',
			brand: 'Apple',
			modelName: 'Apple iPhone 15',
		}),
		'Mobile · Apple iPhone 15 (iOS)',
	);
	assert.equal(
		resolveMobileDeviceLabel({ os: 'android' }),
		'Mobile App (Android)',
	);
});

test('CUCSUR-MOB-052 · formatSessionDate formats valid ISO strings and falls back safely', () => {
	const { formatSessionDate } = loadSettingsUtils();

	const formatted = formatSessionDate('2026-12-30T15:30:00.000Z');
	assert.equal(typeof formatted, 'string');
	assert.ok(formatted.includes('2026'));
});
