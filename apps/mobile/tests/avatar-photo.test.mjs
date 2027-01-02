import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sourcePath = resolve(__dirname, '../src/utils/avatar-photo.ts');
const transpiled = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
	compilerOptions: {
		module: ts.ModuleKind.ESNext,
		target: ts.ScriptTarget.ES2022,
	},
}).outputText;

const {
	isValidAvatarPhotoUrl,
	validateAvatarAsset,
	getAvatarPhotoErrorMessage,
	MAX_AVATAR_RAW_BYTES,
} = await import(
	`data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`
);

test('validates versioned avatar photo paths strictly', () => {
	assert.equal(
		isValidAvatarPhotoUrl(
			'/users/user-123/avatar-photo?v=11111111-1111-4111-8111-111111111111',
		),
		true,
	);
	assert.equal(isValidAvatarPhotoUrl('/users/user-123/avatar-photo'), true);
	assert.equal(isValidAvatarPhotoUrl('https://evil.example/a.png'), false);
	assert.equal(isValidAvatarPhotoUrl('/users/../admin/avatar-photo'), false);
	assert.equal(
		isValidAvatarPhotoUrl('/users/user-123/avatar-photo?v=bad&x=1'),
		false,
	);
	assert.equal(isValidAvatarPhotoUrl(null), false);
});

test('rejects SVG, GIF, empty, non-image, and oversized assets', () => {
	assert.match(
		validateAvatarAsset({ mimeType: 'image/svg+xml' }).error ?? '',
		/SVG/,
	);
	assert.match(
		validateAvatarAsset({ mimeType: 'image/gif' }, 'en').error ?? '',
		/GIF/,
	);
	assert.match(
		validateAvatarAsset({ mimeType: 'application/pdf' }).error ?? '',
		/JPG, PNG/,
	);
	assert.match(
		validateAvatarAsset({ mimeType: 'image/png', fileSize: 0 }).error ?? '',
		/vacío/,
	);
	assert.match(
		validateAvatarAsset({
			mimeType: 'image/jpeg',
			fileSize: MAX_AVATAR_RAW_BYTES + 1,
		}).error ?? '',
		/15 MB/,
	);
});

test('warns on low resolution images and accepts valid assets', () => {
	const lowRes = validateAvatarAsset({
		mimeType: 'image/jpeg',
		fileSize: 20_000,
		width: 64,
		height: 64,
	});
	assert.equal(lowRes.error, undefined);
	assert.match(lowRes.warning ?? '', /borrosa/);

	const valid = validateAvatarAsset({
		mimeType: 'image/webp',
		fileSize: 120_000,
		width: 800,
		height: 800,
	});
	assert.deepEqual(valid, {});
});

test('maps HTTP errors to friendly bilingual messages without leaking English internals', () => {
	const msg500Es = getAvatarPhotoErrorMessage(
		{ response: { status: 500, data: { message: 'Internal server error' } } },
		'upload',
		'es-MX',
	);
	assert.match(msg500Es, /problema temporal en el servidor/);
	assert.doesNotMatch(msg500Es, /internal server error/i);

	const msg413En = getAvatarPhotoErrorMessage(
		{ response: { status: 413, data: { message: 'File too large' } } },
		'upload',
		'en',
	);
	assert.match(msg413En, /2 MB/);
	assert.doesNotMatch(msg413En, /file too large/i);

	const msgOfflineEs = getAvatarPhotoErrorMessage({}, 'delete', 'es-MX');
	assert.match(msgOfflineEs, /conectar con el servidor/);

	const msg401Es = getAvatarPhotoErrorMessage(
		{ response: { status: 401, data: { message: 'Unauthorized' } } },
		'upload',
		'es-MX',
	);
	assert.match(msg401Es, /sesión expiró/);
});
