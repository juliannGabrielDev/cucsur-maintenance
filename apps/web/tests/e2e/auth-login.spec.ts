import { expect, test } from '@playwright/test';

const validUser = {
	id: 'user-member-1',
	name: 'Juan Pérez',
	email: 'juan.perez@cucsur.udg.mx',
	role: 'MEMBER',
	isActive: true,
	departmentId: null,
	specialties: [],
	createdAt: '2026-12-01T00:00:00.000Z',
	updatedAt: '2026-12-01T00:00:00.000Z',
};

function makeFakeJwt() {
	const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
	const exp = Math.floor(Date.now() / 1000) + 3600;
	const payload = Buffer.from(
		JSON.stringify({ sub: validUser.id, role: validUser.role, exp }),
	).toString('base64url');
	return `${header}.${payload}.sig`;
}

test.describe('CUCSUR-UX-020 · Web sign-in validation and feedback (WEB-001)', () => {
	test('stays neutral on first keystroke, validates on blur, and clears immediately on correction', async ({
		page,
	}) => {
		await page.goto('/auth/login');
		const email = page.locator('#email');
		const password = page.locator('#password');

		// Wait for entrance animation to finish before measuring vertical position
		await page.waitForTimeout(1100);
		const beforeBox = await password.boundingBox();
		expect(beforeBox).not.toBeNull();

		await email.fill('j');
		await page.waitForTimeout(450);

		await expect(page.locator('#email-error')).toHaveCount(0);
		await expect(email).toHaveAttribute('aria-invalid', 'false');

		const afterTypeBox = await password.boundingBox();
		expect(afterTypeBox?.y).toBe(beforeBox?.y);

		// Blur triggers inline error with accessible association
		await email.blur();
		const emailError = page.locator('#email-error');
		await expect(emailError).toBeVisible();
		await expect(emailError).toHaveAttribute('role', 'alert');
		await expect(emailError).toHaveText('Ingresa un correo electrónico válido.');
		await expect(email).toHaveAttribute('aria-invalid', 'true');
		await expect(email).toHaveAttribute('aria-describedby', 'email-error');

		// Fixing the email clears the error immediately without submitting
		await email.fill('juan.perez@cucsur.udg.mx');
		await expect(page.locator('#email-error')).toHaveCount(0);
		await expect(email).toHaveAttribute('aria-invalid', 'false');
	});

	test('reports required empty error and focuses the first invalid control on submit', async ({
		page,
	}) => {
		let loginCalls = 0;
		await page.route('**/auth/login', async (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			loginCalls += 1;
			await route.abort();
		});

		await page.goto('/auth/login');
		const submit = page.getByRole('button', { name: /acceder/i });
		const email = page.locator('#email');
		const password = page.locator('#password');

		await expect(submit).toBeEnabled();
		await submit.click();

		await expect(page.locator('#email-error')).toHaveText('El correo electrónico es obligatorio.');
		await expect(page.locator('#password-error')).toHaveText('La contraseña es obligatoria.');
		await expect(email).toBeFocused();
		expect(loginCalls).toBe(0);

		// Valid email + empty password moves focus to password
		await email.fill('juan.perez@cucsur.udg.mx');
		await submit.click();
		await expect(page.locator('#password-error')).toHaveText('La contraseña es obligatoria.');
		await expect(password).toBeFocused();
		expect(loginCalls).toBe(0);
	});

	test('shows 401 banner above submit, preserves input, skips saving rejected email, and clears on edit', async ({
		page,
	}) => {
		await page.route('**/auth/login', (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			return route.fulfill({
				status: 401,
				contentType: 'application/json',
				body: JSON.stringify({
					message: 'El correo electrónico o la contraseña son incorrectos.',
				}),
			});
		});

		await page.goto('/auth/login?redirect=/member');
		const email = page.locator('#email');
		const password = page.locator('#password');
		const remember = page.getByLabel('Recordar mi correo');
		const submit = page.getByRole('button', { name: /acceder/i });

		await email.fill('wrong@cucsur.udg.mx');
		await password.fill('bad-pass');
		await page.locator('label[for="remember-me"]').click();
		await expect(remember).toBeChecked();
		await submit.click();

		const banner = page.locator('#login-form-error');
		await expect(banner).toBeVisible();
		await expect(banner).toHaveAttribute('role', 'alert');
		await expect(banner).toContainText('El correo electrónico o la contraseña son incorrectos.');
		await expect(page).toHaveURL(/\/auth\/login\?redirect=%2Fmember|\/auth\/login\?redirect=\/member/);

		const bannerBox = await banner.boundingBox();
		const submitBox = await submit.boundingBox();
		expect(bannerBox && submitBox && bannerBox.y < submitBox.y).toBe(true);

		// Input preserved and rejected email NOT persisted
		await expect(email).toHaveValue('wrong@cucsur.udg.mx');
		await expect(password).toHaveValue('bad-pass');
		expect(await page.evaluate(() => localStorage.getItem('remembered_email'))).toBeNull();

		// Editing clears stale rejection banner immediately
		await password.fill('bad-pass-2');
		await expect(banner).toHaveCount(0);
	});

	test('distinguishes network failures and 500 errors in Spanish', async ({ page }) => {
		let failMode: 'network' | 'server' = 'network';
		await page.route('**/auth/login', (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			if (failMode === 'network') {
				return route.abort('failed');
			}
			return route.fulfill({
				status: 500,
				contentType: 'application/json',
				body: JSON.stringify({ message: 'Internal Server Error' }),
			});
		});

		await page.goto('/auth/login');
		await page.locator('#email').fill('juan.perez@cucsur.udg.mx');
		await page.locator('#password').fill('secret123');
		const submit = page.getByRole('button', { name: /acceder/i });
		const banner = page.locator('#login-form-error');

		await submit.click();
		await expect(banner).toContainText('No pudimos conectar con el servicio.');

		failMode = 'server';
		await submit.click();
		await expect(banner).toContainText('problema temporal');
	});

	test('exposes accessible password toggle, persists normalized remembered email on success, and keeps redirect', async ({
		page,
	}) => {
		let sentBody: { email?: string; password?: string } | null = null;
		await page.route('**/auth/login', (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			sentBody = route.request().postDataJSON() ?? route.request().postData();
			return route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ token: makeFakeJwt(), user: validUser }),
			});
		});
		await page.route('**/reports/faults/stats**', (route) =>
			route.fulfill({ json: { pending: 0, approved: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0, rejected: 0, cancelled: 0, total: 0 } }),
		);
		await page.route('**/reports/list**', (route) =>
			route.fulfill({ json: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 1 } } }),
		);
		await page.route('**/notifications**', (route) =>
			route.fulfill({ json: { data: [], unreadCount: 0, meta: { total: 0, page: 1, limit: 10, totalPages: 1 } } }),
		);

		await page.goto('/auth/login?redirect=/member');
		const toggle = page.getByRole('button', { name: 'Mostrar contraseña' });
		await expect(toggle).toHaveAttribute('aria-pressed', 'false');
		await toggle.click();
		const hideToggle = page.getByRole('button', { name: 'Ocultar contraseña' });
		await expect(hideToggle).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('#password')).toHaveAttribute('type', 'text');

		await page.locator('#email').fill('  Juan.Perez@CUCSUR.UDG.MX  ');
		await page.locator('#password').fill('secret123');
		await page.locator('label[for="remember-me"]').click();
		await expect(page.locator('#remember-me')).toBeChecked();
		await page.getByRole('button', { name: /acceder/i }).click();

		await expect(page).toHaveURL(/^https?:\/\/[^/]+\/member$/);
		expect(sentBody).toEqual({
			email: 'juan.perez@cucsur.udg.mx',
			password: 'secret123',
		});
		expect(await page.evaluate(() => localStorage.getItem('remembered_email'))).toBe(
			'juan.perez@cucsur.udg.mx',
		);
	});
});
