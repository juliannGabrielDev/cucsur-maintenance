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

const { ReportStatus, ReportType, Role } = await import('@/types/domain.types');
const { getReportActionPermissions } = await import('../src/utils/report-actions.ts');

test('Head cannot reject APPROVED faults but can reject PENDING_APPROVAL faults', () => {
	const head = { id: 'head-1', role: Role.DEPARTMENT_HEAD };

	const approvedFault = getReportActionPermissions(
		{ type: ReportType.FAULT, status: ReportStatus.APPROVED },
		head,
	);
	assert.equal(approvedFault.canReject, false);
	assert.equal(approvedFault.canApprove, false);

	const pendingFault = getReportActionPermissions(
		{ type: ReportType.FAULT, status: ReportStatus.PENDING_APPROVAL },
		head,
	);
	assert.equal(pendingFault.canReject, true);
	assert.equal(pendingFault.canApprove, true);
});

test('Manager can reject APPROVED services and PENDING_APPROVAL reports', () => {
	const manager = { id: 'mgr-1', role: Role.MANAGER };

	const approvedService = getReportActionPermissions(
		{ type: ReportType.SERVICE_REQUEST, status: ReportStatus.APPROVED },
		manager,
	);
	assert.equal(approvedService.canReject, true);
	assert.equal(approvedService.canEditPriority, true);

	const pendingFault = getReportActionPermissions(
		{ type: ReportType.FAULT, status: ReportStatus.PENDING_APPROVAL },
		manager,
	);
	assert.equal(pendingFault.canReject, true);
	assert.equal(pendingFault.canApprove, true);
	assert.equal(pendingFault.canEditPriority, true);

	for (const status of [ReportStatus.CLOSED, ReportStatus.CANCELLED, ReportStatus.REJECTED]) {
		const terminal = getReportActionPermissions(
			{ type: ReportType.FAULT, status },
			manager,
		);
		assert.equal(terminal.canEditPriority, false, `Expected no priority edit on ${status}`);
	}
});

test('Technician can add work logs only when assigned on ASSIGNED or IN_PROGRESS reports', () => {
	const tech = { id: 'tech-1', role: Role.TECHNICIAN };

	for (const status of [ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS]) {
		const assigned = getReportActionPermissions(
			{ type: ReportType.FAULT, status, assignedToId: 'tech-1' },
			tech,
		);
		assert.equal(assigned.canAddWorkLog, true);

		const unassigned = getReportActionPermissions(
			{ type: ReportType.FAULT, status, assignedToId: null },
			tech,
		);
		assert.equal(unassigned.canAddWorkLog, false);

		const otherTech = getReportActionPermissions(
			{ type: ReportType.FAULT, status, assignedToId: 'tech-2' },
			tech,
		);
		assert.equal(otherTech.canAddWorkLog, false);
	}

	for (const status of [
		ReportStatus.PENDING_APPROVAL,
		ReportStatus.APPROVED,
		ReportStatus.RESOLVED,
		ReportStatus.CLOSED,
		ReportStatus.CANCELLED,
		ReportStatus.REJECTED,
	]) {
		const perms = getReportActionPermissions(
			{ type: ReportType.FAULT, status, assignedToId: 'tech-1' },
			tech,
		);
		assert.equal(perms.canAddWorkLog, false, `Expected no work log on ${status}`);
	}
});

test('Non-managers cannot edit priority', () => {
	for (const role of [Role.MEMBER, Role.DEPARTMENT_HEAD, Role.TECHNICIAN]) {
		const perms = getReportActionPermissions(
			{ type: ReportType.FAULT, status: ReportStatus.APPROVED, assignedToId: 'u-1' },
			{ id: 'u-1', role },
		);
		assert.equal(perms.canEditPriority, false, `Expected no priority edit for ${role}`);
	}
});
