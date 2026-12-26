import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	getNotificationReportBannerColors,
	getNotificationsEmptyHomeRoute,
	getNotificationTarget,
	hasUnreadNotifications,
} from '../src/utils/notifications.ts';

test('getNotificationTarget routes report items and keeps system items safe', () => {
	assert.deepEqual(getNotificationTarget('abc123'), {
		kind: 'report',
		href: '/reports/abc123',
	});
	assert.deepEqual(getNotificationTarget(null), { kind: 'system' });
	assert.deepEqual(getNotificationTarget(undefined), { kind: 'system' });
	assert.deepEqual(getNotificationTarget('   '), { kind: 'system' });
});

test('getNotificationsEmptyHomeRoute returns role-safe home tabs', () => {
	assert.equal(getNotificationsEmptyHomeRoute('MEMBER'), '/(member)/(tabs)');
	assert.equal(
		getNotificationsEmptyHomeRoute('DEPARTMENT_HEAD'),
		'/(head)/(tabs)',
	);
	assert.equal(
		getNotificationsEmptyHomeRoute('TECHNICIAN'),
		'/(technician)/(tabs)',
	);
	assert.equal(
		getNotificationsEmptyHomeRoute('MANAGER'),
		'/(manager)/(tabs)/faults',
	);
});

test('hasUnreadNotifications checks unreadCount and loaded items', () => {
	assert.equal(hasUnreadNotifications(2, []), true);
	assert.equal(hasUnreadNotifications(0, [{ read: false }]), true);
	assert.equal(hasUnreadNotifications(0, [{ read: true }]), false);
	assert.equal(hasUnreadNotifications(undefined, []), false);
});

test('getNotificationReportBannerColors matches web light and dark blue tints', () => {
	assert.deepEqual(getNotificationReportBannerColors(false), {
		backgroundColor: '#DBEAFE',
	});
	assert.deepEqual(getNotificationReportBannerColors(true), {
		backgroundColor: '#172554',
	});
});
