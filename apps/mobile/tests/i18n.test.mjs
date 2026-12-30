import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cache = new Map();

function loadTsModule(relativePath) {
	const fullPath = path.resolve(__dirname, relativePath);
	if (cache.has(fullPath)) return cache.get(fullPath);

	const source = fs.readFileSync(fullPath, 'utf8');
	const { outputText } = ts.transpileModule(source, {
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
		},
	});

	const mod = { exports: {} };
	cache.set(fullPath, mod.exports);

	const localRequire = (specifier) => {
		if (specifier.startsWith('./') || specifier.startsWith('../')) {
			const base = path.resolve(path.dirname(fullPath), specifier);
			const candidates = [
				`${base}.ts`,
				path.join(base, 'index.ts'),
			];
			for (const candidate of candidates) {
				if (fs.existsSync(candidate)) {
					return loadTsModule(path.relative(__dirname, candidate));
				}
			}
		}
		return require(specifier);
	};

	const fn = new Function('require', 'module', 'exports', outputText);
	fn(localRequire, mod, mod.exports);
	cache.set(fullPath, mod.exports);
	return mod.exports;
}

function extractPlaceholders(value) {
	return [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

test('CUCSUR-WEB-050 · es-MX and en dictionaries have exact key parity and non-empty values', () => {
	const { esMX, en } = loadTsModule('../src/i18n/index.ts');

	const esKeys = Object.keys(esMX).sort();
	const enKeys = Object.keys(en).sort();

	assert.ok(esKeys.length > 0, 'es-MX dictionary should not be empty');
	assert.deepEqual(enKeys, esKeys, 'en and es-MX must share exact keys');

	for (const key of esKeys) {
		assert.equal(typeof esMX[key], 'string', `es-MX.${key} must be string`);
		assert.equal(typeof en[key], 'string', `en.${key} must be string`);
		assert.ok(esMX[key].trim().length > 0, `es-MX.${key} must be non-empty`);
		assert.ok(en[key].trim().length > 0, `en.${key} must be non-empty`);
		assert.deepEqual(
			extractPlaceholders(en[key]),
			extractPlaceholders(esMX[key]),
			`Placeholders must match for key "${key}"`,
		);
	}
});

test('CUCSUR-WEB-050 · isValidLocale and getIntlLocale handle supported and invalid inputs', () => {
	const { isValidLocale, getIntlLocale, DEFAULT_LOCALE } = loadTsModule(
		'../src/i18n/index.ts',
	);

	assert.equal(DEFAULT_LOCALE, 'es-MX');
	assert.equal(isValidLocale('es-MX'), true);
	assert.equal(isValidLocale('en'), true);
	assert.equal(isValidLocale('es'), false);
	assert.equal(isValidLocale('en-US'), false);
	assert.equal(isValidLocale(''), false);
	assert.equal(isValidLocale(null), false);
	assert.equal(isValidLocale(undefined), false);

	assert.equal(getIntlLocale('es-MX'), 'es-MX');
	assert.equal(getIntlLocale('en'), 'en-US');
	assert.equal(getIntlLocale(), 'es-MX');
});

test('CUCSUR-WEB-050 · translate supports es-MX, en, interpolation, and safe fallbacks', () => {
	const { translate } = loadTsModule('../src/i18n/index.ts');

	assert.equal(translate('es-MX', 'settings.title'), 'Configuración');
	assert.equal(translate('en', 'settings.title'), 'Settings');

	assert.equal(
		translate('es-MX', 'register.stepProgress', { step: 2, total: 3 }),
		'Paso 2 de 3',
	);
	assert.equal(
		translate('en', 'register.stepProgress', { step: 2, total: 3 }),
		'Step 2 of 3',
	);

	// Unknown placeholder stays intact
	assert.equal(
		translate('en', 'settings.sessionStartedAt', {}),
		'Started {date}',
	);

	// Invalid locale falls back to es-MX
	assert.equal(translate('fr', 'settings.title'), 'Configuración');
	assert.equal(translate(undefined, 'settings.title'), 'Configuración');

	// Missing key falls back to key string
	assert.equal(translate('en', 'non.existent.key'), 'non.existent.key');
});

test('CUCSUR-WEB-050 · formatSessionDate supports optional es-MX and en locales', () => {
	const { formatSessionDate } = loadTsModule('../src/utils/settings.ts');

	const iso = '2026-12-30T15:30:00.000Z';
	const esDate = formatSessionDate(iso, 'es-MX');
	const enDate = formatSessionDate(iso, 'en');
	const defaultDate = formatSessionDate(iso);

	assert.equal(defaultDate, esDate);
	assert.ok(esDate.includes('2026'));
	assert.ok(enDate.includes('2026'));
});
