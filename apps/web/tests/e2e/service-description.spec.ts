import { expect, test } from '@playwright/test';

const DESCRIPTION_ERROR = 'Describe el servicio que necesitas.';

const roleCases = [
	{
		role: 'MEMBER',
		route: '/member/reports/new-service',
		redirectPath: '/member',
		user: {
			id: 'user-member',
			name: 'Miembro Demo',
			email: 'miembro@cucsur.udg.mx',
			role: 'MEMBER',
			isActive: true,
			department: { id: 'dept-1', name: 'Área Demo' },
		},
	},
	{
		role: 'DEPARTMENT_HEAD',
		route: '/head/reports/new-service',
		redirectPath: '/head',
		user: {
			id: 'user-head',
			name: 'Jefatura Demo',
			email: 'jefatura@cucsur.udg.mx',
			role: 'DEPARTMENT_HEAD',
			isActive: true,
			department: { id: 'dept-1', name: 'Área Demo' },
		},
	},
	{
		role: 'TECHNICIAN',
		route: '/technician/reports/new-service',
		redirectPath: '/technician',
		user: {
			id: 'user-tech',
			name: 'Técnico Demo',
			email: 'tecnico@cucsur.udg.mx',
			role: 'TECHNICIAN',
			isActive: true,
			specialties: ['GENERAL'],
		},
	},
	{
		role: 'MANAGER',
		route: '/manager/reports/services/new',
		redirectPath: '/manager',
		user: {
			id: 'user-manager',
			name: 'Gerencia Demo',
			email: 'gerencia@cucsur.udg.mx',
			role: 'MANAGER',
			isActive: true,
		},
	},
];

async function seedSessionAndMocks(context, page, user) {
	await context.addCookies([
		{
			name: 'authToken',
			value: 'synthetic-token',
			url: 'http://127.0.0.1:3457',
		},
		{
			name: 'authUser',
			value: encodeURIComponent(JSON.stringify(user)),
			url: 'http://127.0.0.1:3457',
		},
	]);

	await page.route('**/notifications**', (route) => route.fulfill({ json: [] }));
	await page.route('**/departments/my', (route) =>
		route.fulfill({ json: [{ id: 'dept-1', name: 'Área Demo' }] }),
	);
	await page.route('**/departments/public/list', (route) =>
		route.fulfill({ json: [{ id: 'dept-1', name: 'Área Demo' }] }),
	);
	await page.route('**/reports/stats**', (route) => route.fulfill({ json: {} }));
	await page.route('**/reports/list**', (route) =>
		route.fulfill({ json: { data: [], total: 0, page: 1, limit: 10, totalPages: 1 } }),
	);
	await page.route('**/users/me', (route) => route.fulfill({ json: user }));
}

async function fillRequiredFieldsExceptDescription(page) {
	await page.locator('.service-type-card').first().click();
	await page.locator('.radio-option').first().click();
	await page.locator('#sede').selectOption('CUCSUR_AUTLAN');
	await page.locator('#location').fill('Edificio A, aula 101');
}

test.describe('CUCSUR-UX-021 · Web service description validation', () => {
	test('blocks blank and whitespace submits, preserves input, exposes ARIA error, and submits once when corrected', async ({
		browser,
	}) => {
		const member = roleCases[0];
		const context = await browser.newContext();
		const page = await context.newPage();
		try {
			await seedSessionAndMocks(context, page, member.user);

			const postPayloads = [];
			await page.route('**/reports/create', async (route) => {
				if (route.request().method() === 'POST') {
					postPayloads.push(route.request().postDataJSON());
					return route.fulfill({ status: 201, json: { id: 'rep-1' } });
				}
				return route.continue();
			});

			await page.goto(member.route);
			await fillRequiredFieldsExceptDescription(page);

			const description = page.locator('#description');
			const submit = page.getByRole('button', { name: /finalizar y solicitar/i });

			// Submit with untouched (missing) description
			await submit.click();
			await expect(page.getByRole('alert')).toHaveText(DESCRIPTION_ERROR);
			await expect(description).toHaveAttribute('aria-invalid', 'true');
			await expect(description).toHaveAttribute('aria-describedby', 'description-error');
			await expect(page.locator('#sede')).toHaveValue('CUCSUR_AUTLAN');
			await expect(page.locator('#location')).toHaveValue('Edificio A, aula 101');
			expect(postPayloads).toHaveLength(0);

			// Whitespace-only description stays invalid on blur and submit
			await description.fill('   ');
			await description.blur();
			await expect(page.getByRole('alert')).toHaveText(DESCRIPTION_ERROR);
			await submit.click();
			expect(postPayloads).toHaveLength(0);

			// Valid description clears the error and sends exactly one POST
			await description.fill('  Se requiere cambio de garrafón en coordinación.  ');
			await expect(page.locator('#description-error')).toHaveCount(0);
			await expect(description).not.toHaveAttribute('aria-invalid', 'true');

			await Promise.all([
				page.waitForURL(`**${member.redirectPath}/reports/rep-1`),
				submit.click(),
			]);

			expect(postPayloads).toHaveLength(1);
			expect(postPayloads[0].description).toBe(
				'Se requiere cambio de garrafón en coordinación.',
			);
			expect(postPayloads[0].type).toBe('SERVICE_REQUEST');
		} finally {
			await context.close();
		}
	});

	for (const roleCase of roleCases) {
		test(`${roleCase.role} wrapper enforces required service description`, async ({
			browser,
		}) => {
			const context = await browser.newContext();
			const page = await context.newPage();
			try {
				await seedSessionAndMocks(context, page, roleCase.user);

				let posts = 0;
				await page.route('**/reports/create', (route) => {
					if (route.request().method() === 'POST') posts += 1;
					return route.fulfill({ status: 201, json: { id: 'rep-role' } });
				});

				await page.goto(roleCase.route);
				await fillRequiredFieldsExceptDescription(page);

				await page.locator('#description').fill('  ');
				await page.getByRole('button', { name: /finalizar y solicitar/i }).click();

				await expect(page.locator('#description-error')).toHaveText(DESCRIPTION_ERROR);
				await expect(page.locator('#description')).toHaveAttribute('aria-invalid', 'true');
				expect(posts).toBe(0);
			} finally {
				await context.close();
			}
		});
	}
});
