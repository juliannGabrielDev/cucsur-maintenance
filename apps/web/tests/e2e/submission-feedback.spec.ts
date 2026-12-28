import { expect, test } from '@playwright/test';

const memberUser = {
	id: 'user-member',
	name: 'Miembro Demo',
	email: 'miembro@cucsur.udg.mx',
	role: 'MEMBER',
	isActive: true,
	department: { id: 'dept-1', name: 'Área Demo' },
};

const headUser = {
	id: 'user-head',
	name: 'Jefatura Demo',
	email: 'jefatura@cucsur.udg.mx',
	role: 'DEPARTMENT_HEAD',
	isActive: true,
	department: { id: 'dept-1', name: 'Área Demo' },
};

// Minimal valid 1x1 PNG
const TINY_PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
	'base64',
);

async function seedSession(context, page, user) {
	await context.addCookies([
		{ name: 'authToken', value: 'synthetic-token', url: 'http://127.0.0.1:3457' },
		{
			name: 'authUser',
			value: encodeURIComponent(JSON.stringify(user)),
			url: 'http://127.0.0.1:3457',
		},
	]);

	await page.route('**/notifications**', (route) => route.fulfill({ json: [] }));
	await page.route('**/departments/public/list', (route) =>
		route.fulfill({ json: [{ id: 'dept-1', name: 'Área Demo' }] }),
	);
	await page.route('**/users/me', (route) => route.fulfill({ json: user }));
	await page.route('**/reports/stats**', (route) => route.fulfill({ json: {} }));
	await page.route('**/reports/list**', (route) =>
		route.fulfill({ json: { data: [], total: 0, page: 1, limit: 10, totalPages: 1 } }),
	);
	await page.route('**/reports/rep-**', (route) =>
		route.fulfill({
			json: {
				id: 'rep-created-1',
				folio: 'SOL-2026-001',
				type: 'SERVICE_REQUEST',
				category: 'SUPPLIES',
				subject: 'Marcadores de pizarrón',
				description: 'Necesitamos marcadores negros.',
				status: 'APPROVED',
				priority: 'NORMAL',
				sede: 'CUCSUR_AUTLAN',
				location: 'Edificio A',
				createdBy: memberUser,
				evidence: [],
				workLogs: [],
				statusHistory: [],
				createdAt: '2026-12-28T10:00:00.000Z',
				updatedAt: '2026-12-28T10:00:00.000Z',
			},
		}),
	);
}

test.describe('CUCSUR-UX-034 · Web submission feedback (WEB-011, WEB-012)', () => {
	test('FaultForm keeps submit enabled, focuses first invalid, labels/focuses Otro, guards evidence lightbox, and reuses uploaded evidenceIds on retry without alert()', async ({
		browser,
	}) => {
		const context = await browser.newContext();
		const page = await context.newPage();
		const nativeDialogs: string[] = [];
		page.on('dialog', async (dialog) => {
			nativeDialogs.push(`${dialog.type()}:${dialog.message()}`);
			await dialog.dismiss();
		});

		try {
			await seedSession(context, page, memberUser);
			await page.route('**/departments/my', (route) => route.fulfill({ json: [] }));

			let uploadCount = 0;
			let createAttempts = 0;
			let lastCreateBody: Record<string, unknown> | null = null;

			await page.route('**/upload', async (route) => {
				if (route.request().method() === 'POST') {
					uploadCount += 1;
					return route.fulfill({ json: { ids: ['ev-staged-1'] } });
				}
				return route.continue();
			});
			await page.route('**/reports/create', async (route) => {
				if (route.request().method() === 'POST') {
					createAttempts += 1;
					lastCreateBody = route.request().postDataJSON();
					if (createAttempts === 1) {
						return route.fulfill({
							status: 500,
							json: { message: 'Internal Server Error' },
						});
					}
					return route.fulfill({ status: 201, json: { id: 'rep-created-1' } });
				}
				return route.continue();
			});

			await page.goto('/member/reports/new-fault');
			const submit = page.getByRole('button', { name: /finalizar y reportar/i });
			await expect(submit).toBeEnabled();

			// Empty submit focuses first invalid control (first category button)
			await submit.click();
			await expect(page.locator('#fault-category-error')).toBeVisible();
			await expect(page.locator('.fault-type-card').first()).toBeFocused();

			// Select category + "Otro" custom subject (labeled & focused)
			await page.locator('.fault-type-card').first().click();
			await page.locator('.radio-option', { hasText: 'Otro' }).click();
			const customSubject = page.locator('#fault-custom-subject');
			await expect(customSubject).toBeVisible();
			await expect(customSubject).toBeFocused();
			await expect(page.locator('label[for="fault-custom-subject"]')).toBeVisible();
			await customSubject.fill('Falla en tablero principal');

			await page.locator('#description').fill('Se corta la luz al encender proyector.');
			await page.locator('#sede').selectOption('CUCSUR_AUTLAN');
			await page.locator('#location').fill('Edificio C, aula 4');

			// Attempting >2 images shows inline error without window.alert()
			const fileInput = page.locator('input[type="file"]');
			await fileInput.setInputFiles([
				{ name: 'a.png', mimeType: 'image/png', buffer: TINY_PNG },
				{ name: 'b.png', mimeType: 'image/png', buffer: TINY_PNG },
				{ name: 'c.png', mimeType: 'image/png', buffer: TINY_PNG },
			]);
			await expect(page.locator('#fault-evidence-error')).toContainText('Máximo 2 fotos');
			expect(nativeDialogs).toHaveLength(0);

			// Attach 1 valid image and test keyboard-accessible lightbox dialog
			await fileInput.setInputFiles({
				name: 'ev.png',
				mimeType: 'image/png',
				buffer: TINY_PNG,
			});
			const thumbBtn = page.getByRole('button', { name: 'Ampliar evidencia 1' });
			await expect(thumbBtn).toBeVisible();
			await thumbBtn.focus();
			await thumbBtn.press('Enter');

			const dialog = page.getByRole('dialog', { name: 'Vista previa de evidencia' });
			await expect(dialog).toBeVisible();
			await expect(dialog).toHaveAttribute('aria-modal', 'true');
			await expect(page.getByRole('button', { name: 'Cerrar vista previa' })).toBeFocused();
			await page.keyboard.press('Escape');
			await expect(dialog).toHaveCount(0);
			await expect(thumbBtn).toBeFocused();

			// First submit fails 500 -> inline alert, no window.alert, input preserved
			await submit.click();
			await expect(page.locator('#fault-submit-error')).toBeVisible();
			await expect(page.locator('#fault-submit-error')).toHaveAttribute('role', 'alert');
			await expect(page.locator('#location')).toHaveValue('Edificio C, aula 4');
			expect(uploadCount).toBe(1);
			expect(nativeDialogs).toHaveLength(0);

			// Retry reuses staged evidenceIds without re-uploading!
			await Promise.all([
				page.waitForURL('**/member/reports/rep-created-1'),
				submit.click(),
			]);
			expect(uploadCount).toBe(1);
			expect(createAttempts).toBe(2);
			expect(lastCreateBody?.evidenceIds).toEqual(['ev-staged-1']);
			expect(lastCreateBody?.subject).toBe('Falla en tablero principal');
			await expect(page.getByRole('status').filter({ hasText: 'Falla reportada' })).toBeVisible();
		} finally {
			await context.close();
		}
	});

	test('ServiceForm supports Otros materiales custom subject, redirects to detail with toast, and shows inline error on Head /departments/my 500', async ({
		browser,
	}) => {
		const context = await browser.newContext();
		const page = await context.newPage();
		const dialogs: string[] = [];
		page.on('dialog', async (dialog) => {
			dialogs.push(`${dialog.type()}:${dialog.message()}`);
			await dialog.dismiss();
		});

		try {
			await seedSession(context, page, headUser);

			let deptCalls = 0;
			await page.route('**/departments/my', (route) => {
				deptCalls += 1;
				if (deptCalls === 1) {
					return route.fulfill({ status: 500, json: { message: 'Boom' } });
				}
				return route.fulfill({
					json: [
						{ id: 'dept-1', name: 'Área Uno' },
						{ id: 'dept-2', name: 'Área Dos' },
					],
				});
			});

			let sentPayload: Record<string, unknown> | null = null;
			await page.route('**/reports/create', (route) => {
				if (route.request().method() === 'POST') {
					sentPayload = route.request().postDataJSON();
					return route.fulfill({ status: 201, json: { id: 'rep-created-1' } });
				}
				return route.continue();
			});

			await page.goto('/head/reports/new-service');

			// Failed /departments/my surfaces inline error + Reintentar
			await expect(page.getByText('No pudimos cargar tus departamentos asignados.')).toBeVisible();
			await page.getByRole('button', { name: 'Reintentar' }).click();
			await expect(page.locator('#service-department')).toBeVisible();
			await page.locator('#service-department').selectOption('dept-2');

			// Select Materiales -> Otros materiales (labeled & focused)
			await page.locator('.service-type-card', { hasText: 'Materiales' }).click();
			await page.locator('.radio-option', { hasText: 'Otros materiales' }).click();
			const customInput = page.locator('#service-custom-subject');
			await expect(customInput).toBeVisible();
			await expect(customInput).toBeFocused();
			await customInput.fill('Marcadores de pizarrón');

			await page.locator('#description').fill('Necesitamos marcadores negros.');
			await page.locator('#sede').selectOption('CUCSUR_AUTLAN');
			await page.locator('#location').fill('Edificio A');

			await Promise.all([
				page.waitForURL('**/head/reports/rep-created-1'),
				page.getByRole('button', { name: /finalizar y solicitar/i }).click(),
			]);

			expect(dialogs).toHaveLength(0);
			expect(sentPayload?.subject).toBe('Marcadores de pizarrón');
			expect(sentPayload?.departmentId).toBe('dept-2');
			await expect(
				page.getByRole('status').filter({ hasText: 'Solicitud de servicio enviada' }),
			).toBeVisible();
		} finally {
			await context.close();
		}
	});
});
