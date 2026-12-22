import { test, expect } from '@playwright/test';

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

	test('renders verify-email missing-token state with resend form', async ({
		page,
	}) => {
		await page.goto('/auth/verify-email');
		await expect(
			page.getByRole('heading', { name: 'Enlace incompleto' }),
		).toBeVisible();
		await expect(
			page.getByRole('button', { name: /reenviar enlace/i }),
		).toBeVisible();
	});

	test('keeps role sessions isolated across browser contexts', async ({
		browser,
	}) => {
		const ctxA = await browser.newContext();
		const ctxB = await browser.newContext();
		try {
			const pageA = await ctxA.newPage();
			const pageB = await ctxB.newPage();
			await pageA.goto('/auth/login');
			await pageB.goto('/auth/login');
			await pageA.evaluate(() =>
				localStorage.setItem('remembered_email', 'a@cucsur.udg.mx'),
			);
			const valueInB = await pageB.evaluate(() =>
				localStorage.getItem('remembered_email'),
			);
			expect(valueInB).toBeNull();
		} finally {
			await ctxA.close();
			await ctxB.close();
		}
	});
});
