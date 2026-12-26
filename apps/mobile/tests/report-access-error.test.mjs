import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	getReportDetailErrorState,
	getRoleReportReturnRoute,
} from '../src/utils/report-access-error.ts';

test('getReportDetailErrorState maps HTTP 403 to reassigned/no-access recovery copy', () => {
	assert.deepEqual(getReportDetailErrorState({ response: { status: 403 } }), {
		kind: 'forbidden',
		title: 'Acceso restringido',
		description: 'Este reporte fue reasignado o ya no tienes acceso.',
	});
	assert.deepEqual(getReportDetailErrorState({ statusCode: 403 }), {
		kind: 'forbidden',
		title: 'Acceso restringido',
		description: 'Este reporte fue reasignado o ya no tienes acceso.',
	});
});

test('getReportDetailErrorState maps HTTP 404 to not-found and others to retryable error', () => {
	assert.equal(
		getReportDetailErrorState({ response: { status: 404 } }).kind,
		'not-found',
	);
	assert.equal(
		getReportDetailErrorState({ response: { status: 500 } }).kind,
		'error',
	);
	assert.equal(getReportDetailErrorState(new Error('network')).kind, 'error');
});

test('getRoleReportReturnRoute returns role-safe tab routes', () => {
	assert.deepEqual(getRoleReportReturnRoute('TECHNICIAN'), {
		href: '/(technician)/(tabs)',
		label: 'Volver a Tareas',
	});
	assert.deepEqual(getRoleReportReturnRoute('MANAGER'), {
		href: '/(manager)/(tabs)/faults',
		label: 'Volver a Reportes',
	});
	assert.deepEqual(getRoleReportReturnRoute('DEPARTMENT_HEAD'), {
		href: '/(head)/(tabs)',
		label: 'Volver a Reportes',
	});
	assert.deepEqual(getRoleReportReturnRoute('MEMBER'), {
		href: '/(member)/(tabs)',
		label: 'Volver a Mis Reportes',
	});
});
