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
const { getLatestRejectionReason } = await import('../src/utils/rejection-reason.ts');

test('returns null when status is not REJECTED or history is empty', () => {
	assert.equal(
		getLatestRejectionReason(ReportStatus.APPROVED, [
			{
				status: ReportStatus.REJECTED,
				comment: 'Motivo antiguo',
				createdAt: '2026-12-20T10:00:00.000Z',
			},
		]),
		null,
	);
	assert.equal(getLatestRejectionReason(ReportStatus.REJECTED, []), null);
	assert.equal(getLatestRejectionReason(ReportStatus.REJECTED, null), null);
});

test('ignores blank comments and returns the newest REJECTED entry', () => {
	const history = [
		{
			status: ReportStatus.REJECTED,
			comment: 'Primer rechazo',
			createdAt: '2026-12-20T10:00:00.000Z',
			changedBy: { name: 'Jefatura Uno' },
		},
		{
			status: ReportStatus.REJECTED,
			comment: '   ',
			createdAt: '2026-12-22T10:00:00.000Z',
			changedBy: { name: 'Sin texto' },
		},
		{
			status: ReportStatus.REJECTED,
			comment: 'Rechazo más reciente',
			createdAt: '2026-12-21T10:00:00.000Z',
			changedBy: { name: 'Jefatura Dos' },
		},
	];

	const result = getLatestRejectionReason(ReportStatus.REJECTED, history);
	assert.equal(result?.comment, 'Rechazo más reciente');
	assert.equal(result?.changedBy?.name, 'Jefatura Dos');
});
