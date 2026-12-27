import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	buildManagerTabRoute,
	combineManagerHomeStats,
	formatResolutionTime,
	IN_ATTENTION_STATUS_PARAM,
	parseManagerTabPeriodParam,
	parseManagerTabSedeParam,
	parseManagerTabStatusParam,
	selectAttentionReports,
} from '../src/utils/manager-home.ts';

test('combineManagerHomeStats sums KPIs and computes weighted avgResolutionTime', () => {
	const faults = {
		total: 12,
		pendingApproval: 5,
		inAttention: 4,
		escalated: 2,
		resolved: 2,
		byStatus: { APPROVED: 3, RESOLVED: 2 },
		avgResolutionTime: 3_600_000, // 1h
	};
	const services = {
		total: 4,
		pendingApproval: 0,
		inAttention: 1,
		escalated: 0,
		resolved: 1,
		byStatus: { APPROVED: 1, RESOLVED: 1 },
		avgResolutionTime: 7_200_000, // 2h
	};

	const combined = combineManagerHomeStats(faults, services);
	assert.equal(combined.porAsignar, 4);
	assert.equal(combined.enAtencion, 5);
	assert.equal(combined.porVerificar, 3);
	assert.equal(combined.pendientesDeJefe, 5);
	assert.equal(combined.escalados, 2);
	assert.equal(combined.avgResolutionTime, 4_800_000); // (1h*2 + 2h*1)/3 = 1.333h
	assert.equal(combined.faultsCountByKpi.porAsignar, 3);
	assert.equal(combined.servicesCountByKpi.porAsignar, 1);

	const servicesOnly = combineManagerHomeStats(null, services);
	assert.equal(servicesOnly.porAsignar, 1);
	assert.equal(servicesOnly.pendientesDeJefe, 0);
	assert.equal(servicesOnly.avgResolutionTime, 7_200_000);
});

test('formatResolutionTime formats durations and handles empty values', () => {
	assert.equal(formatResolutionTime(0), 'N/A');
	assert.equal(formatResolutionTime(undefined), 'N/A');
	assert.equal(formatResolutionTime(45 * 60_000), '45m');
	assert.equal(formatResolutionTime(4_800_000), '1.3h');
	assert.equal(formatResolutionTime(26 * 3_600_000), '1d 2h');
	assert.equal(formatResolutionTime(48 * 3_600_000), '2d');
});

test('selectAttentionReports excludes assigned APPROVED, ranks SLA overdue then priority then age, and caps at 5', () => {
	const nowMs = new Date('2026-12-27T12:00:00.000Z').getTime();
	const items = [
		{
			id: 'skip-assigned',
			status: 'APPROVED',
			assignedToId: 'tech-1',
			priority: 'URGENT',
			createdAt: '2026-12-20T08:00:00.000Z',
		},
		{
			id: 'skip-closed',
			status: 'CLOSED',
			assignedToId: null,
			priority: 'URGENT',
			createdAt: '2026-12-19T08:00:00.000Z',
		},
		{
			id: 'low-newest',
			status: 'APPROVED',
			assignedToId: null,
			priority: 'LOW',
			createdAt: '2026-12-27T08:00:00.000Z',
		},
		{
			id: 'high-older',
			status: 'APPROVED',
			assignedToId: null,
			priority: 'HIGH',
			createdAt: '2026-12-23T08:00:00.000Z',
		},
		{
			id: 'overdue-sla',
			status: 'APPROVED',
			assignedToId: null,
			priority: 'NORMAL',
			slaDeadline: '2026-12-25T10:00:00.000Z',
			createdAt: '2026-12-24T08:00:00.000Z',
		},
		{
			id: 'resolved-normal',
			status: 'RESOLVED',
			assignedToId: 'tech-2',
			priority: 'NORMAL',
			createdAt: '2026-12-22T08:00:00.000Z',
		},
		{
			id: 'urgent-fresh',
			status: 'APPROVED',
			assignedToId: null,
			priority: 'URGENT',
			createdAt: '2026-12-26T08:00:00.000Z',
		},
		{
			id: 'normal-newer',
			status: 'APPROVED',
			assignedToId: null,
			priority: 'NORMAL',
			createdAt: '2026-12-25T08:00:00.000Z',
		},
	];

	const ranked = selectAttentionReports(items, nowMs, 5);
	assert.deepEqual(
		ranked.map((r) => r.id),
		[
			'overdue-sla',
			'urgent-fresh',
			'high-older',
			'resolved-normal',
			'normal-newer',
		],
	);
});

test('buildManagerTabRoute targets matching tab and preserves active filters', () => {
	assert.deepEqual(
		buildManagerTabRoute({
			scope: 'ALL',
			status: IN_ATTENTION_STATUS_PARAM,
			sede: 'CUCSUR_AUTLAN',
			period: '7d',
		}),
		{
			pathname: '/(manager)/(tabs)/faults',
			params: {
				status: 'ASSIGNED,IN_PROGRESS',
				sede: 'CUCSUR_AUTLAN',
				period: '7d',
			},
		},
	);

	assert.deepEqual(
		buildManagerTabRoute({
			scope: 'ALL',
			status: 'APPROVED',
			preferServices: true,
		}),
		{
			pathname: '/(manager)/(tabs)/services',
			params: { status: 'APPROVED' },
		},
	);

	assert.deepEqual(
		buildManagerTabRoute({
			scope: 'SERVICE_REQUEST',
			status: 'RESOLVED',
			period: '1m',
		}),
		{
			pathname: '/(manager)/(tabs)/services',
			params: { status: 'RESOLVED', period: '1m' },
		},
	);
});

test('tab param parsers validate status, sede, and period safely', () => {
	assert.equal(parseManagerTabStatusParam('APPROVED'), 'APPROVED');
	assert.equal(
		parseManagerTabStatusParam('ASSIGNED,IN_PROGRESS'),
		'ASSIGNED,IN_PROGRESS',
	);
	assert.equal(parseManagerTabStatusParam('INVALID'), undefined);
	assert.equal(parseManagerTabStatusParam(undefined), undefined);

	assert.equal(parseManagerTabSedeParam('CUCSUR_AUTLAN'), 'CUCSUR_AUTLAN');
	assert.equal(parseManagerTabSedeParam('FAKE_CAMPUS'), undefined);

	assert.equal(parseManagerTabPeriodParam('6m'), '6m');
	assert.equal(parseManagerTabPeriodParam('30d'), undefined);
});
