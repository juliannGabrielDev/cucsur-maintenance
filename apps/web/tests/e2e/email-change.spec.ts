import { expect, test } from '@playwright/test';

const memberUser = {
	id: 'user-member-1',
	name: 'Miembro Demo',
	email: 'old@cucsur.udg.mx',
	pendingEmail: null,
	role: 'MEMBER',
	isActive: true,
	department: { id: 'dept-1', name: 'Área Demo' },
	specialties: [],
	createdAt: '2026-12-01T00:00:00.000Z',
};

test.describe('CUCSUR-AUTH-044 · Web verified email change UI', () => {
	test('verify-email-change page is public and handles success, invalid and missing tokens', async ({
		page,
	}) => {
		await page.route('**/auth/confirm-email-change', async (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			const body = route.request().postDataJSON();
			if (body?.token === 'valid-tok') {
				return route.fulfill({
					status: 201,
					json: {
						success: true,
						email: 'new@cucsur.udg.mx',
						message: 'Tu correo electrónico fue actualizado correctamente.',
					},
				});
			}
			return route.fulfill({
				status: 400,
				json: { message: 'El enlace de cambio de correo ya fue utilizado.' },
			});
		});

		await page.goto('/auth/verify-email-change');
		await expect(page.getByRole('heading', { name: 'Enlace incompleto' })).toBeVisible();

		await page.goto('/auth/verify-email-change?token=bad-tok');
		await expect(page.getByRole('heading', { name: 'Enlace no válido' })).toBeVisible();
		await expect(page.getByText('ya fue utilizado')).toBeVisible();

		await page.goto('/auth/verify-email-change?token=valid-tok');
		await expect(page.getByRole('heading', { name: '¡Correo actualizado!' })).toBeVisible();
		await expect(page.getByText('new@cucsur.udg.mx')).toBeVisible();
	});

	test('profile shows confirmation notice, pendingEmail banner, and cancel action', async ({
		browser,
	}) => {
		const context = await browser.newContext();
		const page = await context.newPage();
		try {
			await context.addCookies([
				{ name: 'authToken', value: 'synthetic-token', url: 'http://127.0.0.1:3457' },
				{
					name: 'authUser',
					value: encodeURIComponent(JSON.stringify(memberUser)),
					url: 'http://127.0.0.1:3457',
				},
			]);

			await page.route('**/notifications**', (route) => route.fulfill({ json: [] }));
			await page.route('**/users/me/edit', (route) =>
				route.fulfill({
					json: {
						...memberUser,
						pendingEmail: 'new@cucsur.udg.mx',
					},
				}),
			);
			let cancelled = false;
			await page.route('**/users/me/cancel-email-change', (route) => {
				cancelled = true;
				return route.fulfill({ status: 201, json: { success: true } });
			});

			await page.goto('/member/profile');
			await page.getByRole('button', { name: /editar/i }).click();
			await page.getByPlaceholder('Correo').fill('new@cucsur.udg.mx');
			await page.getByRole('button', { name: /guardar/i }).click();

			await expect(
				page
					.locator('#main-content')
					.getByText('Te enviamos un enlace de confirmación a new@cucsur.udg.mx'),
			).toBeVisible();
			await expect(
				page.getByText('Cambio de correo pendiente de verificación'),
			).toBeVisible();
			await expect(page.getByText('old@cucsur.udg.mx').first()).toBeVisible();

			await page.getByRole('button', { name: /cancelar cambio/i }).click();
			expect(cancelled).toBe(true);
			await expect(
				page.getByText('Cambio de correo pendiente de verificación'),
			).toHaveCount(0);
		} finally {
			await context.close();
		}
	});
});
