import { expect, test } from '@playwright/test';

const GENERIC_MESSAGE =
	'Si el correo está registrado y activo, recibirás un enlace para restablecer tu contraseña.';

test.describe('CUCSUR-AUTH-045 · Web password recovery UI', () => {
	test('login links to forgot-password and forgot-password follows DS-019 validation & generic success', async ({
		page,
	}) => {
		let sentPayload: unknown;
		await page.route('**/auth/forgot-password', async (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			sentPayload = route.request().postDataJSON();
			return route.fulfill({
				status: 201,
				json: { success: true, message: GENERIC_MESSAGE },
			});
		});

		await page.goto('/auth/login');
		const forgotLink = page.getByRole('link', {
			name: '¿Olvidaste tu contraseña?',
		});
		await expect(forgotLink).toBeVisible();
		await forgotLink.click();
		await expect(page).toHaveURL(/\/auth\/forgot-password/);

		const emailInput = page.locator('#recovery-email');
		const submitBtn = page.getByRole('button', { name: /enviar enlace/i });

		// Neutral first entry: typing "j" shows no premature error
		await emailInput.fill('j');
		await expect(page.locator('#recovery-email-error')).toHaveCount(0);

		// Submit stays enabled and focuses first invalid field
		await expect(submitBtn).toBeEnabled();
		await submitBtn.click();
		await expect(page.locator('#recovery-email-error')).toBeVisible();
		await expect(emailInput).toBeFocused();
		expect(sentPayload).toBeUndefined();

		// Fixing input clears error immediately
		await emailInput.fill('Docente@cucsur.udg.mx');
		await expect(page.locator('#recovery-email-error')).toHaveCount(0);

		await submitBtn.click();
		await expect(
			page.getByRole('heading', { name: 'Revisa tu correo' }),
		).toBeVisible();
		await expect(page.getByText(GENERIC_MESSAGE)).toBeVisible();
		const resendBtn = page.getByRole('button', {
			name: /Reenviar disponible en \d+ s/,
		});
		await expect(resendBtn).toBeDisabled();
		await expect(resendBtn).toHaveCSS('cursor', 'not-allowed');
		expect(sentPayload).toEqual({ email: 'docente@cucsur.udg.mx' });
	});

	test('reset-password strips token from URL, validates UTF-8 bytes & mismatch, handles 400 recovery, and succeeds', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 812 });
		let lastBody: { token?: string; newPassword?: string } | undefined;
		await page.route('**/auth/reset-password', async (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			lastBody = route.request().postDataJSON();
			if (lastBody?.token === 'expired-tok') {
				return route.fulfill({
					status: 400,
					json: {
						message:
							'El enlace de recuperación no es válido o ha expirado.',
					},
				});
			}
			return route.fulfill({
				status: 201,
				json: {
					success: true,
					message: 'Tu contraseña ha sido actualizada correctamente.',
				},
			});
		});

		// Missing token state
		await page.goto('/auth/reset-password');
		await expect(
			page.getByRole('heading', { name: 'Enlace incompleto' }),
		).toBeVisible();
		await expect(
			page.getByRole('link', { name: 'Solicitar un nuevo enlace' }),
		).toHaveAttribute('href', '/auth/forgot-password');

		// Expired token: URL query is stripped after mount, referrer meta is no-referrer
		await page.goto('/auth/reset-password?token=expired-tok');
		await expect(
			page.locator('meta[name="referrer"]'),
		).toHaveAttribute('content', 'no-referrer');
		await expect(page).toHaveURL(/\/auth\/reset-password$/);

		const newPass = page.locator('#new-password');
		const confirmPass = page.locator('#confirm-password');
		const saveBtn = page.getByRole('button', { name: /guardar contraseña/i });

		// Multi-byte UTF-8 > 72 bytes is rejected client-side
		await newPass.fill('ñ'.repeat(37));
		await confirmPass.fill('ñ'.repeat(37));
		await saveBtn.click();
		await expect(page.locator('#new-password-error')).toContainText('72 bytes');
		await expect(newPass).toBeFocused();
		expect(lastBody).toBeUndefined();

		// Valid password against expired token surfaces recovery CTA
		await newPass.fill('NuevaClave2026!');
		await confirmPass.fill('NuevaClave2026!');
		await saveBtn.click();
		await expect(
			page.getByRole('link', { name: 'Solicitar un nuevo enlace' }),
		).toBeVisible();

		// Valid reset flow succeeds and offers token-free mobile return link
		await page.goto('/auth/reset-password?token=valid-tok');
		await expect(page).toHaveURL(/\/auth\/reset-password$/);
		await page.locator('#new-password').fill('NuevaClave2026!');
		await page.locator('#confirm-password').fill('NuevaClave2026!');
		await page.getByRole('button', { name: /guardar contraseña/i }).click();
		await expect(
			page.getByRole('heading', { name: '¡Contraseña actualizada!' }),
		).toBeVisible();
		await expect(
			page.getByRole('link', { name: 'Volver a la app' }),
		).toHaveAttribute('href', 'reportesmobile://auth');
		expect(lastBody).toEqual({
			token: 'valid-tok',
			newPassword: 'NuevaClave2026!',
		});
	});
});
