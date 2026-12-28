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
const { getNewReportHref, getReportGuidance } = await import('../src/utils/report-guidance.ts');

test('getReportGuidance returns Spanish owner and next action for lifecycle states', () => {
	const pendingHead = getReportGuidance(
		{
			status: ReportStatus.PENDING_APPROVAL,
			type: ReportType.FAULT,
			createdById: 'm1',
			assignedToId: null,
		},
		Role.DEPARTMENT_HEAD,
		'h1',
	);
	assert.equal(pendingHead.owner, 'Jefe de Departamento');
	assert.equal(pendingHead.tone, 'warning');
	assert.match(pendingHead.nextAction, /aprueba o rechaza/i);

	const inProgressTech = getReportGuidance(
		{
			status: ReportStatus.IN_PROGRESS,
			type: ReportType.FAULT,
			createdById: 'm1',
			assignedToId: 't1',
			assignedTo: { name: 'Ana Técnica' },
		},
		Role.TECHNICIAN,
		't1',
	);
	assert.match(inProgressTech.owner, /Ana Técnica/);
	assert.match(inProgressTech.nextAction, /bitácora/i);

	const resolvedMember = getReportGuidance(
		{
			status: ReportStatus.RESOLVED,
			type: ReportType.FAULT,
			createdById: 'm1',
			assignedToId: 't1',
		},
		Role.MEMBER,
		'm1',
	);
	assert.equal(resolvedMember.owner, 'Servicios Generales');
	assert.match(resolvedMember.nextAction, /verificación/i);
});

test('getReportGuidance exposes REJECTED recovery CTA for member/creator only', () => {
	const rejectedFault = getReportGuidance(
		{
			status: ReportStatus.REJECTED,
			type: ReportType.FAULT,
			createdById: 'm1',
			assignedToId: null,
		},
		Role.MEMBER,
		'm1',
	);
	assert.equal(rejectedFault.isFinal, true);
	assert.equal(rejectedFault.tone, 'danger');
	assert.deepEqual(rejectedFault.recoveryCta, {
		label: 'Reportar nueva falla',
		href: '/(member)/(tabs)/new-fault',
	});

	const rejectedService = getReportGuidance(
		{
			status: ReportStatus.REJECTED,
			type: ReportType.SERVICE_REQUEST,
			createdById: 'm1',
			assignedToId: null,
		},
		Role.MEMBER,
		'm1',
	);
	assert.deepEqual(rejectedService.recoveryCta, {
		label: 'Solicitar nuevo servicio',
		href: '/(member)/(tabs)/new-service',
	});

	const rejectedManager = getReportGuidance(
		{
			status: ReportStatus.REJECTED,
			type: ReportType.FAULT,
			createdById: 'm1',
			assignedToId: null,
		},
		Role.MANAGER,
		'mgr1',
	);
	assert.equal(rejectedManager.recoveryCta, undefined);
});

test('getNewReportHref resolves role-specific creation routes', () => {
	assert.equal(
		getNewReportHref(ReportType.FAULT, Role.MANAGER),
		'/(manager)/reports/new-fault',
	);
	assert.equal(
		getNewReportHref(ReportType.SERVICE_REQUEST, Role.DEPARTMENT_HEAD),
		'/(head)/(tabs)/new-service',
	);
	assert.equal(
		getNewReportHref(ReportType.FAULT, Role.TECHNICIAN),
		'/(technician)/(tabs)/new-fault',
	);
	assert.equal(
		getNewReportHref(ReportType.SERVICE_REQUEST, Role.MEMBER),
		'/(member)/(tabs)/new-service',
	);
});
