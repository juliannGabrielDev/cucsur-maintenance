import assert from 'node:assert/strict';
import test from 'node:test';

const {
	filterActiveTechnicians,
	isCurrentAssignee,
	validateAssignmentSelection,
} = await import('../src/utils/reassignment.ts');

const technicians = [
	{ id: 'tech-a', isActive: true },
	{ id: 'tech-b', isActive: true },
	{ id: 'tech-inactive', isActive: false },
];

test('filterActiveTechnicians excludes inactive technicians', () => {
	const active = filterActiveTechnicians(technicians);
	assert.deepEqual(
		active.map((t) => t.id),
		['tech-a', 'tech-b'],
	);
});

test('isCurrentAssignee matches only the currently assigned technician', () => {
	assert.equal(isCurrentAssignee('tech-a', 'tech-a'), true);
	assert.equal(isCurrentAssignee('tech-b', 'tech-a'), false);
	assert.equal(isCurrentAssignee('tech-a', null), false);
});

test('validateAssignmentSelection rejects missing, current, and inactive technicians', () => {
	const missing = validateAssignmentSelection({
		selectedTechnicianId: null,
		currentAssigneeId: 'tech-a',
		comment: '',
		technicians,
	});
	assert.equal(missing.ok, false);

	const same = validateAssignmentSelection({
		selectedTechnicianId: 'tech-a',
		currentAssigneeId: 'tech-a',
		comment: '',
		technicians,
	});
	assert.equal(same.ok, false);

	const inactive = validateAssignmentSelection({
		selectedTechnicianId: 'tech-inactive',
		currentAssigneeId: 'tech-a',
		comment: '',
		technicians,
	});
	assert.equal(inactive.ok, false);
});

test('validateAssignmentSelection trims valid comments and enforces 5-500 chars', () => {
	const tooShort = validateAssignmentSelection({
		selectedTechnicianId: 'tech-b',
		currentAssigneeId: 'tech-a',
		comment: 'abc',
		technicians,
	});
	assert.equal(tooShort.ok, false);

	const tooLong = validateAssignmentSelection({
		selectedTechnicianId: 'tech-b',
		currentAssigneeId: 'tech-a',
		comment: 'a'.repeat(501),
		technicians,
	});
	assert.equal(tooLong.ok, false);

	const valid = validateAssignmentSelection({
		selectedTechnicianId: 'tech-b',
		currentAssigneeId: 'tech-a',
		comment: '  Cambio de turno autorizado.  ',
		technicians,
	});
	assert.deepEqual(valid, {
		ok: true,
		comment: 'Cambio de turno autorizado.',
	});

	const blank = validateAssignmentSelection({
		selectedTechnicianId: 'tech-b',
		currentAssigneeId: 'tech-a',
		comment: '   ',
		technicians,
	});
	assert.deepEqual(blank, { ok: true, comment: undefined });
});
