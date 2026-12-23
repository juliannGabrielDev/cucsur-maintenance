import { expect, test } from '@playwright/test';

test.describe('Web auth smoke (CUCSUR-E2E-005 / A16)', () => {
	test('renders login page', async ({ page }) => {
		const res = await page.goto('/auth/login');
		expect(res?.status()).toBe(200);
		await expect(page.getByRole('heading', { name: 'CUCSur' })).toBeVisible();
		await expect(page.getByRole('button', { name: /acceder/i })).toBeVisible();
	});

	test('redirects anonymous /manager to /auth/login', async ({ page }) => {
		await page.goto('/manager');
		await expect(page).toHaveURL(/\/auth\/login/);
	});

	test('renders verify-email missing-token state with resend form', async ({ page }) => {
		await page.goto('/auth/verify-email');
		await expect(page.getByRole('heading', { name: 'Enlace incompleto' })).toBeVisible();
		await expect(page.getByRole('button', { name: /reenviar enlace/i })).toBeVisible();
	});

	test('keeps resend primary on small screens', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await page.route('**/auth/resend-verification', (route) =>
			route.fulfill({ json: { success: true } }),
		);
		await page.goto('/auth/verify-email');
		const form = page.locator('main form');
		await expect(form.getByRole('button')).toHaveCount(1);
		const login = form.getByRole('link', { name: 'Iniciar sesión' });
		await expect(login).toHaveAttribute('href', '/auth/login');
		await expect(login).not.toHaveClass(/\bbtn\b/);
		await form.getByLabel('Correo institucional').fill('demo@cucsur.udg.mx');
		await form.getByRole('button').click();
		await expect(form.getByText(/te enviamos un nuevo enlace/)).toBeVisible();
	});

	test('offers a token-free return to the app after verification', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await page.route('**/auth/verify-email', (route) =>
			route.fulfill({ json: { success: true } }),
		);
		await page.goto('/auth/verify-email?token=demo');
		await expect(page.getByRole('link', { name: 'Volver a la app' })).toHaveAttribute(
			'href',
			'reportesmobile://auth',
		);
	});

	test('keeps role sessions isolated across browser contexts', async ({ browser }) => {
		const ctxA = await browser.newContext();
		const ctxB = await browser.newContext();
		try {
			const pageA = await ctxA.newPage();
			const pageB = await ctxB.newPage();
			await pageA.goto('/auth/login');
			await pageB.goto('/auth/login');
			await pageA.evaluate(() => localStorage.setItem('remembered_email', 'a@cucsur.udg.mx'));
			const valueInB = await pageB.evaluate(() => localStorage.getItem('remembered_email'));
			expect(valueInB).toBeNull();
		} finally {
			await ctxA.close();
			await ctxB.close();
		}
	});
});
test('members can clear an area and register without affiliation', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.route('**/departments/public/list', (route) =>
		route.fulfill({ json: [{ id: 'demo', name: 'Área de prueba' }] }),
	);
	let payload;
	await page.route('**/auth/register', (route) => {
		if (route.request().method() === 'GET') return route.continue();
		if (route.request().method() === 'POST') payload = route.request().postDataJSON();
		return route.fulfill({ json: { success: true } });
	});
	const loaded = page.waitForResponse('**/departments/public/list');
	await page.goto('/auth/register');
	await loaded;
	await page.getByPlaceholder('Escríbelo aquí...').fill('Demo');
	await page.getByPlaceholder('nombre@cucsur.udg.mx').fill('demo@cucsur.udg.mx');
	await page.getByRole('button', { name: /siguiente/i }).click();
	const area = page.getByRole('combobox', { name: 'Carrera o área (opcional)' });
	await expect(page.getByRole('button', { name: /omitir/i })).toBeVisible();
	await area.selectOption('demo');
	await expect(page.getByRole('button', { name: /siguiente/i })).toBeVisible();
	await area.selectOption('');
	await page.getByRole('button', { name: /omitir/i }).click();
	await expect(page.locator('input[type=password]')).toHaveCount(2);
	for (const input of await page.locator('input[type=password]').all())
		await input.fill('demo-pass');
	await page.getByRole('button', { name: /registrarse/i }).click();
	await expect(page.getByRole('heading', { name: /revisa tu correo/i })).toBeVisible();
	expect(payload).toEqual({ name: 'Demo', email: 'demo@cucsur.udg.mx', password: 'demo-pass' });
});
