import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import assert from 'node:assert/strict';
import test from 'node:test';
import { identitySchema, credentialsSchema } from '../src/schemas/auth.zod.ts';
import { registrationAffiliation, registrationSteps } from '../src/utils/registration.ts';

test('normalizes institutional addresses and rejects missing names or external domains', () => {
	for (const domain of ['alumnos', 'academicos', 'cucsur']) {
		const email = 'demo@' + domain + '.udg.mx';
		assert.deepEqual(
			identitySchema.parse({
				name: ' Demo ',
				email: ' ' + email.toUpperCase() + ' ',
			}),
			{ name: 'Demo', email },
		);
	}
	assert.equal(
		identitySchema.safeParse({ name: ' ', email: 'demo@cucsur.udg.mx' }).success,
		false,
	);
	assert.equal(
		identitySchema.safeParse({ name: 'Demo', email: 'demo@example.com' }).success,
		false,
	);
});

test('requires six characters and matching credentials', () => {
	for (const [password, confirmPassword, valid] of [
		['12345', '12345', false],
		['123456', '654321', false],
		['123456', '123456', true],
	]) {
		assert.equal(credentialsSchema.safeParse({ password, confirmPassword }).success, valid);
	}
});

test('only sends affiliation details for the current registration method', () => {
	const select = (method, technician = false) =>
		registrationAffiliation(method, 'area', ' demo ', technician, ['HVAC']);
	assert.deepEqual(select('public'), { departmentId: 'area' });
	assert.deepEqual(select('private'), { enrollmentCode: 'demo' });
	assert.deepEqual(select('staff'), { accessCode: 'demo' });
	assert.deepEqual(select('staff', true), {
		accessCode: 'demo',
		specialties: ['HVAC'],
	});
});

test('the form resolver can validate email alone before credentials exist', async () => {
	const resolve = zodResolver(z.intersection(identitySchema, credentialsSchema));
	const fields = {
		name: '',
		email: ' DEMO@CUCSUR.UDG.MX ',
		password: '',
		confirmPassword: '',
	};
	const options = { fields: {}, shouldUseNativeValidation: false };
	const partial = await resolve(fields, {}, options);
	assert.equal(partial.errors.email, undefined);
	assert.ok(partial.errors.password);
	const complete = await resolve(
		{
			...fields,
			name: 'Demo',
			password: '123456',
			confirmPassword: '123456',
		},
		{},
		options,
	);
	assert.deepEqual(complete.errors, {});
	assert.equal(complete.values.email, 'demo@cucsur.udg.mx');
});
test('skipping the area omits all affiliation fields', () => {
	assert.deepEqual(registrationAffiliation('public', '', 'old-code', false, []), {});
});

test('staff start with code validation and members start with identity', () => {
	assert.deepEqual(registrationSteps('staff'), ['affiliation', 'identity', 'password']);
	for (const method of ['public', 'private']) {
		assert.deepEqual(registrationSteps(method), ['identity', 'affiliation', 'password']);
	}
});
