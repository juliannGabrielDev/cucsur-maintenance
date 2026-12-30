import { expect, test } from '@playwright/test';

const memberUser = {
	id: 'u-settings-member',
	name: 'Lucía Configuración',
	email: 'lucia@cucsur.udg.mx',
	role: 'MEMBER',
	isActive: true,
	departmentId: null,
	department: null,
	headedDepartments: [],
	specialties: [],
	avatar: null,
	createdAt: '2026-01-01T00:00:00.000Z',
};

test.describe('CUCSUR-WEB-049 · Extended settings modal', () => {
	test('opens from navbar, covers general/theme/language/notifications/sessions, and removes push block from profile', async ({
		page,
		context,
	}) => {
		let revokedFamily: string | null = null;
		let logoutBody: unknown = null;

		await context.addCookies([
			{
				name: 'authToken',
				value: 'valid-jwt',
				url: 'http://127.0.0.1:4173',
			},
			{
				name: 'authUser',
				value: encodeURIComponent(JSON.stringify(memberUser)),
				url: 'http://127.0.0.1:4173',
			},
		]);

		await page.route('**/api/reports/**', (route) => {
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

		await page.route('**/api/notifications/**', (route) => {
			return route.fulfill({ status: 200, json: { count: 2, data: [] } });
		});

		await page.route('**/api/users/me', (route) => {
			return route.fulfill({ status: 200, json: memberUser });
		});

		await page.route('**/api/auth/sessions', (route) => {
			return route.fulfill({
				status: 200,
				json: {
					sessions: [
						{
							familyId: 'fam-web',
							deviceLabel: 'Web · Chrome en Linux',
							createdAt: '2026-12-30T14:00:00.000Z',
							expiresAt: '2027-01-29T14:00:00.000Z',
							isCurrent: true,
						},
						{
							familyId: 'fam-mobile',
							deviceLabel: 'Mobile App',
							createdAt: '2026-12-29T10:00:00.000Z',
							expiresAt: '2027-01-28T10:00:00.000Z',
							isCurrent: false,
						},
					],
				},
			});
		});

		await page.route('**/api/auth/sessions/*', (route) => {
			if (route.request().method() === 'DELETE') {
				revokedFamily = route.request().url().split('/').pop() ?? null;
				return route.fulfill({ status: 200, json: { success: true } });
			}
			return route.continue();
		});

		await page.route('**/api/auth/logout', (route) => {
			logoutBody = route.request().postDataJSON();
			return route.fulfill({ status: 201, json: { success: true } });
		});

		// Profile page no longer renders provisional Push Notifications section
		await page.goto('/member/profile');
		await page.waitForLoadState('networkidle');
		await expect(
			page.getByRole('heading', { name: 'Notificaciones Push' }),
		).toHaveCount(0);

		// Open extended Settings Modal from navbar gear button
		await page.getByRole('button', { name: 'Configuración' }).click();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();

		// General tab: profile shortcut, theme controls, and language placeholder
		await expect(dialog.getByText('Lucía Configuración')).toBeVisible();
		await expect(
			dialog.getByRole('button', { name: 'Ir a mi perfil' }),
		).toBeVisible();
		await dialog.getByRole('button', { name: /Oscuro/i }).click();
		await expect(
			dialog.getByRole('button', { name: /Oscuro/i }),
		).toHaveAttribute('aria-pressed', 'true');
		await expect(
			dialog.getByRole('button', { name: /Español \(México\)/i }),
		).toHaveAttribute('aria-pressed', 'true');
		await expect(
			dialog.getByRole('button', { name: /English/i }),
		).toBeDisabled();

		// Notifications tab: migrated PushNotificationToggle in soft embedded mode
		await dialog.getByRole('tab', { name: 'Notificaciones' }).click();
		await expect(
			dialog.getByRole('heading', { name: 'Notificaciones Push' }),
		).toBeVisible();
		await expect(dialog.locator('.brutalist-section')).toHaveCount(0);

		// Session tab: active devices list, revoke non-current device, and logout all
		await dialog.getByRole('tab', { name: 'Sesión' }).click();
		await expect(dialog.getByText('Web · Chrome en Linux')).toBeVisible();
		await expect(
			dialog.getByText('Sesión actual', { exact: true }),
		).toBeVisible();
		await expect(dialog.getByText('Mobile App')).toBeVisible();

		await dialog.getByRole('button', { name: 'Revocar' }).click();
		expect(revokedFamily).toBe('fam-mobile');
		await expect(dialog.getByText('Mobile App')).toHaveCount(0);

		// Two-step logout all devices
		const logoutAllBtn = dialog.getByRole('button', {
			name: 'Cerrar en todos los dispositivos',
		});
		await logoutAllBtn.click();
		await dialog
			.getByRole('button', { name: '¿Cerrar en todos los dispositivos?' })
			.click();
		await expect(page).toHaveURL(/\/auth\/login/);
		expect(logoutBody).toEqual({ logoutAll: true });
	});
});
