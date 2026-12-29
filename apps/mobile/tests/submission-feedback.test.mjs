import assert from 'node:assert/strict';
import test from 'node:test';
import {
	getEvidencePermissionMessage,
	getReportLocationLabel,
	getReportSubmitErrorMessage,
	isReportFormDirty,
	resolveEvidenceIdsWithCache,
} from '../src/utils/report-form.ts';

test('getReportLocationLabel distinguishes fault and service requests', () => {
	assert.equal(getReportLocationLabel(true), 'Edificio / Aula');
	assert.equal(getReportLocationLabel(false), 'Edificio / Área');
});

test('getEvidencePermissionMessage returns actionable Spanish guidance', () => {
	const cameraMsg = getEvidencePermissionMessage('camera');
	const galleryMsg = getEvidencePermissionMessage('gallery');
	assert.match(cameraMsg, /cámara/i);
	assert.match(cameraMsg, /ajustes/i);
	assert.match(galleryMsg, /galería/i);
	assert.match(galleryMsg, /ajustes/i);
});

test('isReportFormDirty ignores untouched defaults and detects real edits', () => {
	assert.equal(
		isReportFormDirty({
			category: undefined,
			subject: '',
			otherSubject: '',
			description: '   ',
			location: '',
			evidenceCount: 0,
			impact: 'LOW',
		}),
		false,
	);
	assert.equal(isReportFormDirty({ category: 'ELECTRICAL' }), true);
	assert.equal(isReportFormDirty({ description: 'No funciona' }), true);
	assert.equal(isReportFormDirty({ otherSubject: 'Tablero' }), true);
	assert.equal(isReportFormDirty({ evidenceCount: 1 }), true);
	assert.equal(isReportFormDirty({ impact: 'HIGH' }), true);
});

test('getReportSubmitErrorMessage classifies 400, 403, 413, 5xx and network failures in Spanish', () => {
	assert.equal(
		getReportSubmitErrorMessage(
			{ response: { status: 400, data: { message: 'Falta descripción.' } } },
			false,
		),
		'Falta descripción.',
	);
	assert.match(
		getReportSubmitErrorMessage({ response: { status: 403 } }, true),
		/permiso/i,
	);
	assert.match(
		getReportSubmitErrorMessage({ response: { status: 413 } }, true),
		/tamaño permitido/i,
	);
	assert.match(
		getReportSubmitErrorMessage({ response: { status: 500 } }, true),
		/problema temporal/i,
	);
	assert.match(
		getReportSubmitErrorMessage({ message: 'Network Error' }, false),
		/conectar con el servicio/i,
	);
});

test('resolveEvidenceIdsWithCache reuses uploaded IDs and only uploads new URIs', async () => {
	const cache = new Map();
	const calls = [];
	const uploadFn = async (uris) => {
		calls.push(uris);
		return uris.map((uri) => `id:${uri}`);
	};

	const first = await resolveEvidenceIdsWithCache(
		['file://a.jpg', 'file://b.jpg'],
		cache,
		uploadFn,
	);
	assert.deepEqual(first, ['id:file://a.jpg', 'id:file://b.jpg']);
	assert.deepEqual(calls, [['file://a.jpg', 'file://b.jpg']]);

	// Retry with the same URIs triggers zero extra uploads
	const second = await resolveEvidenceIdsWithCache(
		['file://a.jpg', 'file://b.jpg'],
		cache,
		uploadFn,
	);
	assert.deepEqual(second, ['id:file://a.jpg', 'id:file://b.jpg']);
	assert.equal(calls.length, 1);

	// Replacing one URI uploads only the new one
	const third = await resolveEvidenceIdsWithCache(
		['file://a.jpg', 'file://c.jpg'],
		cache,
		uploadFn,
	);
	assert.deepEqual(third, ['id:file://a.jpg', 'id:file://c.jpg']);
	assert.deepEqual(calls[1], ['file://c.jpg']);
});
