import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadTokenRefreshUtils() {
	const file = new URL('../src/utils/token-refresh.ts', import.meta.url);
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

test('CUCSUR-AUTH-047 · isPublicAuthPath and shouldAttemptRefresh guard auth routes and retries', () => {
	const { isPublicAuthPath, shouldAttemptRefresh } = loadTokenRefreshUtils();

	assert.equal(isPublicAuthPath('/auth/login'), true);
	assert.equal(isPublicAuthPath('/auth/refresh'), true);
	assert.equal(isPublicAuthPath('/auth/logout'), true);
	assert.equal(
		isPublicAuthPath('http://10.0.2.2:4000/api/auth/Refresh/?x=1'),
		true,
	);
	assert.equal(isPublicAuthPath('/reports/list'), false);
	assert.equal(isPublicAuthPath('/api/users/me'), false);
	assert.equal(isPublicAuthPath(undefined), false);

	assert.equal(shouldAttemptRefresh(401, '/reports/list', false), true);
	assert.equal(shouldAttemptRefresh(401, '/reports/list', true), false);
	assert.equal(shouldAttemptRefresh(401, '/auth/refresh', false), false);
	assert.equal(shouldAttemptRefresh(401, '/auth/login', false), false);
	assert.equal(shouldAttemptRefresh(403, '/reports/list', false), false);
	assert.equal(shouldAttemptRefresh(500, '/reports/list', false), false);
});

test('CUCSUR-AUTH-047 · createSingleFlightRefresh executes one refresh across concurrent callers and resets after completion', async () => {
	const { createSingleFlightRefresh } = loadTokenRefreshUtils();

	let calls = 0;
	const refresh = createSingleFlightRefresh(async () => {
		calls += 1;
		await new Promise((r) => setTimeout(r, 25));
		return `token-${calls}`;
	});

	const results = await Promise.all([refresh(), refresh(), refresh()]);
	assert.deepEqual(results, ['token-1', 'token-1', 'token-1']);
	assert.equal(calls, 1);

	const next = await refresh();
	assert.equal(next, 'token-2');
	assert.equal(calls, 2);
});

test('CUCSUR-AUTH-047 · createSingleFlightRefresh resolves null on error and allows subsequent retries', async () => {
	const { createSingleFlightRefresh } = loadTokenRefreshUtils();

	let calls = 0;
	const refresh = createSingleFlightRefresh(async () => {
		calls += 1;
		if (calls === 1) {
			throw new Error('network down');
		}
		return 'recovered-token';
	});

	const failed = await Promise.all([refresh(), refresh()]);
	assert.deepEqual(failed, [null, null]);
	assert.equal(calls, 1);

	const recovered = await refresh();
	assert.equal(recovered, 'recovered-token');
	assert.equal(calls, 2);
});
