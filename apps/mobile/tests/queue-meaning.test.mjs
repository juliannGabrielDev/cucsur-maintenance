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

const { ReportStatus, Role } = await import('@/types/domain.types');
const { isTechnicianSpecialtyPreview, SPECIALTY_PREVIEW_LABEL } = await import(
	'../src/utils/queue-meaning.ts'
);

test('marks explicit queuePreview reports for technicians only', () => {
	const tech = { id: 'tech-1', role: Role.TECHNICIAN };
	const preview = {
		status: ReportStatus.APPROVED,
		queuePreview: true,
		assignedToId: null,
		createdById: null,
	};

	assert.equal(SPECIALTY_PREVIEW_LABEL, 'Vista previa · Sin asignar');
	assert.equal(isTechnicianSpecialtyPreview(preview, tech), true);

	for (const role of [Role.MEMBER, Role.DEPARTMENT_HEAD, Role.MANAGER]) {
		assert.equal(isTechnicianSpecialtyPreview(preview, { id: 'u-1', role }), false);
	}
	assert.equal(isTechnicianSpecialtyPreview(preview, null), false);
});

test('marks unassigned APPROVED reports from other users via fallback for technicians', () => {
	const tech = { id: 'tech-1', role: Role.TECHNICIAN };

	assert.equal(
		isTechnicianSpecialtyPreview(
			{
				status: ReportStatus.APPROVED,
				assignedToId: null,
				createdById: 'member-1',
			},
			tech,
		),
		true,
	);
});

test('excludes self-created unassigned APPROVED reports and assigned jobs for technicians', () => {
	const tech = { id: 'tech-1', role: Role.TECHNICIAN };

	assert.equal(
		isTechnicianSpecialtyPreview(
			{
				status: ReportStatus.APPROVED,
				assignedToId: null,
				createdById: 'tech-1',
			},
			tech,
		),
		false,
	);

	assert.equal(
		isTechnicianSpecialtyPreview(
			{
				status: ReportStatus.ASSIGNED,
				assignedToId: 'tech-1',
				createdById: 'member-1',
			},
			tech,
		),
		false,
	);

	assert.equal(
		isTechnicianSpecialtyPreview(
			{
				status: ReportStatus.APPROVED,
				assignedToId: 'tech-1',
				createdById: 'member-1',
			},
			tech,
		),
		false,
	);

	assert.equal(
		isTechnicianSpecialtyPreview(
			{
				status: ReportStatus.APPROVED,
				assignedToId: null,
				createdById: null,
			},
			{ id: null, role: Role.TECHNICIAN },
		),
		false,
	);

	assert.equal(
		isTechnicianSpecialtyPreview(
			{
				status: ReportStatus.APPROVED,
				assignedToId: null,
				createdById: 'tech-1',
			},
			{ id: null, role: Role.TECHNICIAN },
		),
		false,
	);
});
