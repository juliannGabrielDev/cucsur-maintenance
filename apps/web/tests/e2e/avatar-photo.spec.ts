import { expect, test } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3457';

const ONE_PIXEL_PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64',
);

const memberUser = {
	id: 'u-avatar-member',
	name: 'Sofía Foto',
	email: 'sofia@cucsur.udg.mx',
	role: 'MEMBER',
	isActive: true,
	departmentId: null,
	department: null,
	headedDepartments: [],
	specialties: [],
	avatar: null,
	avatarPhotoUrl: null as string | null,
	createdAt: '2026-01-01T00:00:00.000Z',
};

test.describe('CUCSUR-AUTH-051 · Web profile photo upload', () => {
	test('rejects SVG client-side, uploads optimized PNG, renders blob photo, and deletes back to Humation', async ({
		page,
		context,
	}) => {
		let putCalls = 0;
		let deleteCalls = 0;
		let currentPhotoUrl: string | null = null;
		let photoVersion = '11111111-1111-4111-8111-111111111111';

		await context.addCookies([
			{
				name: 'authToken',
				value: 'valid-jwt',
				url: BASE_URL,
			},
			{
				name: 'authUser',
				value: encodeURIComponent(JSON.stringify(memberUser)),
				url: BASE_URL,
			},
		]);

		await page.route('**/api/notifications/**', (route) =>
			route.fulfill({ status: 200, json: { count: 0, data: [] } }),
		);

		await page.route('**/api/users/me', (route) =>
			route.fulfill({
				status: 200,
				json: { ...memberUser, avatarPhotoUrl: currentPhotoUrl },
			}),
		);

		await page.route('**/api/users/me/avatar-photo', async (route) => {
			const method = route.request().method();
			if (method === 'PUT') {
				putCalls += 1;
				currentPhotoUrl = `/users/${memberUser.id}/avatar-photo?v=${photoVersion}`;
				return route.fulfill({
					status: 200,
					json: { ...memberUser, avatarPhotoUrl: currentPhotoUrl },
				});
			}
			if (method === 'DELETE') {
				deleteCalls += 1;
				currentPhotoUrl = null;
				return route.fulfill({
					status: 200,
					json: { avatarPhotoUrl: null },
				});
			}
			return route.continue();
		});

		await page.route(`**/api/users/${memberUser.id}/avatar-photo**`, (route) =>
			route.fulfill({
				status: 200,
				contentType: 'image/png',
				body: ONE_PIXEL_PNG,
			}),
		);

		await page.goto(`${BASE_URL}/member/profile`);
		await expect(page.getByRole('heading', { name: 'Mi Perfil' })).toBeVisible();

		// Open avatar editor and switch to Foto de perfil tab
		await page.getByRole('button', { name: 'Cambiar avatar' }).click();
		await page.getByRole('button', { name: 'Foto de perfil' }).click();

		// Reject SVG client-side without calling PUT
		const fileInput = page.locator('input[type="file"][aria-label="Seleccionar foto de perfil"]');
		await fileInput.setInputFiles({
			name: 'malicious.svg',
			mimeType: 'image/svg+xml',
			buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>'),
		});
		await expect(page.getByRole('alert')).toContainText('SVG');
		expect(putCalls).toBe(0);

		// Upload valid PNG -> triggers optimization & PUT
		await fileInput.setInputFiles({
			name: 'photo.png',
			mimeType: 'image/png',
			buffer: ONE_PIXEL_PNG,
		});
		await expect(page.getByLabel(/Zoom/)).toBeVisible();
		await page.getByRole('button', { name: 'Guardar foto' }).click();

		await expect.poll(() => putCalls).toBe(1);
		const profileImg = page.locator('img[alt="Foto de perfil de Sofía Foto"]').first();
		await expect(profileImg).toBeVisible();
		await expect(profileImg).toHaveAttribute('src', /^blob:/);

		// Re-open modal, verify Humation priority notice, and delete photo with 2-step confirmation
		await page.getByRole('button', { name: 'Cambiar avatar' }).click();
		await page.getByRole('button', { name: 'Avatar ilustrado' }).click();
		await expect(page.getByText(/Tu foto de perfil tiene prioridad/)).toBeVisible();
		await page.getByRole('button', { name: 'Foto de perfil' }).click();
		await page.getByRole('button', { name: 'Eliminar foto' }).click();
		await page.getByRole('button', { name: 'Sí, eliminar' }).click();

		await expect.poll(() => deleteCalls).toBe(1);
		await expect(profileImg).toHaveCount(0);
	});

	test('shows friendly Spanish message on 500 instead of Internal server error and clears stale error on close', async ({
		page,
		context,
	}) => {
		await context.addCookies([
			{ name: 'authToken', value: 'valid-jwt', url: BASE_URL },
			{
				name: 'authUser',
				value: encodeURIComponent(JSON.stringify(memberUser)),
				url: BASE_URL,
			},
		]);

		await page.route('**/api/notifications/**', (route) =>
			route.fulfill({ status: 200, json: { count: 0, data: [] } }),
		);
		await page.route('**/api/users/me', (route) =>
			route.fulfill({ status: 200, json: memberUser }),
		);
		await page.route('**/api/users/me/avatar-photo', (route) =>
			route.fulfill({
				status: 500,
				json: { statusCode: 500, message: 'Internal server error' },
			}),
		);

		await page.goto(`${BASE_URL}/member/profile`);
		await page.getByRole('button', { name: 'Cambiar avatar' }).click();
		await page.getByRole('button', { name: 'Foto de perfil' }).click();

		const fileInput = page.locator('input[type="file"][aria-label="Seleccionar foto de perfil"]');
		await fileInput.setInputFiles({
			name: 'photo.png',
			mimeType: 'image/png',
			buffer: ONE_PIXEL_PNG,
		});
		await page.getByRole('button', { name: 'Guardar foto' }).click();

		const alert = page.getByRole('alert');
		await expect(alert).toBeVisible();
		await expect(alert).toContainText('problema temporal en el servidor');
		await expect(alert).not.toContainText(/internal server error/i);

		// Close and reopen -> stale error is cleared
		await page.getByRole('button', { name: 'Cancelar' }).click();
		await page.getByRole('button', { name: 'Cambiar avatar' }).click();
		await page.getByRole('button', { name: 'Foto de perfil' }).click();
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('falls back to Humation avatar when photo fetch returns 404', async ({
		page,
		context,
	}) => {
		const userWithMissingPhoto = {
			...memberUser,
			avatarPhotoUrl: `/users/${memberUser.id}/avatar-photo?v=22222222-2222-4222-8222-222222222222`,
		};

		await context.addCookies([
			{
				name: 'authToken',
				value: 'valid-jwt',
				url: BASE_URL,
			},
			{
				name: 'authUser',
				value: encodeURIComponent(JSON.stringify(userWithMissingPhoto)),
				url: BASE_URL,
			},
		]);

		await page.route('**/api/notifications/**', (route) =>
			route.fulfill({ status: 200, json: { count: 0, data: [] } }),
		);
		await page.route('**/api/users/me', (route) =>
			route.fulfill({ status: 200, json: userWithMissingPhoto }),
		);
		await page.route(`**/api/users/${memberUser.id}/avatar-photo**`, (route) =>
			route.fulfill({ status: 404, json: { message: 'Foto de perfil no encontrada.' } }),
		);

		await page.goto(`${BASE_URL}/member/profile`);
		await expect(page.getByRole('heading', { name: 'Mi Perfil' })).toBeVisible();
		await expect(page.locator('img[alt="Foto de perfil de Sofía Foto"]')).toHaveCount(0);
		await expect(page.locator('.humation-avatar-box').first()).toBeVisible();
	});
});
