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
const {
	ACTIVE_MANAGER_STATUSES,
	HISTORY_MANAGER_STATUSES,
	getManagerQueueStatuses,
	resolveManagerQueueStatusParam,
	resolveQueueModeForStatus,
} = await import('../src/utils/manager-queue.ts');
const { IN_ATTENTION_STATUS_PARAM } = await import('../src/utils/manager-home.ts');

test('separates active and archived manager statuses without overlap', () => {
	assert.deepEqual(getManagerQueueStatuses('active'), ACTIVE_MANAGER_STATUSES);
	assert.deepEqual(getManagerQueueStatuses('history'), HISTORY_MANAGER_STATUSES);
	for (const status of HISTORY_MANAGER_STATUSES) {
		assert.equal(ACTIVE_MANAGER_STATUSES.includes(status), false);
	}
});

test('resolves queue mode from deep-linked status params', () => {
	assert.equal(resolveQueueModeForStatus(undefined), 'active');
	assert.equal(resolveQueueModeForStatus(ReportStatus.PENDING_APPROVAL), 'active');
	assert.equal(resolveQueueModeForStatus(IN_ATTENTION_STATUS_PARAM), 'active');
	assert.equal(resolveQueueModeForStatus(ReportStatus.CLOSED), 'history');
	assert.equal(resolveQueueModeForStatus(ReportStatus.CANCELLED), 'history');
	assert.equal(resolveQueueModeForStatus(ReportStatus.REJECTED), 'history');
});

test('resolveManagerQueueStatusParam enforces mode boundary on default and selected status', () => {
	assert.equal(
		resolveManagerQueueStatusParam('active', undefined),
		ACTIVE_MANAGER_STATUSES.join(','),
	);
	assert.equal(
		resolveManagerQueueStatusParam('history', undefined),
		HISTORY_MANAGER_STATUSES.join(','),
	);
	assert.equal(
		resolveManagerQueueStatusParam('active', IN_ATTENTION_STATUS_PARAM),
		IN_ATTENTION_STATUS_PARAM,
	);
	// Rejects cross-mode status selection back to mode default
	assert.equal(
		resolveManagerQueueStatusParam('active', ReportStatus.CLOSED),
		ACTIVE_MANAGER_STATUSES.join(','),
	);
	assert.equal(
		resolveManagerQueueStatusParam('history', ReportStatus.APPROVED),
		HISTORY_MANAGER_STATUSES.join(','),
	);
});
