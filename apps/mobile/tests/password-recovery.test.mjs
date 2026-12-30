import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadAuthSchema() {
	const file = new URL('../src/schemas/auth.zod.ts', import.meta.url);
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

test('CUCSUR-AUTH-045 · forgotPasswordSchema normalizes valid emails and rejects empty/invalid input', () => {
	const { forgotPasswordSchema } = loadAuthSchema();

	assert.deepEqual(
		forgotPasswordSchema.parse({ email: '  Docente@CUCSUR.udg.mx ' }),
		{ email: 'docente@cucsur.udg.mx' },
	);

	// Accepts any syntactically valid email so API non-enumeration handles eligibility
	assert.deepEqual(
		forgotPasswordSchema.parse({ email: 'externo@gmail.com' }),
		{ email: 'externo@gmail.com' },
	);

	assert.equal(forgotPasswordSchema.safeParse({ email: '' }).success, false);
	assert.equal(
		forgotPasswordSchema.safeParse({ email: '   ' }).success,
		false,
	);
	assert.equal(
		forgotPasswordSchema.safeParse({ email: 'no-es-correo' }).success,
		false,
	);
});
