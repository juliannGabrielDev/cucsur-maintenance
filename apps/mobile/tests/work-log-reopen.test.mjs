import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const srcDir = path.resolve(import.meta.dirname, '../src');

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
		if (specifier.startsWith('@/')) {
			const target = path.join(srcDir, specifier.slice(2));
			const withExt = /\.(?:[cm]?ts|[cm]?js)$/.test(target) ? target : `${target}.ts`;
			return {
				url: pathToFileURL(withExt).href,
				shortCircuit: true,
			};
		}
		return nextResolve(specifier, context);
	},
	load(url, context, nextLoad) {
		if (url.endsWith('/src/types/domain.types.ts')) {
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

const { ReportStatus } = await import('@/types/domain.types');
const { validateWorkLogComment, WORK_LOG_MAX_LENGTH } = await import('../src/utils/work-log.ts');
const { getLatestReopenReason } = await import('../src/utils/reopen-reason.ts');

test('validateWorkLogComment accepts 1-500 trimmed chars matching CreateWorkLogDto', () => {
	assert.deepEqual(validateWorkLogComment('Ok.'), { ok: true, comment: 'Ok.' });
	assert.deepEqual(validateWorkLogComment('  A  '), { ok: true, comment: 'A' });
	const max = 'x'.repeat(WORK_LOG_MAX_LENGTH);
	assert.deepEqual(validateWorkLogComment(max), { ok: true, comment: max });
});

test('validateWorkLogComment rejects empty, whitespace-only, and >500 char comments', () => {
	assert.equal(validateWorkLogComment('').ok, false);
	assert.equal(validateWorkLogComment('    ').ok, false);
	assert.equal(validateWorkLogComment('x'.repeat(WORK_LOG_MAX_LENGTH + 1)).ok, false);
});

test('getLatestReopenReason returns null outside IN_PROGRESS or for normal ASSIGNED -> IN_PROGRESS', () => {
	assert.equal(
		getLatestReopenReason(ReportStatus.RESOLVED, [
			{
				status: ReportStatus.RESOLVED,
				comment: 'Listo',
				createdAt: '2026-12-20T10:00:00.000Z',
			},
			{
				status: ReportStatus.IN_PROGRESS,
				comment: 'Persiste',
				createdAt: '2026-12-20T12:00:00.000Z',
			},
		]),
		null,
	);
	assert.equal(
		getLatestReopenReason(ReportStatus.IN_PROGRESS, [
			{
				status: ReportStatus.ASSIGNED,
				comment: 'Asignado',
				createdAt: '2026-12-20T10:00:00.000Z',
			},
			{
				status: ReportStatus.IN_PROGRESS,
				comment: 'Iniciando trabajo',
				createdAt: '2026-12-20T12:00:00.000Z',
			},
		]),
		null,
	);
});

test('getLatestReopenReason sorts chronologically and returns the newest RESOLVED -> IN_PROGRESS reason', () => {
	const result = getLatestReopenReason(ReportStatus.IN_PROGRESS, [
		{
			status: ReportStatus.IN_PROGRESS,
			comment: 'Segunda reapertura',
			createdAt: '2026-12-22T12:00:00.000Z',
			changedBy: { name: 'Gerencia Dos' },
		},
		{
			status: ReportStatus.RESOLVED,
			comment: 'Primer cierre',
			createdAt: '2026-12-20T12:00:00.000Z',
		},
		{
			status: ReportStatus.IN_PROGRESS,
			comment: 'Primera reapertura',
			createdAt: '2026-12-21T09:00:00.000Z',
		},
		{
			status: ReportStatus.RESOLVED,
			comment: 'Segundo cierre',
			createdAt: '2026-12-22T09:00:00.000Z',
		},
	]);

	assert.equal(result?.comment, 'Segunda reapertura');
	assert.equal(result?.changedBy?.name, 'Gerencia Dos');
});
