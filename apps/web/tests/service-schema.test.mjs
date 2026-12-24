import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const appDir = path.resolve(import.meta.dirname, '../app');

function transpileStringEnums(source) {
	return source.replace(/export enum (\w+) \{([^}]*)\}/g, (_match, name, body) => {
		const entries = body
			.split(',')
			.map((line) => line.trim())
			.filter(Boolean)
			.map((line) => line.replace(/(\w+)\s*=\s*/, '$1: '));
		return `export const ${name} = { ${entries.join(', ')} };`;
	});
}

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith('~/')) {
			const target = path.join(appDir, specifier.slice(2));
			const withExt = /\.(?:[cm]?ts|[cm]?js)$/.test(target) ? target : `${target}.ts`;
			return {
				url: pathToFileURL(withExt).href,
				shortCircuit: true,
			};
		}
		return nextResolve(specifier, context);
	},
	load(url, context, nextLoad) {
		if (url.endsWith('/app/types/domain.types.ts')) {
			const source = fs.readFileSync(fileURLToPath(url), 'utf8');
			return {
				format: 'module',
				source: transpileStringEnums(source).replace(/^export type .*$/gm, ''),
				shortCircuit: true,
			};
		}
		return nextLoad(url, context);
	},
});

const { CreateFaultSchema, CreateServiceSchema } = await import('../app/schemas/reports.zod.ts');

const baseService = {
	type: 'SERVICE_REQUEST',
	category: 'WATER',
	subject: 'Garrafón vacío',
	sede: 'CUCSUR_AUTLAN',
	location: 'Edificio A, planta baja',
};

const baseFault = {
	type: 'FAULT',
	category: 'ELECTRICAL',
	subject: 'Lámpara quemada',
	sede: 'CUCSUR_AUTLAN',
	location: 'Edificio A, aula 101',
	impact: 'LOW',
};

test('CreateServiceSchema rejects missing, empty, and whitespace-only descriptions', () => {
	const cases = [
		{ name: 'missing description', input: { ...baseService } },
		{ name: 'empty description', input: { ...baseService, description: '' } },
		{ name: 'whitespace-only description', input: { ...baseService, description: '   ' } },
		{ name: 'tabs and newlines only', input: { ...baseService, description: ' \t\n ' } },
	];

	for (const { name, input } of cases) {
		const result = CreateServiceSchema.safeParse(input);
		assert.equal(result.success, false, `Expected failure for ${name}`);
		const issue = result.error.issues.find((i) => i.path[0] === 'description');
		assert.ok(issue, `Expected description issue for ${name}`);
		assert.equal(issue.message, 'Describe el servicio que necesitas.');
	}
});

test('CreateServiceSchema accepts and trims valid descriptions', () => {
	const result = CreateServiceSchema.safeParse({
		...baseService,
		description: '  Necesito un garrafón en la coordinación.  ',
	});
	assert.equal(result.success, true);
	assert.equal(result.data.description, 'Necesito un garrafón en la coordinación.');
});

test('CreateFaultSchema keeps requiring a description without regressing valid faults', () => {
	const valid = CreateFaultSchema.safeParse({
		...baseFault,
		description: 'La lámpara del fondo parpadea.',
	});
	assert.equal(valid.success, true);

	const missing = CreateFaultSchema.safeParse({ ...baseFault });
	assert.equal(missing.success, false);
	assert.ok(missing.error.issues.some((i) => i.path[0] === 'description'));

	const empty = CreateFaultSchema.safeParse({ ...baseFault, description: '' });
	assert.equal(empty.success, false);
	assert.ok(empty.error.issues.some((i) => i.path[0] === 'description'));
});
