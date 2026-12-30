import { expect, test } from '@playwright/test';

const memberUser = {
	id: 'u-member-refresh',
	name: 'Ana Refresh',
	email: 'ana@cucsur.udg.mx',
	role: 'MEMBER',
	isActive: true,
	departmentId: null,
	department: null,
	headedDepartments: [],
	specialties: [],
	avatar: null,
	createdAt: '2026-01-01T00:00:00.000Z',
};

test.describe('CUCSUR-AUTH-047 · Web single-flight token refresh', () => {
	test('refreshes once across concurrent 401 responses and replays requests transparently', async ({
		page,
		context,
	}) => {
		let refreshCalls = 0;
		const replayedAuthHeaders: string[] = [];

		await context.addCookies([
			{
				name: 'authToken',
				value: 'expired-jwt',
				url: 'http://127.0.0.1:4173',
			},
			{
				name: 'authUser',
				value: encodeURIComponent(JSON.stringify(memberUser)),
				url: 'http://127.0.0.1:4173',
			},
		]);

		await page.route('**/api/auth/refresh', async (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			refreshCalls += 1;
			await new Promise((r) => setTimeout(r, 120));
			return route.fulfill({
				status: 201,
				json: {
					token: 'fresh-jwt',
					refreshToken: 'rotated-refresh',
				},
			});
		});

		await page.route('**/api/reports/**', async (route) => {
			const auth = route.request().headers()['authorization'] ?? '';
			if (auth !== 'Bearer fresh-jwt') {
				return route.fulfill({
					status: 401,
					json: { message: 'Token expired' },
				});
			}
			replayedAuthHeaders.push(auth);
			if (route.request().url().includes('/stats')) {
				return route.fulfill({
					status: 200,
					json: {
						pending: 0,
						approved: 0,
						inProgress: 0,
						resolved: 0,
						closed: 0,
						rejected: 0,
						cancelled: 0,
						total: 0,
					},
				});
			}
			return route.fulfill({
				status: 200,
				json: {
					data: [],
					meta: {
						total: 0,
						page: 1,
						lastPage: 1,
						hasNextPage: false,
						hasPreviousPage: false,
					},
				},
			});
		});

		await page.route('**/api/notifications/**', async (route) => {
			const auth = route.request().headers()['authorization'] ?? '';
			if (auth !== 'Bearer fresh-jwt') {
				return route.fulfill({
					status: 401,
					json: { message: 'Token expired' },
				});
			}
			replayedAuthHeaders.push(auth);
			return route.fulfill({ status: 200, json: { count: 0, data: [] } });
		});

		await page.goto('/member');
		await page.waitForLoadState('networkidle');

		await expect(page).toHaveURL(/\/member$/);
		expect(refreshCalls).toBe(1);
		expect(replayedAuthHeaders.length).toBeGreaterThanOrEqual(2);
		expect(replayedAuthHeaders.every((h) => h === 'Bearer fresh-jwt')).toBe(
			true,
		);

		const cookies = await context.cookies();
		expect(cookies.find((c) => c.name === 'authToken')?.value).toBe(
			'fresh-jwt',
		);
	});

	test('clears session and redirects to login when refresh fails with 401', async ({
		page,
		context,
	}) => {
		let refreshCalls = 0;

		await context.addCookies([
			{
				name: 'authToken',
				value: 'expired-jwt',
				url: 'http://127.0.0.1:4173',
			},
			{
				name: 'authUser',
				value: encodeURIComponent(JSON.stringify(memberUser)),
				url: 'http://127.0.0.1:4173',
			},
		]);

		await page.route('**/api/auth/refresh', async (route) => {
			refreshCalls += 1;
			return route.fulfill({
				status: 401,
				json: { message: 'Refresh token invalid' },
			});
		});

		await page.route('**/api/reports/**', async (route) => {
			return route.fulfill({
				status: 401,
				json: { message: 'Token expired' },
			});
		});

		await page.route('**/api/notifications/**', async (route) => {
			return route.fulfill({
				status: 401,
				json: { message: 'Token expired' },
			});
		});

		await page.goto('/member');
		await expect(page).toHaveURL(/\/auth\/login/);
		expect(refreshCalls).toBe(1);

		const cookies = await context.cookies();
		expect(cookies.find((c) => c.name === 'authToken')?.value || '').toBe('');
	});
});
