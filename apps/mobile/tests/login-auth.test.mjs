import assert from 'node:assert/strict';
import test from 'node:test';
import { loginSchema } from '../src/schemas/auth.zod.ts';
import { getLoginErrorMessage } from '../src/utils/auth-error.ts';

test('loginSchema reports required error before format error for empty/whitespace email', () => {
	for (const email of ['', '   ', '\t\n']) {
		const result = loginSchema.safeParse({ email, password: 'secret' });
		assert.equal(result.success, false);
		const issue = result.error.issues.find((i) => i.path[0] === 'email');
		assert.ok(issue);
		assert.equal(issue.message, 'El correo electrónico es obligatorio.');
	}
});

test('loginSchema reports format error for malformed email and domain error for non-UdeG email', () => {
	const malformed = loginSchema.safeParse({ email: 'j', password: 'secret' });
	assert.equal(malformed.success, false);
	assert.equal(
		malformed.error.issues.find((i) => i.path[0] === 'email')?.message,
		'Ingresa un correo electrónico válido.',
	);

	const external = loginSchema.safeParse({
		email: 'juan@gmail.com',
		password: 'secret',
	});
	assert.equal(external.success, false);
	assert.equal(
		external.error.issues.find((i) => i.path[0] === 'email')?.message,
		'Debe ingresar un correo institucional válido (red UdeG).',
	);
});

test('loginSchema trims and lowercases valid UdeG email and requires password', () => {
	const valid = loginSchema.safeParse({
		email: '  Juan.Perez@CUCSUR.UDG.MX  ',
		password: 'secret',
	});
	assert.equal(valid.success, true);
	assert.equal(valid.data.email, 'juan.perez@cucsur.udg.mx');

	const noPassword = loginSchema.safeParse({
		email: 'juan@cucsur.udg.mx',
		password: '',
	});
	assert.equal(noPassword.success, false);
	assert.equal(
		noPassword.error.issues.find((i) => i.path[0] === 'password')?.message,
		'La contraseña es obligatoria.',
	);
});

test('getLoginErrorMessage distinguishes Axios 401, 403, 429, 5xx, network and fallback errors in Spanish', () => {
	assert.equal(
		getLoginErrorMessage({
			response: {
				status: 401,
				data: {
					message:
						'Debes verificar tu correo electrónico antes de iniciar sesión.',
				},
			},
		}),
		'Debes verificar tu correo electrónico antes de iniciar sesión.',
	);
	assert.equal(
		getLoginErrorMessage({ response: { status: 401 } }),
		'El correo electrónico o la contraseña son incorrectos.',
	);
	assert.equal(
		getLoginErrorMessage({ response: { status: 403 } }),
		'No tienes permiso para iniciar sesión con esta cuenta.',
	);
	assert.equal(
		getLoginErrorMessage({ response: { status: 429 } }),
		'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
	);
	assert.equal(
		getLoginErrorMessage({ response: { status: 500 } }),
		'No pudimos iniciar sesión por un problema temporal. Inténtalo de nuevo.',
	);
	assert.equal(
		getLoginErrorMessage({ message: 'Network Error' }),
		'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.',
	);
	assert.equal(
		getLoginErrorMessage(null),
		'No pudimos iniciar sesión. Inténtalo de nuevo.',
	);
});
