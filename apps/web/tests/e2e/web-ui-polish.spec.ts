import { expect, test } from '@playwright/test';

const memberUser = {
	id: 'u-ui-polish-member',
	name: 'Lucía Morales',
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

async function seedAuthenticatedRoutes(
	page: import('@playwright/test').Page,
	context: import('@playwright/test').BrowserContext,
) {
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
					pending: 1,
					approved: 0,
					inProgress: 0,
					resolved: 0,
					closed: 0,
					rejected: 0,
					cancelled: 0,
					total: 1,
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
		return route.fulfill({ status: 200, json: { count: 1, data: [] } });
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
}

test.describe('CUCSUR-WEB-053 · Web UI polish fixes', () => {
	test('mobile footer badges wrap cleanly without column overlap or horizontal overflow', async ({
		page,
		context,
	}) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await seedAuthenticatedRoutes(page, context);

		await page.goto('/member');
		await page.waitForLoadState('networkidle');

		const footer = page.locator('footer');
		await footer.scrollIntoViewIfNeeded();
		const footerBox = await footer.boundingBox();
		expect(footerBox).not.toBeNull();

		const soonBadges = footer.locator('.footer__soon');
		expect(await soonBadges.count()).toBeGreaterThanOrEqual(5);

		const badgeBoxes = [];
		for (let i = 0; i < (await soonBadges.count()); i++) {
			const box = await soonBadges.nth(i).boundingBox();
			expect(box).not.toBeNull();
			// Badge stays strictly inside footer bounds (no right-edge clipping)
			expect(box!.x).toBeGreaterThanOrEqual(footerBox!.x);
			expect(box!.x + box!.width).toBeLessThanOrEqual(footerBox!.x + footerBox!.width);
			badgeBoxes.push(box!);
		}

		// Ensure no two "Próximamente" badges overlap
		for (let i = 0; i < badgeBoxes.length; i++) {
			for (let j = i + 1; j < badgeBoxes.length; j++) {
				const a = badgeBoxes[i]!;
				const b = badgeBoxes[j]!;
				const overlapsX = a.x < b.x + b.width && a.x + a.width > b.x;
				const overlapsY = a.y < b.y + b.height && a.y + a.height > b.y;
				expect(overlapsX && overlapsY).toBe(false);
			}
		}

		// Check disabled links stay inside their grid column
		const columnChecks = await footer.evaluate((el) => {
			const cols = Array.from(el.querySelectorAll('.footer__column'));
			return cols.map((col) => {
				const colRect = col.getBoundingClientRect();
				const links = Array.from(col.querySelectorAll('.footer__link'));
				return links.every((link) => {
					const r = link.getBoundingClientRect();
					return r.right <= colRect.right + 1 && r.left >= colRect.left - 1;
				});
			});
		});
		expect(columnChecks.every(Boolean)).toBe(true);
	});

	test('mobile settings modal uses vertical stacked sections with no horizontal tab bar', async ({
		page,
		context,
	}) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await seedAuthenticatedRoutes(page, context);

		await page.goto('/member');
		await page.waitForLoadState('networkidle');

		await page.getByRole('button', { name: 'Configuración' }).click();
		const dialog = page.getByRole('dialog');
		await expect(dialog).toBeVisible();

		// Horizontal tablist is absent on mobile
		await expect(dialog.getByRole('tablist')).toHaveCount(0);
		await expect(dialog.getByRole('tab')).toHaveCount(0);

		// All sections are directly accessible in one scrollable view
		await expect(dialog.getByRole('heading', { name: 'Cuenta y perfil' })).toBeVisible();
		await expect(dialog.getByRole('heading', { name: 'Apariencia' })).toBeVisible();
		await expect(dialog.getByRole('heading', { name: 'Idioma' })).toBeVisible();
		await expect(dialog.getByRole('heading', { name: 'Notificaciones Push' })).toBeVisible();
		await expect(dialog.getByRole('heading', { name: 'Sesiones activas' })).toBeVisible();
		await expect(dialog.getByRole('heading', { name: 'Cerrar sesión' })).toBeVisible();
		await expect(dialog.getByText('Web · Chrome en Linux')).toBeVisible();
	});

	test('notification badge uses dark inverse-surface styling in light mode and adapts in dark mode', async ({
		page,
		context,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedAuthenticatedRoutes(page, context);

		await page.goto('/member');
		await page.waitForLoadState('networkidle');

		const badge = page.getByTestId('unread-notifications-badge');
		await expect(badge).toBeVisible();
		await expect(badge).toHaveText('1');

		const readTokenColors = async () =>
			badge.evaluate((el) => {
				const root = getComputedStyle(document.documentElement);
				const probe = document.createElement('span');
				probe.style.display = 'none';
				document.body.appendChild(probe);
				const resolve = (expr: string) => {
					probe.style.backgroundColor = expr;
					return getComputedStyle(probe).backgroundColor;
				};
				const result = {
					bg: getComputedStyle(el).backgroundColor,
					color: getComputedStyle(el).color,
					danger: resolve(root.getPropertyValue('--color-danger').trim()),
					expectedBg: resolve(
						root.getPropertyValue('--color-inverse-surface-container-low').trim(),
					),
					expectedColor: resolve(root.getPropertyValue('--color-inverse-on-surface').trim()),
				};
				probe.remove();
				return result;
			});

		const light = await readTokenColors();
		expect(light.bg).not.toBe(light.danger);
		expect(light.bg).toBe(light.expectedBg);
		expect(light.color).toBe(light.expectedColor);

		// Switch to dark mode and confirm inverse adaptation
		await page.evaluate(() => document.documentElement.classList.add('dark'));
		const dark = await readTokenColors();
		expect(dark.bg).not.toBe(light.bg);
		expect(dark.bg).toBe(dark.expectedBg);
		expect(dark.color).toBe(dark.expectedColor);
	});

	test('home title and subtitle spacing is tightened', async ({ page, context }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedAuthenticatedRoutes(page, context);

		await page.goto('/member');
		await page.waitForLoadState('networkidle');

		const metrics = await page.evaluate(() => {
			const title = document.querySelector('.page__title');
			const subtitle = document.querySelector('.page__subtitle');
			if (!title || !subtitle) return null;
			const titleStyle = getComputedStyle(title);
			const tRect = title.getBoundingClientRect();
			const sRect = subtitle.getBoundingClientRect();
			return {
				fontSize: parseFloat(titleStyle.fontSize),
				lineHeight: parseFloat(titleStyle.lineHeight),
				gap: sRect.top - tRect.bottom,
			};
		});

		expect(metrics).not.toBeNull();
		// Line-height ratio tightened well below legacy leading-snug (1.375)
		expect(metrics!.lineHeight / metrics!.fontSize).toBeLessThanOrEqual(1.12);
		expect(metrics!.gap).toBeLessThanOrEqual(8);
	});
});
