import http from 'node:http';
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:3457';
const MOCK_API_PORT = 3001;

const users = {
	member: {
		id: 'user-member',
		name: 'Miembro Demo',
		email: 'miembro@cucsur.udg.mx',
		role: 'MEMBER',
		isActive: true,
		department: { id: 'dept-1', name: 'Área Demo' },
	},
	head: {
		id: 'user-head',
		name: 'Jefatura Demo',
		email: 'jefatura@cucsur.udg.mx',
		role: 'DEPARTMENT_HEAD',
		isActive: true,
		department: { id: 'dept-1', name: 'Área Demo' },
	},
	technician: {
		id: 'user-tech',
		name: 'Técnico Demo',
		email: 'tecnico@cucsur.udg.mx',
		role: 'TECHNICIAN',
		isActive: true,
		specialties: ['GENERAL'],
	},
	manager: {
		id: 'user-manager',
		name: 'Gerencia Demo',
		email: 'gerencia@cucsur.udg.mx',
		role: 'MANAGER',
		isActive: true,
	},
};

function makeReport(overrides = {}) {
	return {
		id: 'report-ux-022',
		type: 'FAULT',
		category: 'GENERAL',
		subject: 'Fuga de agua en pasillo',
		description: 'Descripción de prueba para validación de acciones por rol.',
		sede: 'CUCSUR_AUTLAN',
		location: 'Edificio A, planta baja',
		impact: 'MEDIUM',
		priority: 'MEDIUM',
		status: 'APPROVED',
		createdAt: '2026-12-20T10:00:00.000Z',
		updatedAt: '2026-12-20T10:00:00.000Z',
		createdById: users.member.id,
		createdBy: users.member,
		departmentId: 'dept-1',
		department: { id: 'dept-1', name: 'Área Demo' },
		assignedToId: null,
		assignedTo: null,
		evidenceUrls: [],
		statusHistory: [],
		workLogs: [],
		...overrides,
	};
}

let mockServer;
let currentUser = users.member;
let currentReport = makeReport();
let technicianListCalls = 0;
let lastTechnicianListQuery = null;
let techniciansFixture = [];
let rejectPayload = null;
let reassignPayload = null;
let statsStatusCode = 200;
let faultsStatsStatusCode = null;
let servicesStatsStatusCode = null;
let statsPayload = { total: 5, pending: 2, assigned: 1, inProgress: 1, resolved: 1 };
let faultsStatsOverride = null;
let servicesStatsOverride = null;
let lastFaultsStatsQuery = null;
let lastServicesStatsQuery = null;
let departmentsStatusCode = 200;
let myDepartmentsCalls = 0;
let myDepartmentsFixture = null;
let approveStatusCode = 200;
let technicianListStatusCode = 200;
let priorityStatusCode = 200;
let faultsStatsCalls = 0;
let workLogStatusCode = 200;
let workLogCalls = 0;
let lastWorkLogPayload = null;
let listStatusCode = 200;
let lastListQuery = null;
let listResponseOverride = null;
let profileEditStatusCode = 200;
let deletedAccessCodeId = null;
let reportViewStatusCode = 200;
let notificationsListStatusCode = 200;
let notificationMutateStatusCode = 200;
let notificationsFixture = [];
let accessCodeDeleteStatusCode = 200;
let accessCodeStatsCalls = 0;
let departmentFixture = null;
let departmentEditStatusCode = 200;
let departmentReportsListCalls = 0;
let departmentUsersListCalls = 0;
let managedUserFixture = null;
let managedUserEditStatusCode = 200;
let exportStatusCode = 200;
let lastExportQuery = null;
let departmentDeleteStatusCode = 200;
let deletedDepartmentId = null;
let accessCodeCreateStatusCode = 200;

function resetMockState(user, report, technicians = []) {
	currentUser = user;
	currentReport = report;
	technicianListCalls = 0;
	lastTechnicianListQuery = null;
	techniciansFixture = technicians;
	rejectPayload = null;
	reassignPayload = null;
	statsStatusCode = 200;
	faultsStatsStatusCode = null;
	servicesStatsStatusCode = null;
	statsPayload = { total: 5, pending: 2, assigned: 1, inProgress: 1, resolved: 1 };
	faultsStatsOverride = null;
	servicesStatsOverride = null;
	lastFaultsStatsQuery = null;
	lastServicesStatsQuery = null;
	departmentsStatusCode = 200;
	myDepartmentsCalls = 0;
	myDepartmentsFixture = null;
	approveStatusCode = 200;
	technicianListStatusCode = 200;
	priorityStatusCode = 200;
	faultsStatsCalls = 0;
	workLogStatusCode = 200;
	workLogCalls = 0;
	lastWorkLogPayload = null;
	listStatusCode = 200;
	lastListQuery = null;
	listResponseOverride = null;
	profileEditStatusCode = 200;
	deletedAccessCodeId = null;
	reportViewStatusCode = 200;
	notificationsListStatusCode = 200;
	notificationMutateStatusCode = 200;
	notificationsFixture = [];
	accessCodeDeleteStatusCode = 200;
	accessCodeStatsCalls = 0;
	departmentFixture = {
		id: 'dept-1',
		name: 'Área Demo',
		isPublic: true,
		enrollmentCode: null,
		requiresApproval: true,
		bannerId: null,
		createdAt: '2026-01-15T10:00:00.000Z',
		head: null,
		_count: { members: 2, reports: 1 },
	};
	departmentEditStatusCode = 200;
	departmentReportsListCalls = 0;
	departmentUsersListCalls = 0;
	managedUserFixture = {
		id: 'user-target',
		name: 'Ana Demo',
		email: 'ana@cucsur.udg.mx',
		role: 'MEMBER',
		isActive: true,
		createdAt: '2026-01-15T10:00:00.000Z',
		department: { id: 'dept-1', name: 'Área Demo' },
		departmentId: 'dept-1',
		specialties: [],
		headedDepartments: [],
	};
	managedUserEditStatusCode = 200;
	exportStatusCode = 200;
	lastExportQuery = null;
	departmentDeleteStatusCode = 200;
	deletedDepartmentId = null;
	accessCodeCreateStatusCode = 200;
}

async function seedRoleCookies(context, user) {
	await context.addCookies([
		{ name: 'authToken', value: 'synthetic-token', url: BASE_URL },
		{ name: 'authUser', value: encodeURIComponent(JSON.stringify(user)), url: BASE_URL },
	]);
}

test.describe.configure({ mode: 'serial' });

test.describe('CUCSUR-UX-022 · Web report detail role/state actions', () => {
	test.beforeAll(async () => {
		mockServer = http.createServer((req, res) => {
			res.setHeader('Access-Control-Allow-Origin', BASE_URL);
			res.setHeader('Access-Control-Allow-Credentials', 'true');
			res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
			res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

			if (req.method === 'OPTIONS') {
				res.writeHead(204);
				res.end();
				return;
			}

			const url = new URL(req.url || '/', `http://127.0.0.1:${MOCK_API_PORT}`);
			const sendJson = (data, status = 200) => {
				res.writeHead(status, { 'Content-Type': 'application/json' });
				res.end(JSON.stringify(data));
			};

			if (req.method === 'POST' && url.pathname === '/api/auth/login') {
				sendJson({
					token: 'synthetic-token',
					user: currentUser,
				});
				return;
			}
			if (url.pathname === '/api/notifications/unread-count') {
				sendJson({
					count: notificationsFixture.filter((n) => !n.read).length,
				});
				return;
			}
			if (
				req.method === 'PATCH' &&
				url.pathname.startsWith('/api/notifications/') &&
				url.pathname.endsWith('/read')
			) {
				if (notificationMutateStatusCode !== 200) {
					sendJson({ message: 'Error al actualizar notificación' }, notificationMutateStatusCode);
					return;
				}
				const notifId = url.pathname.split('/')[3];
				const found = notificationsFixture.find((n) => n.id === notifId);
				if (found) found.read = true;
				sendJson(found || { id: notifId, read: true });
				return;
			}
			if (req.method === 'DELETE' && url.pathname.startsWith('/api/notifications/')) {
				if (notificationMutateStatusCode !== 200) {
					sendJson({ message: 'Error al eliminar notificación' }, notificationMutateStatusCode);
					return;
				}
				const notifId = url.pathname.split('/')[3];
				notificationsFixture = notificationsFixture.filter((n) => n.id !== notifId);
				sendJson({ id: notifId });
				return;
			}
			if (url.pathname === '/api/notifications') {
				if (notificationsListStatusCode !== 200) {
					sendJson({ message: 'Fallo temporal del servidor' }, notificationsListStatusCode);
					return;
				}
				sendJson({
					data: notificationsFixture,
					meta: {
						total: notificationsFixture.length,
						page: 1,
						limit: 10,
						lastPage: 1,
						hasNextPage: false,
						hasPreviousPage: false,
					},
				});
				return;
			}
			if (url.pathname.startsWith('/api/notifications')) {
				sendJson([]);
				return;
			}
			if (url.pathname === '/api/access-codes/stats') {
				accessCodeStatsCalls += 1;
				sendJson({
					total: deletedAccessCodeId ? 0 : 1,
					forDepartmentHeads: deletedAccessCodeId ? 0 : 1,
					forTechnicians: 0,
					expired: 0,
				});
				return;
			}
			if (url.pathname === '/api/access-codes/list') {
				sendJson({
					data: deletedAccessCodeId
						? []
						: [
								{
									id: 'code-1',
									code: 'DEMO-2026',
									role: 'MEMBER',
									maxUses: 5,
									currentUses: 0,
									expiresAt: '2027-01-01T00:00:00.000Z',
									isActive: true,
									departmentId: null,
									department: null,
									createdAt: '2026-12-20T10:00:00.000Z',
								},
							],
					meta: {
						total: deletedAccessCodeId ? 0 : 1,
						page: 1,
						lastPage: 1,
						hasNextPage: false,
						hasPreviousPage: false,
					},
				});
				return;
			}
			if (req.method === 'DELETE' && url.pathname.startsWith('/api/access-codes/delete/')) {
				if (accessCodeDeleteStatusCode >= 400) {
					sendJson(
						{ message: 'No se pudo eliminar la clave en este momento.' },
						accessCodeDeleteStatusCode,
					);
					return;
				}
				deletedAccessCodeId = url.pathname.split('/').pop() || null;
				sendJson({ success: true });
				return;
			}
			if (url.pathname === '/api/departments/dept-1/view') {
				sendJson(departmentFixture);
				return;
			}
			if (url.pathname === '/api/departments/stats') {
				sendJson({ total: deletedDepartmentId ? 0 : 1, public: 1, private: 0, withoutHead: 1 });
				return;
			}
			if (url.pathname === '/api/departments/list') {
				sendJson({
					data: deletedDepartmentId ? [] : [departmentFixture],
					meta: {
						total: deletedDepartmentId ? 0 : 1,
						page: 1,
						lastPage: 1,
						hasNextPage: false,
						hasPreviousPage: false,
					},
				});
				return;
			}
			if (req.method === 'DELETE' && url.pathname.startsWith('/api/departments/delete/')) {
				if (departmentDeleteStatusCode >= 400) {
					sendJson(
						{ message: 'No se puede eliminar un departamento que tiene reportes asociados' },
						departmentDeleteStatusCode,
					);
					return;
				}
				deletedDepartmentId = url.pathname.split('/').pop() || null;
				sendJson({ success: true });
				return;
			}
			if (req.method === 'POST' && url.pathname === '/api/access-codes/create') {
				if (accessCodeCreateStatusCode >= 400) {
					sendJson(
						{ message: '' },
						accessCodeCreateStatusCode,
					);
					return;
				}
				sendJson({ code: 'NEW-2026' }, 201);
				return;
			}
			if (url.pathname === '/api/reports/export') {
				lastExportQuery = url.searchParams.toString();
				if (exportStatusCode >= 400) {
					sendJson(
						{ message: 'La exportación supera el límite de reportes.' },
						exportStatusCode,
					);
					return;
				}
				res.writeHead(200, {
					'Content-Type':
						'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
				});
				res.end(Buffer.from('PK\x03\x04mock-xlsx'));
				return;
			}
			if (req.method === 'PATCH' && url.pathname === '/api/departments/dept-1/edit') {
				let body = '';
				req.on('data', (chunk) => {
					body += chunk;
				});
				req.on('end', () => {
					if (departmentEditStatusCode >= 400) {
						sendJson(
							{ message: 'Error al guardar cambios del área.' },
							departmentEditStatusCode,
						);
						return;
					}
					const patch = body ? JSON.parse(body) : {};
					departmentFixture = { ...departmentFixture, ...patch };
					sendJson({ success: true });
				});
				return;
			}
			if (url.pathname === '/api/users/user-target/view') {
				sendJson(managedUserFixture);
				return;
			}
			if (req.method === 'PATCH' && url.pathname === '/api/users/user-target/edit') {
				let body = '';
				req.on('data', (chunk) => {
					body += chunk;
				});
				req.on('end', () => {
					if (managedUserEditStatusCode >= 400) {
						sendJson(
							{ message: 'Error al guardar cuenta de usuario.' },
							managedUserEditStatusCode,
						);
						return;
					}
					const patch = body ? JSON.parse(body) : {};
					managedUserFixture = { ...managedUserFixture, ...patch };
					sendJson({ success: true });
				});
				return;
			}
			if (url.pathname === '/api/users/list') {
				departmentUsersListCalls += 1;
				sendJson({
					data: [],
					meta: { total: 0, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
				});
				return;
			}
			if (url.pathname === '/api/users/me') {
				sendJson(currentUser);
				return;
			}
			if (req.method === 'PATCH' && url.pathname === '/api/users/me/edit') {
				let body = '';
				req.on('data', (chunk) => {
					body += chunk;
				});
				req.on('end', () => {
					if (profileEditStatusCode >= 400) {
						sendJson(
							{ message: 'No se pudo guardar en este momento.' },
							profileEditStatusCode,
						);
						return;
					}
					const patch = body ? JSON.parse(body) : {};
					currentUser = { ...currentUser, ...patch };
					sendJson(currentUser);
				});
				return;
			}
			if (url.pathname === '/api/departments/my') {
				myDepartmentsCalls += 1;
				if (departmentsStatusCode >= 400) {
					sendJson({ message: 'Departments unavailable' }, departmentsStatusCode);
					return;
				}
				sendJson(myDepartmentsFixture ?? [{ id: 'dept-1', name: 'Área Demo' }]);
				return;
			}
			if (url.pathname === '/api/reports/faults/stats') {
				faultsStatsCalls += 1;
				lastFaultsStatsQuery = url.searchParams.toString();
				const code = faultsStatsStatusCode ?? statsStatusCode;
				if (code >= 400) {
					sendJson({ message: 'Stats unavailable' }, code);
					return;
				}
				sendJson(faultsStatsOverride ?? statsPayload);
				return;
			}
			if (url.pathname === '/api/reports/services/stats') {
				lastServicesStatsQuery = url.searchParams.toString();
				const code = servicesStatsStatusCode ?? statsStatusCode;
				if (code >= 400) {
					sendJson({ message: 'Stats unavailable' }, code);
					return;
				}
				sendJson(servicesStatsOverride ?? statsPayload);
				return;
			}
			if (url.pathname === '/api/reports/list') {
				lastListQuery = url.searchParams.toString();
				if (url.searchParams.get('departmentId') === 'dept-1') {
					departmentReportsListCalls += 1;
				}
				if (listStatusCode >= 400) {
					sendJson({ message: 'List unavailable' }, listStatusCode);
					return;
				}
				if (listResponseOverride) {
					sendJson(listResponseOverride(url.searchParams));
					return;
				}
				sendJson({
					data: [],
					meta: { total: 0, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
				});
				return;
			}
			if (url.pathname === '/api/users/technician/list') {
				technicianListCalls += 1;
				lastTechnicianListQuery = url.searchParams.toString();
				// Mirror API TechnicianFiltersDto (forbidNonWhitelisted: isActive is not accepted)
				if (url.searchParams.has('isActive')) {
					sendJson({ message: ['property isActive should not exist'] }, 400);
					return;
				}
				if (technicianListStatusCode >= 400) {
					sendJson({ message: 'Technicians unavailable' }, technicianListStatusCode);
					return;
				}
				sendJson({
					data: techniciansFixture,
					meta: { total: techniciansFixture.length, page: 1, lastPage: 1 },
				});
				return;
			}
			if (req.method === 'PATCH' && /^\/api\/reports\/[^/]+\/priority$/.test(url.pathname)) {
				if (priorityStatusCode >= 400) {
					sendJson({ message: 'Error al cambiar la prioridad.' }, priorityStatusCode);
					return;
				}
				sendJson({ success: true });
				return;
			}
			if (req.method === 'PATCH' && /^\/api\/reports\/[^/]+\/reopen$/.test(url.pathname)) {
				currentReport = { ...currentReport, status: 'IN_PROGRESS' };
				sendJson({ success: true });
				return;
			}
			if (req.method === 'POST' && /^\/api\/reports\/[^/]+\/logs$/.test(url.pathname)) {
				let body = '';
				req.on('data', (chunk) => {
					body += chunk;
				});
				req.on('end', () => {
					workLogCalls += 1;
					if (workLogStatusCode >= 400) {
						sendJson({ message: 'Error al registrar el trabajo.' }, workLogStatusCode);
						return;
					}
					lastWorkLogPayload = body ? JSON.parse(body) : null;
					sendJson({ success: true }, 201);
				});
				return;
			}
			if (
				req.method === 'PATCH' &&
				url.pathname === `/api/reports/${currentReport.id}/reassign`
			) {
				let body = '';
				req.on('data', (chunk) => {
					body += chunk;
				});
				req.on('end', () => {
					reassignPayload = body ? JSON.parse(body) : null;
					sendJson({ success: true });
				});
				return;
			}
			if (url.pathname === `/api/reports/${currentReport.id}/view`) {
				if (reportViewStatusCode !== 200) {
					sendJson(
						{ message: 'No tiene permisos para ver este reporte.' },
						reportViewStatusCode,
					);
					return;
				}
				sendJson(currentReport);
				return;
			}
			if (req.method === 'GET' && url.pathname.startsWith('/api/upload/evidence/')) {
				const oneByOnePng = Buffer.from(
					'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
					'base64',
				);
				res.statusCode = 200;
				res.setHeader('Content-Type', 'image/png');
				res.setHeader('Cache-Control', 'no-store');
				res.end(oneByOnePng);
				return;
			}
			if (
				req.method === 'PATCH' &&
				url.pathname === `/api/reports/${currentReport.id}/approve`
			) {
				if (approveStatusCode >= 400) {
					sendJson({ message: 'Error al aprobar en servidor.' }, approveStatusCode);
					return;
				}
				currentReport = { ...currentReport, status: 'APPROVED' };
				sendJson({ success: true });
				return;
			}
			if (
				req.method === 'PATCH' &&
				url.pathname === `/api/reports/${currentReport.id}/reject`
			) {
				let body = '';
				req.on('data', (chunk) => {
					body += chunk;
				});
				req.on('end', () => {
					rejectPayload = body ? JSON.parse(body) : null;
					currentReport = { ...currentReport, status: 'REJECTED' };
					sendJson({ success: true });
				});
				return;
			}

			sendJson({ message: `Unhandled mock path: ${url.pathname}` }, 404);
		});

		await new Promise((resolve) => mockServer.listen(MOCK_API_PORT, '127.0.0.1', resolve));
	});

	test.afterAll(async () => {
		if (mockServer) {
			await new Promise((resolve) => mockServer.close(resolve));
		}
	});

	for (const roleCase of [
		{ key: 'member', path: '/member/reports/report-ux-022', user: users.member },
		{ key: 'head', path: '/head/reports/report-ux-022', user: users.head },
		{ key: 'technician', path: '/technician/reports/report-ux-022', user: users.technician },
	]) {
		test(`does not fetch /users/technician/list for ${roleCase.key}`, async ({ browser }) => {
			const report = makeReport();
			resetMockState(roleCase.user, report);

			const context = await browser.newContext();
			const page = await context.newPage();
			await seedRoleCookies(context, roleCase.user);

			await page.goto(roleCase.path);
			await expect(page.getByRole('heading', { name: report.subject })).toBeVisible();
			expect(technicianListCalls).toBe(0);

			await context.close();
		});
	}

	test('hides Head Rechazar on APPROVED fault and keeps it on PENDING_APPROVAL fault', async ({
		browser,
	}) => {
		const approvedFault = makeReport({ type: 'FAULT', status: 'APPROVED' });
		resetMockState(users.head, approvedFault);

		const approvedContext = await browser.newContext();
		const approvedPage = await approvedContext.newPage();
		await seedRoleCookies(approvedContext, users.head);

		await approvedPage.goto(`/head/reports/${approvedFault.id}`);
		await expect(
			approvedPage.getByRole('heading', { name: approvedFault.subject }),
		).toBeVisible();
		await expect(approvedPage.getByRole('button', { name: 'Rechazar' })).toHaveCount(0);
		expect(technicianListCalls).toBe(0);
		await approvedContext.close();

		const pendingFault = makeReport({ type: 'FAULT', status: 'PENDING_APPROVAL' });
		resetMockState(users.head, pendingFault);

		const pendingContext = await browser.newContext();
		const pendingPage = await pendingContext.newPage();
		await seedRoleCookies(pendingContext, users.head);

		await pendingPage.goto(`/head/reports/${pendingFault.id}`);
		await expect(pendingPage.getByRole('button', { name: 'Aprobar' })).toBeVisible();
		await expect(pendingPage.getByRole('button', { name: 'Rechazar' })).toBeVisible();
		expect(technicianListCalls).toBe(0);
		await pendingContext.close();
	});

	test('allows Manager to reject an APPROVED service and fetches technician list', async ({
		browser,
	}) => {
		const service = makeReport({
			type: 'SERVICE_REQUEST',
			category: 'WATER_SERVICE',
			subject: 'Garrafón para oficina administrativa',
			status: 'APPROVED',
		});
		resetMockState(users.manager, service);

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto(`/manager/reports/${service.id}`);
		await expect(page.getByRole('heading', { name: service.subject })).toBeVisible();
		expect(technicianListCalls).toBeGreaterThan(0);

		await page.getByRole('button', { name: 'Rechazar' }).click();
		await page.locator('#commentReject').fill('Solicitud duplicada para esta área.');
		await page.getByRole('button', { name: 'Confirmar' }).click();

		await expect.poll(() => rejectPayload).toEqual({
			comment: 'Solicitud duplicada para esta área.',
		});
		await expect(page.getByRole('button', { name: 'Rechazar' })).toHaveCount(0);

		await context.close();
	});

	test('CUCSUR-UX-023: reassign filters active staff, blocks current assignee, and resets state', async ({
		browser,
	}) => {
		const techCurrent = {
			id: 'tech-current',
			name: 'Ana Técnico',
			email: 'ana@cucsur.udg.mx',
			role: 'TECHNICIAN',
			isActive: true,
			specialties: ['GENERAL'],
		};
		const techNext = {
			id: 'tech-next',
			name: 'Luis Técnico',
			email: 'luis@cucsur.udg.mx',
			role: 'TECHNICIAN',
			isActive: true,
			specialties: ['GENERAL'],
		};
		const techInactive = {
			id: 'tech-inactive',
			name: 'Inactivo Demo',
			email: 'inactivo@cucsur.udg.mx',
			role: 'TECHNICIAN',
			isActive: false,
			specialties: ['GENERAL'],
		};

		const assignedReport = makeReport({
			status: 'ASSIGNED',
			assignedToId: techCurrent.id,
			assignedTo: techCurrent,
		});
		resetMockState(users.manager, assignedReport, [
			techCurrent,
			techNext,
			techInactive,
		]);

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto(`/manager/reports/${assignedReport.id}`);
		await expect(page.getByRole('heading', { name: assignedReport.subject })).toBeVisible();
		expect(lastTechnicianListQuery).not.toContain('isActive');

		await page.getByTitle('Reasignar técnico').click();
		await expect(page.getByRole('heading', { name: 'Reasignar Técnico' })).toBeVisible();

		// Inactive technician is excluded
		await expect(page.getByText('Inactivo Demo')).toHaveCount(0);

		// Current assignee is marked and disabled
		const currentButton = page.getByRole('button', { name: /Ana Técnico/ });
		await expect(currentButton).toBeDisabled();
		await expect(currentButton.getByText('Asignado actual')).toBeVisible();

		// Selecting next technician and entering comment, then closing resets state
		await page.getByRole('button', { name: /Luis Técnico/ }).click();
		await page.locator('#assignComment').fill('Nota temporal');
		await page.getByRole('button', { name: 'Cancelar' }).click();

		await page.getByTitle('Reasignar técnico').click();
		await expect(page.locator('#assignComment')).toHaveValue('');
		await expect(page.getByRole('button', { name: 'Reasignar', exact: true })).toBeDisabled();

		// Reassign to valid active technician
		await page.getByRole('button', { name: /Luis Técnico/ }).click();
		await page.locator('#assignComment').fill('Cambio de turno autorizado.');
		await page.getByRole('button', { name: 'Reasignar', exact: true }).click();

		await expect.poll(() => reassignPayload).toEqual({
			assignedToId: techNext.id,
			comment: 'Cambio de turno autorizado.',
		});

		await context.close();
	});

	test('CUCSUR-UX-024: web home pages show error states instead of 0 KPIs and retry all failed queries', async ({
		browser,
	}) => {
		for (const homeCase of [
			{ role: 'member', path: '/member', user: users.member, failDepartments: false },
			{ role: 'head', path: '/head', user: users.head, failDepartments: true },
			{ role: 'technician', path: '/technician', user: users.technician, failDepartments: false },
		]) {
			resetMockState(homeCase.user, makeReport());
			statsStatusCode = 500;
			listStatusCode = 500;
			if (homeCase.failDepartments) {
				departmentsStatusCode = 500;
			}

			const context = await browser.newContext();
			const page = await context.newPage();
			await seedRoleCookies(context, homeCase.user);

			await page.goto(homeCase.path);
			await expect(
				page.getByText('No se pudieron cargar las estadísticas'),
			).toBeVisible();
			if (homeCase.failDepartments) {
				await expect(
					page.getByText('No se pudieron cargar tus departamentos'),
				).toBeVisible();
			}

			// Recover all endpoints and click retry once
			statsStatusCode = 200;
			listStatusCode = 200;
			departmentsStatusCode = 200;
	myDepartmentsCalls = 0;
	myDepartmentsFixture = null;
	approveStatusCode = 200;
	technicianListStatusCode = 200;
	priorityStatusCode = 200;
	faultsStatsCalls = 0;

			await page.getByRole('button', { name: /Reintentar/i }).first().click();

			await expect(
				page.getByText('No se pudieron cargar las estadísticas'),
			).toHaveCount(0);
			if (homeCase.failDepartments) {
				await expect(
					page.getByText('No se pudieron cargar tus departamentos'),
				).toHaveCount(0);
			}
			await expect(page.getByText('5', { exact: true }).first()).toBeVisible();

			await context.close();
		}
	});

	test('CUCSUR-WEB-025: technician history paginates and excludes non-historical statuses', async ({
		browser,
	}) => {
		resetMockState(users.technician, makeReport());
		listResponseOverride = (params) => {
			const pageNum = Number(params.get('page') || 1);
			return {
				data: [
					makeReport({
						id: `hist-page-${pageNum}`,
						subject: `Trabajo histórico página ${pageNum}`,
						status: 'CLOSED',
					}),
				],
				meta: {
					total: 2,
					page: pageNum,
					lastPage: 2,
					hasNextPage: pageNum < 2,
					hasPreviousPage: pageNum > 1,
				},
			};
		};

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.technician);

		// Non-historical status query param falls back to CLOSED,CANCELLED
		await page.goto('/technician/history?status=IN_PROGRESS');
		await expect(page.getByRole('cell', { name: 'Trabajo histórico página 1' })).toBeVisible();
		expect(decodeURIComponent(lastListQuery || '')).toContain('status=CLOSED,CANCELLED');

		// Estado filter exposes only historical statuses (Cerrado, Cancelado)
		await page.getByRole('button', { name: /Estado/i }).first().click();
		await expect(page.getByText('Cerrado').first()).toBeVisible();
		await expect(page.getByText('Cancelado').first()).toBeVisible();
		await expect(page.getByText('En Progreso')).toHaveCount(0);
		await expect(page.getByText('Pendiente')).toHaveCount(0);
		await page.keyboard.press('Escape');

		// Pagination renders real <Pagination> and loads page 2
		await expect(page.locator('base-pagination')).toHaveCount(0);
		await page.getByRole('button', { name: 'Página 2' }).click();
		await expect(page.getByRole('cell', { name: 'Trabajo histórico página 2' })).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-027: web profile keeps edit mode and input on HTTP 500 and saves on retry', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());
		profileEditStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, currentUser);

		await page.goto('/member/profile');
		await expect(page.getByRole('button', { name: 'Cambiar avatar' })).toBeVisible();
		await page.getByRole('button', { name: 'Editar' }).click();

		const nameInput = page.locator('input[placeholder="Nombre"]');
		await nameInput.fill('Miembro Actualizado');
		await page.getByRole('button', { name: 'Guardar' }).click();

		await expect(page.getByRole('alert')).toContainText('No se pudo guardar en este momento.');
		await expect(nameInput).toHaveValue('Miembro Actualizado');

		// Retry succeeds
		profileEditStatusCode = 200;
		await page.getByRole('button', { name: 'Guardar' }).click();
		await expect(page.getByText('Miembro Actualizado').first()).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-028: member 404 shortcuts resolve validly and offline banner toggles', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		// 404 -> Reportar una falla resolves to /member/reports/new-fault
		await page.goto('/member/nonexistent-route-404');
		await expect(
			page.getByRole('heading', { name: 'Esta página no existe o ya no está disponible.' }),
		).toBeVisible();
		await page.getByRole('link', { name: 'Reportar una falla' }).click();
		await expect(page).toHaveURL(/\/member\/reports\/new-fault$/);
		await expect(
			page.getByRole('heading', { name: 'Esta página no existe o ya no está disponible.' }),
		).toHaveCount(0);

		// 404 -> Solicitar un servicio resolves to /member/reports/new-service
		await page.goto('/member/nonexistent-route-404');
		await expect(
			page.getByRole('heading', { name: 'Esta página no existe o ya no está disponible.' }),
		).toBeVisible();
		await page.getByRole('link', { name: 'Solicitar un servicio' }).click();
		await expect(page).toHaveURL(/\/member\/reports\/new-service$/);
		await expect(
			page.getByRole('heading', { name: 'Esta página no existe o ya no está disponible.' }),
		).toHaveCount(0);

		// Offline indicator appears in the navbar when offline and disappears when online
		await context.setOffline(true);
		await page.evaluate(() => window.dispatchEvent(new Event('offline')));
		const status = page.getByRole('status').filter({ hasText: 'Sin conexión' });
		await expect(status).toContainText('Tus cambios podrían no guardarse.');
		await page.setViewportSize({ width: 320, height: 640 });
		await expect(status).toBeInViewport({ ratio: 1 });

		await context.setOffline(false);
		await page.evaluate(() => window.dispatchEvent(new Event('online')));
		await expect(status).toHaveCount(0);
		const restored = page.getByText('Conexión restablecida');
		await expect(restored).toBeVisible();
		await expect(restored).toBeHidden();

		await context.close();
	});

	test('CUCSUR-UX-028: Toast exposes polite live-region ARIA and dismisses manually', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/access-codes');
		await expect(page.getByText('DEMO-2026').locator('visible=true')).toBeVisible();

		await page.getByTitle('Eliminar clave de acceso').locator('visible=true').click();
		await page.getByTitle('Confirmar eliminación').locator('visible=true').click();

		const toast = page.getByRole('status').filter({ hasText: 'Clave eliminada' });
		await expect(toast).toBeVisible();
		await expect(toast).toHaveAttribute('aria-live', 'polite');
		await expect(toast).toHaveAttribute('aria-atomic', 'true');

		const closeButton = toast.getByRole('button', { name: 'Cerrar notificación' });
		await expect(closeButton).toBeVisible();
		await closeButton.click();

		await expect(toast).toHaveCount(0);
		await expect.poll(() => deletedAccessCodeId).toBe('code-1');

		await context.close();
	});

	test('CUCSUR-API-030: displaced technician sees reassigned 403 recovery with role-safe link', async ({
		browser,
	}) => {
		resetMockState({ ...users.technician }, makeReport());
		reportViewStatusCode = 403;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.technician);

		await page.goto(`/technician/reports/${currentReport.id}`);

		const alert = page.getByRole('alert');
		await expect(alert).toBeVisible();
		await expect(alert).toContainText('Acceso restringido');
		await expect(alert).toContainText(
			'Este reporte fue reasignado o ya no tienes acceso.',
		);
		await expect(page.getByText('¡Chispas!')).toHaveCount(0);

		const backLink = alert.getByRole('link', { name: 'Volver a Tareas' });
		await expect(backLink).toHaveAttribute('href', '/technician');
		await backLink.click();
		await expect(page).toHaveURL(/\/technician$/);

		await context.close();
	});

	test('CUCSUR-WEB-041: web inbox shows ErrorState on HTTP 500, retries, exposes card actions, toasts failures and renders unread badge', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());
		notificationsFixture = [
			{
				id: 'notif-1',
				message: 'Tu reporte fue aprobado.',
				read: false,
				createdAt: '2026-12-25T10:00:00.000Z',
				userId: users.member.id,
				reportId: 'rep-1',
				report: {
					id: 'rep-1',
					type: 'FAULT',
					category: 'PLUMBING',
					subject: 'Fuga en baño',
				},
			},
			{
				id: 'notif-2',
				message: 'Reporte reasignado a otro técnico (#ABC12345).',
				read: false,
				createdAt: '2026-12-25T11:00:00.000Z',
				userId: users.member.id,
				reportId: null,
				report: null,
			},
		];
		notificationsListStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		await page.goto('/member/notifications');

		const alert = page.getByRole('alert');
		await expect(alert).toBeVisible();
		await expect(alert).toContainText('No se pudieron cargar las notificaciones');
		await expect(page.getByText('Todo bajo control.')).toHaveCount(0);

		// Retry recovers cleanly
		notificationsListStatusCode = 200;
		await alert.getByRole('button', { name: 'Reintentar' }).click();

		await expect(page.getByText('Tu reporte fue aprobado.')).toBeVisible();
		await expect(page.getByText('Aviso del sistema')).toBeVisible();
		await expect(page.getByTestId('unread-notifications-badge')).toHaveText('2');

		// Failed mutation shows toast and keeps unread button visible
		notificationMutateStatusCode = 500;
		const firstCard = page.locator('article.notification-item').first();
		await firstCard.getByRole('button', { name: 'Marcar como leída' }).click();
		await expect(
			page.getByRole('status').filter({ hasText: 'No se pudo marcar la notificación como leída.' }),
		).toBeVisible();
		await expect(firstCard.getByRole('button', { name: 'Marcar como leída' })).toBeVisible();

		// Succeeding mutations update UI without right-click
		notificationMutateStatusCode = 200;
		await firstCard.getByRole('button', { name: 'Marcar como leída' }).click();
		await expect(firstCard.getByRole('button', { name: 'Marcar como leída' })).toHaveCount(0);
		await expect(page.getByTestId('unread-notifications-badge')).toHaveText('1');

		const secondCard = page.locator('article.notification-item').nth(1);
		await secondCard.getByRole('button', { name: 'Eliminar notificación' }).click();
		await expect(page.getByText('Reporte reasignado a otro técnico (#ABC12345).')).toHaveCount(0);
		await expect(page.getByTestId('unread-notifications-badge')).toHaveCount(0);

		await context.close();
	});

	test('CUCSUR-WEB-017: manager dashboard combines Todos KPIs, filters by sede and period, ranks top-5 attention list and preserves filters on navigation', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		faultsStatsOverride = {
			total: 12,
			pendingApproval: 5,
			inAttention: 4,
			escalated: 1,
			resolved: 2,
			byStatus: { APPROVED: 3, RESOLVED: 2, ASSIGNED: 2, IN_PROGRESS: 2, PENDING_APPROVAL: 5 },
			byPriority: {},
			bySede: {},
			avgResolutionTime: 3600000, // 1h
		};
		servicesStatsOverride = {
			total: 4,
			pendingApproval: 0,
			inAttention: 2,
			escalated: 0,
			resolved: 1,
			byStatus: { APPROVED: 1, RESOLVED: 1, ASSIGNED: 1, IN_PROGRESS: 1 },
			byPriority: {},
			bySede: {},
			avgResolutionTime: 7200000, // 2h
		};
		listResponseOverride = () => ({
			data: [
				makeReport({
					id: 'att-assigned-skip',
					subject: 'No debe salir porque ya tiene técnico',
					status: 'APPROVED',
					assignedToId: 'tech-1',
				}),
				makeReport({
					id: 'att-normal-1',
					subject: 'Lámpara fundida en aula 2',
					status: 'APPROVED',
					priority: 'LOW',
					createdAt: '2026-12-26T08:00:00.000Z',
				}),
				makeReport({
					id: 'att-overdue-urgent',
					subject: 'Fuga crítica con SLA vencido',
					status: 'APPROVED',
					priority: 'URGENT',
					slaDeadline: '2026-12-01T10:00:00.000Z',
					createdAt: '2026-12-22T08:00:00.000Z',
				}),
				makeReport({
					id: 'att-resolved-1',
					type: 'SERVICE_REQUEST',
					category: 'WATER',
					subject: 'Garrafones entregados por verificar',
					status: 'RESOLVED',
					priority: 'NORMAL',
					createdAt: '2026-12-24T08:00:00.000Z',
				}),
				makeReport({
					id: 'att-high-1',
					subject: 'Aire acondicionado sin enfriar',
					status: 'APPROVED',
					priority: 'HIGH',
					createdAt: '2026-12-23T08:00:00.000Z',
				}),
				makeReport({
					id: 'att-normal-2',
					subject: 'Silla rota en laboratorio',
					status: 'APPROVED',
					priority: 'NORMAL',
					createdAt: '2026-12-25T08:00:00.000Z',
				}),
				makeReport({
					id: 'att-extra-6',
					subject: 'Sexto reporte que debe quedar fuera del top 5',
					status: 'APPROVED',
					priority: 'LOW',
					createdAt: '2026-12-27T08:00:00.000Z',
				}),
			],
			meta: { total: 7, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
		});

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager');

		// Default scope Todos + combined KPIs
		await expect(page.getByRole('button', { name: 'Todos' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
		await expect(page.getByTestId('kpi-por-asignar')).toContainText('4');
		await expect(page.getByTestId('kpi-en-atencion')).toContainText('6');
		await expect(page.getByTestId('kpi-por-verificar')).toContainText('3');
		await expect(page.getByTestId('kpi-pendientes-jefe')).toContainText('5');
		await expect(page.getByTestId('kpi-escalados')).toContainText('1');
		await expect(page.getByTestId('kpi-tiempo-resolucion')).toContainText('1.3h');

		// Attention list: max 5 items, excludes assigned APPROVED, SLA overdue first
		const attentionItems = page.getByTestId('manager-attention-list').locator('li');
		await expect(attentionItems).toHaveCount(5);
		await expect(attentionItems.first()).toContainText('Fuga crítica con SLA vencido');
		await expect(page.getByText('No debe salir porque ya tiene técnico')).toHaveCount(0);
		await expect(
			page.getByText('Sexto reporte que debe quedar fuera del top 5'),
		).toHaveCount(0);

		// Change labeled Sede & Periodo filters inside the floating dock
		const filterDock = page.getByRole('region', { name: 'Filtros del panel' });
		await filterDock.getByLabel('Sede').selectOption('CUCSUR_AUTLAN');
		await filterDock.getByLabel('Periodo').selectOption('7d');
		await expect(filterDock.getByRole('button', { name: 'Limpiar' })).toBeVisible();

		await expect.poll(() => lastFaultsStatsQuery).toContain('sede=CUCSUR_AUTLAN');
		await expect.poll(() => lastFaultsStatsQuery).toContain('period=7d');
		await expect.poll(() => lastServicesStatsQuery).toContain('sede=CUCSUR_AUTLAN');
		await expect.poll(() => lastServicesStatsQuery).toContain('period=7d');
		await expect.poll(() => lastListQuery).toContain('sede=CUCSUR_AUTLAN');
		await expect.poll(() => lastListQuery).toContain('period=7d');

		// Switch scope to Servicios and verify KPI updates and link preserves filters
		await page.getByRole('button', { name: 'Servicios' }).click();
		await expect(page.getByTestId('kpi-por-asignar')).toContainText('1');
		await expect(page.getByTestId('kpi-por-asignar')).toHaveAttribute(
			'href',
			/\/manager\/reports\/services\?.*status=APPROVED.*sede=CUCSUR_AUTLAN.*period=7d/,
		);

		// Navigate via KPI card and verify queue forwards period + sede
		await page.getByTestId('kpi-por-asignar').click();
		await expect(page).toHaveURL(
			/\/manager\/reports\/services\?.*status=APPROVED.*sede=CUCSUR_AUTLAN.*period=7d/,
		);
		await expect.poll(() => lastListQuery).toContain('period=7d');
		await expect.poll(() => lastListQuery).toContain('sede=CUCSUR_AUTLAN');

		await context.close();
	});

	test('CUCSUR-WEB-017: manager dashboard shows ErrorState on HTTP 500 instead of false zero KPIs and recovers on retry', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		statsStatusCode = 500;
		listStatusCode = 500;
		faultsStatsOverride = {
			total: 3,
			pendingApproval: 1,
			inAttention: 1,
			escalated: 0,
			resolved: 1,
			byStatus: { APPROVED: 2, RESOLVED: 1 },
			byPriority: {},
			bySede: {},
			avgResolutionTime: 1800000,
		};
		servicesStatsOverride = {
			total: 1,
			pendingApproval: 0,
			inAttention: 0,
			escalated: 0,
			resolved: 0,
			byStatus: { APPROVED: 1 },
			byPriority: {},
			bySede: {},
			avgResolutionTime: 0,
		};

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager');

		const alerts = page.getByRole('alert');
		await expect(alerts).toHaveCount(2);
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toBeVisible();
		await expect(page.getByText('No se pudo cargar la lista de atención')).toBeVisible();
		await expect(page.getByTestId('manager-primary-kpis')).toHaveCount(0);

		statsStatusCode = 200;
		listStatusCode = 200;
		await alerts.first().getByRole('button', { name: 'Reintentar' }).click();

		await expect(page.getByTestId('kpi-por-asignar')).toContainText('3');
		await expect(page.getByTestId('kpi-por-verificar')).toContainText('1');
		await expect(page.getByRole('alert')).toHaveCount(0);

		await context.close();
	});

	test('CUCSUR-UX-026: Head DepartmentDetail gates manager queries, validates private code, shows fault-only copy, and retains edit state on error', async ({
		browser,
	}) => {
		resetMockState({ ...users.head }, makeReport());
		departmentEditStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.head);

		await page.goto('/head/my-department');
		await expect(page.getByRole('heading', { name: 'Información del Área' })).toBeVisible();

		expect(departmentReportsListCalls).toBe(0);
		expect(departmentUsersListCalls).toBe(0);

		await page.getByRole('button', { name: 'Editar' }).click();

		// Fault-only approval copy and aria-pressed state
		await expect(
			page.getByText(
				'Si está activa, las fallas deberán ser aprobadas por el Jefe del departamento antes de asignarse.',
			),
		).toBeVisible();
		await expect(page.getByRole('button', { name: 'Requerir aprobación' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
		await expect(page.getByRole('button', { name: 'Aprobación directa' })).toHaveAttribute(
			'aria-pressed',
			'false',
		);

		// Private department requires enrollment code
		await page.getByLabel('Visibilidad').selectOption({ label: 'Privado' });
		await page.getByRole('button', { name: 'Guardar' }).click();
		await expect(
			page.getByText('El código de inscripción es requerido para áreas privadas'),
		).toBeVisible();

		// Fill code and hit HTTP 500 -> stays in edit mode with alert
		await page.getByLabel('Código de Inscripción').fill('PRIV-2026');
		await page.getByLabel('Nombre del Área').fill('Área Demo Editada');
		await page.getByRole('button', { name: 'Guardar' }).click();

		await expect(page.getByRole('alert')).toContainText('Error al guardar cambios del área.');
		await expect(page.getByLabel('Nombre del Área')).toHaveValue('Área Demo Editada');
		await expect(page.getByLabel('Código de Inscripción')).toHaveValue('PRIV-2026');

		// Retry succeeds
		departmentEditStatusCode = 200;
		await page.getByRole('button', { name: 'Guardar' }).click();
		await expect(page.getByRole('heading', { name: 'Área Demo Editada' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Editar' })).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-026: UserDetail saveAccount retains edit mode on HTTP 500 and recovers on retry', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		managedUserEditStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/users/user-target');
		await expect(page.getByRole('heading', { name: 'Ana Demo' })).toBeVisible();

		// Edit account section (first Editar button)
		await page.getByRole('button', { name: 'Editar' }).first().click();
		await page.getByLabel('Nombre Completo').fill('Ana Editada');
		await page.getByRole('button', { name: 'Guardar' }).click();

		await expect(page.getByRole('alert')).toContainText('Error al guardar cuenta de usuario.');
		await expect(page.getByLabel('Nombre Completo')).toHaveValue('Ana Editada');

		// Retry succeeds
		managedUserEditStatusCode = 200;
		await page.getByRole('button', { name: 'Guardar' }).click();
		await expect(page.getByRole('heading', { name: 'Ana Editada' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Editar' }).first()).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-026: access codes handle clipboard error, retain code on delete 500, and refresh stats on delete 200', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		accessCodeDeleteStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'clipboard', {
				configurable: true,
				value: {
					writeText: () => Promise.reject(new Error('Clipboard denied')),
				},
			});
		});

		await page.goto('/manager/access-codes');
		const table = page.getByRole('table');
		await expect(table.getByText('DEMO-2026')).toBeVisible();
		const statsCallsBefore = accessCodeStatsCalls;

		// Clipboard error caught and surfaced
		await table.getByRole('button', { name: 'Copiar clave' }).click();
		await expect(page.getByRole('alert')).toContainText(
			'No se pudo copiar la clave al portapapeles',
		);

		// Delete 500 retains code and shows error
		await table.getByRole('button', { name: 'Eliminar clave de acceso' }).click();
		await table.getByRole('button', { name: 'Confirmar eliminación' }).click();
		await page.getByRole('button', { name: 'Cerrar notificación' }).click();

		await expect(page.getByRole('alert')).toContainText(
			'No se pudo eliminar la clave en este momento.',
		);
		await expect(table.getByText('DEMO-2026')).toBeVisible();

		// Delete 200 removes code and refreshes stats
		accessCodeDeleteStatusCode = 200;
		await table.getByRole('button', { name: 'Eliminar clave de acceso' }).click();
		await table.getByRole('button', { name: 'Confirmar eliminación' }).click();
		await page.getByRole('button', { name: 'Cerrar notificación' }).click();

		await expect.poll(() => accessCodeStatsCalls).toBeGreaterThan(statsCallsBefore);
		await expect(table.getByText('No hay claves de registro')).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-032: member empty-state service CTA opens /member/reports/new-service and footer disables placeholder links', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		await page.goto('/member');
		await page.getByRole('button', { name: 'Servicios' }).click();
		await expect(page.getByRole('button', { name: 'Solicitar un servicio' })).toBeVisible();

		// Footer has zero dead "#" links, disabled placeholders with aria-disabled, and working Créditos
		const footer = page.locator('footer');
		await expect(footer.locator('a[href="#"]')).toHaveCount(0);
		await expect(footer.locator('[aria-disabled="true"]')).toHaveCount(6);
		await expect(footer.getByRole('link', { name: 'Créditos' })).toHaveAttribute(
			'href',
			'/credits',
		);

		await page.getByRole('button', { name: 'Solicitar un servicio' }).click();
		await expect(page).toHaveURL(/\/member\/reports\/new-service$/);

		await context.close();
	});

	test('CUCSUR-UX-032: anonymous deep link redirects to login and resumes safe internal route', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();

		await page.goto('/reports/report-ux-022?src=bell');
		await expect(page).toHaveURL(/\/auth\/login\?redirect=/);

		await page.getByPlaceholder('Ingrese su correo electrónico').fill(users.member.email);
		await page.getByPlaceholder('••••••••').fill('password123');
		await page.getByRole('button', { name: '¡ACCEDER!' }).click();

		await expect(page).toHaveURL(/\/member\/reports\/report-ux-022\?src=bell$/);
		await expect(page.getByRole('heading', { name: 'Fuga de agua en pasillo' })).toBeVisible();

		await context.close();

		// External redirect falls back to role home
		const extContext = await browser.newContext();
		const extPage = await extContext.newPage();
		await extPage.goto('/auth/login?redirect=https://evil.example/steal');
		await extPage.getByPlaceholder('Ingrese su correo electrónico').fill(users.member.email);
		await extPage.getByPlaceholder('••••••••').fill('password123');
		await extPage.getByRole('button', { name: '¡ACCEDER!' }).click();
		await expect(extPage).toHaveURL(/\/member$/);
		await extContext.close();
	});

	test('CUCSUR-UX-032: narrow AppNavbar drawer exposes aria-expanded, dismisses on Escape with focus return and closes on route change', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());

		const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		await page.goto('/member');
		const toggle = page.getByRole('button', { name: 'Abrir menú' });
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');

		await toggle.click();
		const closeToggle = page.getByRole('button', { name: 'Cerrar menú' });
		await expect(closeToggle).toHaveAttribute('aria-expanded', 'true');
		await expect(page.getByRole('dialog', { name: 'Menú de navegación' })).toBeVisible();

		// Escape closes and returns focus to the opener button
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog', { name: 'Menú de navegación' })).toHaveCount(0);
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect(toggle).toBeFocused();

		await context.close();
	});

	test('CUCSUR-UX-033: member KPIs switch to /reports/services/stats on Servicios tab with independent error/retry', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());
		faultsStatsOverride = { total: 12, pending: 4, inProgress: 3, resolved: 5 };
		servicesStatsOverride = { total: 7, pending: 2, inProgress: 1, resolved: 4 };

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		await page.goto('/member');
		await expect(page.getByRole('heading', { name: 'Estadísticas de fallas' })).toBeVisible();
		await expect(page.getByText('12', { exact: true }).first()).toBeVisible();

		// Switch to Servicios -> updates KPIs to /reports/services/stats
		await page.getByRole('button', { name: 'Servicios' }).click();
		await expect(page.getByRole('heading', { name: 'Estadísticas de servicios' })).toBeVisible();
		await expect(page.getByText('7', { exact: true }).first()).toBeVisible();

		// Client-side switch to Servicios with independent HTTP 500 (faults stays 200)
		await page.getByRole('button', { name: 'Fallas' }).click();
		await expect(page.getByText('12', { exact: true }).first()).toBeVisible();
		servicesStatsStatusCode = 500;
		await page.getByRole('button', { name: 'Servicios' }).click();
		await expect(page.getByRole('heading', { name: 'Estadísticas de servicios' })).toBeVisible();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toBeVisible();

		// Retry recovers service KPIs
		servicesStatsStatusCode = 200;
		await page.getByRole('button', { name: /Reintentar/i }).first().click();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toHaveCount(0);
		await expect(page.getByText('7', { exact: true }).first()).toBeVisible();

		// SSR direct load on ?type=SERVICE_REQUEST fetches service KPIs immediately
		servicesStatsStatusCode = 500;
		await page.goto('/member?type=SERVICE_REQUEST');
		await expect(page.getByRole('heading', { name: 'Estadísticas de servicios' })).toBeVisible();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-033: technician KPIs switch on Servicios and specialty previews are badged on desktop and mobile', async ({
		browser,
	}) => {
		resetMockState({ ...users.technician }, makeReport());
		faultsStatsOverride = { total: 9, assigned: 3, inProgress: 2, resolved: 4 };
		servicesStatsOverride = { total: 6, assigned: 1, inProgress: 2, resolved: 3 };
		listResponseOverride = (params) => {
			const type = params.get('type') || 'FAULT';
			if (type === 'SERVICE_REQUEST') {
				return {
					data: [
						makeReport({
							id: 'svc-assigned',
							type: 'SERVICE_REQUEST',
							category: 'FURNITURE',
							subject: 'Servicio asignado al técnico',
							status: 'ASSIGNED',
							assignedToId: users.technician.id,
							assignedTo: users.technician,
							impact: undefined,
						}),
						makeReport({
							id: 'svc-self-created',
							type: 'SERVICE_REQUEST',
							category: 'FURNITURE',
							subject: 'Servicio propio sin asignar',
							status: 'APPROVED',
							createdById: users.technician.id,
							createdBy: users.technician,
							assignedToId: null,
							assignedTo: null,
							impact: undefined,
						}),
						makeReport({
							id: 'svc-preview',
							type: 'SERVICE_REQUEST',
							category: 'FURNITURE',
							subject: 'Servicio en vista previa',
							status: 'APPROVED',
							queuePreview: true,
							createdById: null,
							createdBy: null,
							assignedToId: null,
							assignedTo: null,
							impact: undefined,
						}),
					],
					meta: { total: 3, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
				};
			}
			return {
				data: [
					makeReport({
						id: 'flt-assigned',
						type: 'FAULT',
						subject: 'Falla asignada al técnico',
						status: 'ASSIGNED',
						assignedToId: users.technician.id,
						assignedTo: users.technician,
					}),
					makeReport({
						id: 'flt-self-created',
						type: 'FAULT',
						subject: 'Falla propia sin asignar',
						status: 'APPROVED',
						createdById: users.technician.id,
						createdBy: users.technician,
						assignedToId: null,
						assignedTo: null,
					}),
					makeReport({
						id: 'flt-preview',
						type: 'FAULT',
						subject: 'Falla en vista previa',
						status: 'APPROVED',
						queuePreview: true,
						createdById: null,
						createdBy: null,
						assignedToId: null,
						assignedTo: null,
					}),
				],
				meta: { total: 3, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
			};
		};

		// Desktop verification
		const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
		const page = await desktopCtx.newPage();
		await seedRoleCookies(desktopCtx, users.technician);

		await page.goto('/technician');
		await expect(page.getByRole('heading', { name: 'Estadísticas de fallas' })).toBeVisible();
		await expect(page.getByText('9', { exact: true }).first()).toBeVisible();

		const assignedFaultRow = page.locator('tbody tr', { hasText: 'Falla asignada al técnico' });
		const selfFaultRow = page.locator('tbody tr', { hasText: 'Falla propia sin asignar' });
		const previewFaultRow = page.locator('tbody tr', { hasText: 'Falla en vista previa' });
		await expect(assignedFaultRow.getByText('Vista previa · Sin asignar')).toHaveCount(0);
		await expect(selfFaultRow.getByText('Vista previa · Sin asignar')).toHaveCount(0);
		await expect(previewFaultRow.getByText('Vista previa · Sin asignar')).toBeVisible();

		// Switch to Servicios tab -> independent HTTP 500 + Retry recovery
		servicesStatsStatusCode = 500;
		await page.getByRole('button', { name: 'Servicios' }).click();
		await expect(page.getByRole('heading', { name: 'Estadísticas de servicios' })).toBeVisible();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toBeVisible();
		servicesStatsStatusCode = 200;
		await page.getByRole('button', { name: /Reintentar/i }).first().click();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toHaveCount(0);
		await expect(page.getByText('6', { exact: true }).first()).toBeVisible();

		const assignedSvcRow = page.locator('tbody tr', { hasText: 'Servicio asignado al técnico' });
		const selfSvcRow = page.locator('tbody tr', { hasText: 'Servicio propio sin asignar' });
		const previewSvcRow = page.locator('tbody tr', { hasText: 'Servicio en vista previa' });
		await expect(assignedSvcRow.getByText('Vista previa · Sin asignar')).toHaveCount(0);
		await expect(selfSvcRow.getByText('Vista previa · Sin asignar')).toHaveCount(0);
		await expect(previewSvcRow.getByText('Vista previa · Sin asignar')).toBeVisible();
		await desktopCtx.close();

		// Mobile ReportCard verification on both Fallas and Servicios
		const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const mPage = await mobileCtx.newPage();
		await seedRoleCookies(mobileCtx, users.technician);

		await mPage.goto('/technician');
		await expect(
			mPage.locator('article.report-card', { hasText: 'Falla asignada al técnico' }).getByText('Vista previa · Sin asignar'),
		).toHaveCount(0);
		await expect(
			mPage.locator('article.report-card', { hasText: 'Falla propia sin asignar' }).getByText('Vista previa · Sin asignar'),
		).toHaveCount(0);
		await expect(
			mPage.locator('article.report-card', { hasText: 'Falla en vista previa' }).getByText('Vista previa · Sin asignar'),
		).toBeVisible();

		await mPage.getByRole('button', { name: 'Servicios' }).click();
		await expect(
			mPage.locator('article.report-card', { hasText: 'Servicio asignado al técnico' }).getByText('Vista previa · Sin asignar'),
		).toHaveCount(0);
		await expect(
			mPage.locator('article.report-card', { hasText: 'Servicio propio sin asignar' }).getByText('Vista previa · Sin asignar'),
		).toHaveCount(0);
		await expect(
			mPage.locator('article.report-card', { hasText: 'Servicio en vista previa' }).getByText('Vista previa · Sin asignar'),
		).toBeVisible();
		await mobileCtx.close();

		// Member must NOT see Technician preview badge on approved unassigned report cards
		const memberMobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const mmPage = await memberMobileCtx.newPage();
		await seedRoleCookies(memberMobileCtx, users.member);
		await mmPage.goto('/member');
		const memberCard = mmPage.locator('article.report-card', {
			hasText: 'Falla en vista previa',
		});
		await expect(memberCard.getByText('Vista previa · Sin asignar')).toHaveCount(0);
		await memberMobileCtx.close();
	});

	test('CUCSUR-UX-037: head decision modals isolate errors on Escape, validate on blur/submit, refresh headed depts and show toast', async ({
		browser,
	}) => {
		resetMockState(
			{ ...users.head },
			makeReport({
				status: 'PENDING_APPROVAL',
				type: 'FAULT',
			}),
		);
		approveStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.head);

		await page.goto('/head/reports/report-ux-022');
		const deptCallsBefore = myDepartmentsCalls;

		// Open Approve modal -> dialog ARIA, no error on 1st char
		await page.getByRole('button', { name: 'Aprobar' }).click();
		const approveDialog = page.getByRole('dialog', { name: 'Aprobar' });
		await expect(approveDialog).toBeVisible();
		await expect(approveDialog).toHaveAttribute('aria-modal', 'true');

		const approveComment = approveDialog.getByLabel('Comentario (OPCIONAL)');
		await approveComment.fill('o');
		await expect(approveDialog.getByText('El comentario debe tener al menos 5 caracteres.')).toHaveCount(0);

		// Clear and submit -> triggers HTTP 500 error banner
		await approveComment.fill('');
		await approveDialog.getByRole('button', { name: 'Confirmar' }).click();
		await expect(approveDialog.getByRole('alert')).toContainText('Error al aprobar en servidor.');

		// Dismiss via Escape -> open Reject modal -> no leaked Approve error!
		await page.keyboard.press('Escape');
		await expect(approveDialog).toHaveCount(0);

		await page.getByRole('button', { name: 'Rechazar' }).click();
		const rejectDialog = page.getByRole('dialog', { name: 'Rechazar' });
		await expect(rejectDialog).toBeVisible();
		await expect(rejectDialog.getByText('Error al aprobar en servidor.')).toHaveCount(0);
		await expect(rejectDialog.getByText('0/250')).toBeVisible();

		const rejectInput = rejectDialog.getByLabel(/Motivo/);
		await expect(rejectInput).toHaveAttribute('maxlength', '250');
		await rejectInput.fill('Duplicado con reporte anterior.');
		await expect(rejectDialog.getByText('31/250')).toBeVisible();

		await rejectDialog.getByRole('button', { name: 'Confirmar' }).click();
		await expect(
			page.getByRole('status').filter({ hasText: 'Reporte rechazado correctamente.' }),
		).toBeVisible();
		await expect.poll(() => myDepartmentsCalls).toBeGreaterThan(deptCallsBefore);

		await context.close();
	});

	test('CUCSUR-UX-037: rejected report shows top reason callout and DepartmentCard hides manager link for Head', async ({
		browser,
	}) => {
		resetMockState(
			{ ...users.member },
			makeReport({
				status: 'REJECTED',
				type: 'FAULT',
				statusHistory: [
					{
						id: 'hist-rej-1',
						status: 'REJECTED',
						comment: 'La fuga ya fue atendida en mantenimiento previo.',
						createdAt: '2026-12-21T12:00:00.000Z',
						changedBy: { id: users.head.id, name: users.head.name },
					},
				],
			}),
		);

		const memberCtx = await browser.newContext();
		const mPage = await memberCtx.newPage();
		await seedRoleCookies(memberCtx, users.member);
		await mPage.goto('/member/reports/report-ux-022');
		const note = mPage.getByRole('note', { name: 'Motivo del rechazo' });
		await expect(note).toBeVisible();
		await expect(note).toContainText('La fuga ya fue atendida en mantenimiento previo.');
		await expect(note).toContainText(users.head.name);
		await memberCtx.close();

		// Multi-department Head on /head/my-department must NOT get /manager/users/:id link
		resetMockState({ ...users.head }, makeReport());
		myDepartmentsFixture = [
			{
				id: 'dept-1',
				name: 'Área Uno',
				isPublic: true,
				head: { id: users.head.id, name: 'Jefatura Demo', email: 'jefatura@cucsur.udg.mx' },
				_count: { members: 3, reports: 2, pendingReports: 1 },
			},
			{
				id: 'dept-2',
				name: 'Área Dos',
				isPublic: true,
				head: { id: users.head.id, name: 'Jefatura Demo', email: 'jefatura@cucsur.udg.mx' },
				_count: { members: 4, reports: 1, pendingReports: 0 },
			},
		];
		const headCtx = await browser.newContext();
		const hPage = await headCtx.newPage();
		await seedRoleCookies(headCtx, users.head);
		await hPage.goto('/head/my-department');
		await expect(hPage.getByText('Área Uno')).toBeVisible();
		await expect(hPage.locator('a[href*="/manager/users/"]')).toHaveCount(0);
		await headCtx.close();
	});

	test('CUCSUR-UX-038: manager Approve->Reject isolates errors on Escape and validates on blur/submit', async ({
		browser,
	}) => {
		resetMockState(
			{ ...users.manager },
			makeReport({ status: 'PENDING_APPROVAL', type: 'FAULT' }),
		);
		approveStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/reports/report-ux-022');
		await page.getByRole('button', { name: 'Aprobar' }).click();
		const approveDialog = page.getByRole('dialog', { name: 'Aprobar' });
		await approveDialog.getByLabel('Comentario (OPCIONAL)').fill('o');
		await expect(approveDialog.getByText('El comentario debe tener al menos 5 caracteres.')).toHaveCount(0);

		await approveDialog.getByLabel('Comentario (OPCIONAL)').fill('');
		await approveDialog.getByRole('button', { name: 'Confirmar' }).click();
		await expect(approveDialog.getByRole('alert')).toContainText('Error al aprobar en servidor.');

		await page.keyboard.press('Escape');
		await page.getByRole('button', { name: 'Rechazar' }).click();
		const rejectDialog = page.getByRole('dialog', { name: 'Rechazar' });
		await expect(rejectDialog.getByText('Error al aprobar en servidor.')).toHaveCount(0);
		await rejectDialog.getByLabel(/Motivo/).fill('Reporte duplicado.');
		await rejectDialog.getByRole('button', { name: 'Confirmar' }).click();
		await expect(
			page.getByRole('status').filter({ hasText: 'Reporte rechazado correctamente.' }),
		).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-038: manager assign retry/keyboard, reopen empty submit, and closed priority lock', async ({
		browser,
	}) => {
		resetMockState(
			{ ...users.manager },
			makeReport({ status: 'APPROVED', type: 'FAULT', assignedToId: null, assignedTo: null }),
			[{ id: 'tech-a', name: 'Técnico Activo', email: 'ta@cucsur.udg.mx', isActive: true, specialties: ['GENERAL'] }],
		);
		technicianListStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/reports/report-ux-022');
		await page.getByRole('button', { name: 'Asignar Técnico' }).click();
		const assignDialog = page.getByRole('dialog', { name: 'Asignar Técnico' });
		await expect(assignDialog.getByText('No se pudieron cargar los técnicos')).toBeVisible();

		technicianListStatusCode = 200;
		await assignDialog.getByRole('button', { name: /Reintentar/i }).click();
		const techBtn = assignDialog.getByRole('button', { name: /Técnico Activo/i });
		await expect(techBtn).toBeVisible();
		await expect(techBtn).toContainText('ta@cucsur.udg.mx');
		const specialtyTrigger = assignDialog.getByRole('button', {
			name: 'Filtrar por especialidad',
		});
		await expect(specialtyTrigger).toHaveAttribute('aria-expanded', 'false');
		await specialtyTrigger.click();
		await expect(
			assignDialog.getByRole('option', { name: 'Todos (Mostrar todo)' }),
		).toHaveAttribute('aria-selected', 'true');
		await specialtyTrigger.click();
		await expect(techBtn).toHaveAttribute('aria-pressed', 'false');
		await techBtn.click();
		await expect(techBtn).toHaveAttribute('aria-pressed', 'true');

		// 1 char in optional assign comment must NOT show immediate error or disable Asignar
		const assignCommentInput = assignDialog.getByLabel('Nota o Comentario (OPCIONAL)');
		await assignCommentInput.fill('x');
		await expect(assignDialog.getByText('El comentario debe tener entre 5 y 500 caracteres.')).toHaveCount(0);
		await expect(assignDialog.getByRole('button', { name: 'Asignar', exact: true })).toBeEnabled();
		// Blur triggers validation; typing clears it
		await assignCommentInput.blur();
		await expect(assignDialog.getByText('El comentario debe tener entre 5 y 500 caracteres.')).toBeVisible();
		await assignCommentInput.fill('xx');
		await expect(assignDialog.getByText('El comentario debe tener entre 5 y 500 caracteres.')).toHaveCount(0);
		await context.close();

		// Reopen empty validation & terminal priority lock
		resetMockState({ ...users.manager }, makeReport({ status: 'RESOLVED', type: 'FAULT' }));
		const reopenCtx = await browser.newContext();
		const rPage = await reopenCtx.newPage();
		await seedRoleCookies(reopenCtx, users.manager);
		await rPage.goto('/manager/reports/report-ux-022');
		await rPage.getByRole('button', { name: 'Reabrir' }).click();
		const reopenDialog = rPage.getByRole('dialog', { name: 'Reabrir Reporte' });
		await expect(reopenDialog.getByText('0/500')).toBeVisible();
		await reopenDialog.getByRole('button', { name: 'Confirmar' }).click();
		await expect(reopenDialog.getByRole('alert')).toContainText('El motivo de la reapertura es obligatorio.');
		await reopenDialog.getByLabel(/Motivo de la reapertura/).fill('Persiste la fuga');
		await expect(reopenDialog.getByText('16/500')).toBeVisible();
		await reopenDialog.getByRole('button', { name: 'Confirmar' }).click();
		await expect(
			rPage.getByRole('status').filter({ hasText: 'Reporte reabierto correctamente.' }),
		).toBeVisible();
		await reopenCtx.close();

		resetMockState({ ...users.manager }, makeReport({ status: 'CLOSED', type: 'FAULT', priority: 'HIGH' }));
		const closedCtx = await browser.newContext();
		const cPage = await closedCtx.newPage();
		await seedRoleCookies(closedCtx, users.manager);
		await cPage.goto('/manager/reports/report-ux-022');
		await expect(cPage.locator('#priority')).toHaveCount(0);
		await expect(cPage.getByText('Alta', { exact: true })).toBeVisible();
		await closedCtx.close();
	});

	test('CUCSUR-UX-038: inline priority selects on /manager/reports/faults use unique IDs, aria-label, toast instead of alert, and refresh stats', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		faultsStatsOverride = {
			total: 2,
			pendingApproval: 1,
			inAttention: 1,
			escalated: 0,
			resolved: 0,
			byStatus: {},
			byPriority: { LOW: 1, MEDIUM: 1 },
			bySede: {},
			avgResolutionTime: 0,
		};
		listResponseOverride = () => ({
			data: [
				makeReport({ id: 'flt-1', subject: 'Falla Uno', priority: 'LOW', status: 'APPROVED' }),
				makeReport({ id: 'flt-2', subject: 'Falla Dos', priority: 'MEDIUM', status: 'APPROVED' }),
			],
			meta: { total: 2, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
		});

		const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
		const page = await context.newPage();
		let alertFired = false;
		page.on('dialog', async (d) => {
			alertFired = true;
			await d.dismiss();
		});
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/reports/faults');
		await expect(page.locator('#priority-flt-1')).toHaveAttribute('aria-label', 'Prioridad de Falla Uno');
		await expect(page.locator('#priority-flt-2')).toHaveAttribute('aria-label', 'Prioridad de Falla Dos');

		// HTTP 500 shows toast, NOT alert()
		priorityStatusCode = 500;
		await page.locator('#priority-flt-1').selectOption('HIGH');
		await expect(
			page.getByRole('status').filter({ hasText: 'Error al cambiar la prioridad.' }),
		).toBeVisible();
		expect(alertFired).toBe(false);

		// HTTP 200 refreshes faults stats
		priorityStatusCode = 200;
		const statsBefore = faultsStatsCalls;
		await page.locator('#priority-flt-2').selectOption('HIGH');
		await expect.poll(() => faultsStatsCalls).toBeGreaterThan(statsBefore);
		await expect(
			page.getByRole('status').filter({ hasText: 'Prioridad actualizada correctamente.' }),
		).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-039: WorkLogModal exposes label/counter, checkbox focus-within, Escape reset, validation and save toast', async ({
		browser,
	}) => {
		resetMockState(
			{ ...users.technician },
			makeReport({
				status: 'IN_PROGRESS',
				assignedToId: users.technician.id,
				assignedTo: users.technician,
			}),
		);

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.technician);

		await page.goto('/technician/reports/report-ux-022');
		await page.getByRole('button', { name: 'Bitácora' }).click();
		await page.getByRole('button', { name: 'Agregar Registro' }).click();

		const dialog = page.getByRole('dialog', { name: 'Agregar Registro de Trabajo' });
		await expect(dialog).toBeVisible();
		const textarea = dialog.getByLabel(/Descripción/);
		await expect(textarea).toHaveAttribute('id', 'workLogComment');
		await expect(textarea).toHaveAttribute('maxlength', '500');
		await expect(dialog.getByText('0/500')).toBeVisible();

		// Empty and whitespace-only submits show inline validation without sending API requests
		await dialog.getByRole('button', { name: 'Guardar' }).click();
		await expect(dialog.locator('#workLogCommentError')).toContainText(
			'La descripción del trabajo es obligatoria.',
		);
		await textarea.fill('   ');
		await dialog.getByRole('button', { name: 'Guardar' }).click();
		await expect(dialog.locator('#workLogCommentError')).toContainText(
			'La descripción del trabajo es obligatoria.',
		);
		expect(workLogCalls).toBe(0);

		// Typing clears error and updates counter
		await textarea.fill('Se revisó la válvula principal.');
		await expect(dialog.locator('#workLogCommentError')).toHaveCount(0);
		await expect(dialog.getByText('31/500')).toBeVisible();

		// Checkbox supports keyboard focus with visible focus-visible outline
		const checkbox = dialog.getByLabel(/atención prioritaria/i);
		await expect(checkbox).toHaveAttribute('id', 'workLogRequiresAttention');
		await page.keyboard.press('Tab');
		await expect(checkbox).toBeFocused();
		const checkboxBox = checkbox.locator('..');
		await expect(checkboxBox).toHaveCSS('outline-style', 'solid');
		await expect(checkboxBox).toHaveCSS('outline-width', '2px');
		await page.keyboard.press('Space');
		await expect(checkbox).toBeChecked();

		// Server HTTP 500 displays role="alert" banner; typing clears stale banner; Escape resets state on reopen
		workLogStatusCode = 500;
		await dialog.getByRole('button', { name: 'Guardar' }).click();
		await expect(dialog.getByRole('alert')).toContainText('Error al registrar el trabajo.');
		await textarea.fill('Se revisó la válvula nuevamente.');
		await expect(dialog.getByRole('alert')).toHaveCount(0);

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);

		await page.getByRole('button', { name: 'Agregar Registro' }).click();
		await expect(dialog.getByLabel(/Descripción/)).toHaveValue('');
		await expect(dialog.getByLabel(/atención prioritaria/i)).not.toBeChecked();
		await expect(dialog.getByRole('alert')).toHaveCount(0);
		await expect(dialog.getByText('0/500')).toBeVisible();

		// Save short 1-4 char work log (matches CreateWorkLogDto 1-500) -> standard confirmation toast
		workLogStatusCode = 200;
		await dialog.getByLabel(/Descripción/).fill('Ok.');
		await dialog.getByRole('button', { name: 'Guardar' }).click();
		await expect(
			page.getByRole('status').filter({ hasText: 'Registro de trabajo guardado correctamente.' }),
		).toBeVisible();
		expect(lastWorkLogPayload).toEqual({
			comment: 'Ok.',
			requiresManagerAttention: false,
		});

		// Save flagged work log -> toast highlights Servicios Generales notification
		await page.getByRole('button', { name: 'Agregar Registro' }).click();
		await expect(dialog).toBeVisible();
		await dialog.getByLabel(/Descripción/).fill('Falta refacción especial.');
		await dialog.getByText(/atención prioritaria/i).click();
		await expect(dialog.getByLabel(/atención prioritaria/i)).toBeChecked();
		await dialog.getByRole('button', { name: 'Guardar' }).click();
		await expect(
			page
				.getByRole('status')
				.filter({ hasText: 'Registro guardado. Se notificó a Servicios Generales.' }),
		).toBeVisible();
		expect(lastWorkLogPayload).toEqual({
			comment: 'Falta refacción especial.',
			requiresManagerAttention: true,
		});

		await context.close();
	});

	test('CUCSUR-UX-039: reopened IN_PROGRESS report shows top reopen callout on detail and Reabierto badge in lists', async ({
		browser,
	}) => {
		// Negative case: normal ASSIGNED -> IN_PROGRESS must NOT show reopen callout
		resetMockState(
			{ ...users.technician },
			makeReport({
				status: 'IN_PROGRESS',
				assignedToId: users.technician.id,
				assignedTo: users.technician,
				statusHistory: [
					{
						id: 'h-1',
						status: 'ASSIGNED',
						comment: 'Asignado al técnico.',
						createdAt: '2026-12-20T10:00:00.000Z',
						changedBy: { id: users.manager.id, name: users.manager.name },
					},
					{
						id: 'h-2',
						status: 'IN_PROGRESS',
						comment: 'Iniciando inspección.',
						createdAt: '2026-12-20T11:00:00.000Z',
						changedBy: { id: users.technician.id, name: users.technician.name },
					},
				],
			}),
		);

		const normalCtx = await browser.newContext();
		const nPage = await normalCtx.newPage();
		await seedRoleCookies(normalCtx, users.technician);
		await nPage.goto('/technician/reports/report-ux-022');
		await expect(nPage.getByRole('note', { name: 'Motivo de la reapertura' })).toHaveCount(0);
		await normalCtx.close();

		// Positive case: RESOLVED -> IN_PROGRESS shows top reopen callout
		resetMockState(
			{ ...users.technician },
			makeReport({
				status: 'IN_PROGRESS',
				assignedToId: users.technician.id,
				assignedTo: users.technician,
				statusHistory: [
					{
						id: 'h-1',
						status: 'RESOLVED',
						comment: 'Se ajustó la llave.',
						createdAt: '2026-12-20T12:00:00.000Z',
						changedBy: { id: users.technician.id, name: users.technician.name },
					},
					{
						id: 'h-2',
						status: 'IN_PROGRESS',
						comment: 'La fuga volvió a aparecer tras probar la presión.',
						createdAt: '2026-12-21T09:00:00.000Z',
						changedBy: { id: users.manager.id, name: users.manager.name },
					},
				],
			}),
		);

		const reopenCtx = await browser.newContext();
		const rPage = await reopenCtx.newPage();
		await seedRoleCookies(reopenCtx, users.technician);
		await rPage.goto('/technician/reports/report-ux-022');
		const note = rPage.getByRole('note', { name: 'Motivo de la reapertura' });
		await expect(note).toBeVisible();
		await expect(note).toContainText('La fuga volvió a aparecer tras probar la presión.');
		await expect(note).toContainText(`Reabierto por ${users.manager.name}`);
		await reopenCtx.close();

		// Negative case: previously reopened report now RESOLVED hides reopen callout
		resetMockState(
			{ ...users.technician },
			makeReport({
				status: 'RESOLVED',
				assignedToId: users.technician.id,
				assignedTo: users.technician,
				statusHistory: [
					{
						id: 'h-1',
						status: 'RESOLVED',
						comment: 'Primer cierre.',
						createdAt: '2026-12-20T12:00:00.000Z',
						changedBy: { id: users.technician.id, name: users.technician.name },
					},
					{
						id: 'h-2',
						status: 'IN_PROGRESS',
						comment: 'Persiste la fuga.',
						createdAt: '2026-12-21T09:00:00.000Z',
						changedBy: { id: users.manager.id, name: users.manager.name },
					},
					{
						id: 'h-3',
						status: 'RESOLVED',
						comment: 'Reemplazada la pieza.',
						createdAt: '2026-12-21T15:00:00.000Z',
						changedBy: { id: users.technician.id, name: users.technician.name },
					},
				],
			}),
		);
		const resolvedCtx = await browser.newContext();
		const resPage = await resolvedCtx.newPage();
		await seedRoleCookies(resolvedCtx, users.technician);
		await resPage.goto('/technician/reports/report-ux-022');
		await expect(resPage.getByRole('note', { name: 'Motivo de la reapertura' })).toHaveCount(0);
		await resolvedCtx.close();

		// List badge on desktop (Fallas + Servicios) and mobile ReportCard (flag + statusHistory)
		resetMockState({ ...users.technician }, makeReport());
		listResponseOverride = (params) => {
			const type = params.get('type') || 'FAULT';
			if (type === 'SERVICE_REQUEST') {
				return {
					data: [
						makeReport({
							id: 'svc-reopened-hist',
							type: 'SERVICE_REQUEST',
							category: 'FURNITURE',
							subject: 'Servicio reabierto por historial',
							status: 'IN_PROGRESS',
							assignedToId: users.technician.id,
							assignedTo: users.technician,
							impact: undefined,
							statusHistory: [
								{
									id: 'sh-1',
									status: 'RESOLVED',
									comment: 'Listo.',
									createdAt: '2026-12-20T10:00:00.000Z',
									changedBy: { id: users.technician.id, name: users.technician.name },
								},
								{
									id: 'sh-2',
									status: 'IN_PROGRESS',
									comment: 'Falta ajuste.',
									createdAt: '2026-12-20T12:00:00.000Z',
									changedBy: { id: users.manager.id, name: users.manager.name },
								},
							],
						}),
					],
					meta: { total: 1, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
				};
			}
			return {
				data: [
					makeReport({
						id: 'flt-normal',
						subject: 'Falla en curso normal',
						status: 'IN_PROGRESS',
						assignedToId: users.technician.id,
						assignedTo: users.technician,
					}),
					makeReport({
						id: 'flt-reopened',
						subject: 'Falla reabierta',
						status: 'IN_PROGRESS',
						assignedToId: users.technician.id,
						assignedTo: users.technician,
						isReopened: true,
					}),
					makeReport({
						id: 'flt-resolved',
						subject: 'Falla resuelta tras reapertura',
						status: 'RESOLVED',
						assignedToId: users.technician.id,
						assignedTo: users.technician,
						isReopened: true,
					}),
				],
				meta: { total: 3, page: 1, lastPage: 1, hasNextPage: false, hasPreviousPage: false },
			};
		};

		const listCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
		const lPage = await listCtx.newPage();
		await seedRoleCookies(listCtx, users.technician);
		await lPage.goto('/technician');
		await expect(
			lPage.locator('tbody tr', { hasText: 'Falla en curso normal' }).getByText('Reabierto', { exact: true }),
		).toHaveCount(0);
		await expect(
			lPage.locator('tbody tr', { hasText: 'Falla resuelta tras reapertura' }).getByText('Reabierto', { exact: true }),
		).toHaveCount(0);
		await expect(
			lPage.locator('tbody tr', { hasText: 'Falla reabierta' }).getByText('Reabierto', { exact: true }),
		).toBeVisible();
		await lPage.getByRole('button', { name: 'Servicios' }).click();
		await expect(
			lPage.locator('tbody tr', { hasText: 'Servicio reabierto por historial' }).getByText('Reabierto', { exact: true }),
		).toBeVisible();
		await listCtx.close();

		const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const mPage = await mobileCtx.newPage();
		await seedRoleCookies(mobileCtx, users.technician);
		await mPage.goto('/technician');
		await expect(
			mPage.locator('article.report-card', { hasText: 'Falla en curso normal' }).getByText('Reabierto', { exact: true }),
		).toHaveCount(0);
		await expect(
			mPage.locator('article.report-card', { hasText: 'Falla resuelta tras reapertura' }).getByText('Reabierto', { exact: true }),
		).toHaveCount(0);
		await expect(
			mPage.locator('article.report-card', { hasText: 'Falla reabierta' }).getByText('Reabierto', { exact: true }),
		).toBeVisible();
		await mobileCtx.close();

		// Non-technician ReportCard does NOT show technician-only Reabierto badge (desktop/mobile parity)
		const memberMobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const mmPage = await memberMobileCtx.newPage();
		await seedRoleCookies(memberMobileCtx, users.member);
		await mmPage.goto('/member');
		await expect(
			mmPage.locator('article.report-card', { hasText: 'Falla reabierta' }).getByText('Reabierto', { exact: true }),
		).toHaveCount(0);
		await memberMobileCtx.close();
	});

	test('CUCSUR-UX-035: Pagination exposes ARIA labels and aria-current, and ReportCard avoids nested interactive controls', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());
		listResponseOverride = (params) => {
			const pageNum = Number(params.get('page') || '1');
			return {
				data: [
					makeReport({
						id: `rep-p${pageNum}`,
						subject: `Reporte página ${pageNum}`,
						status: 'PENDING_APPROVAL',
					}),
				],
				meta: {
					total: 2,
					page: pageNum,
					lastPage: 2,
					hasNextPage: pageNum < 2,
					hasPreviousPage: pageNum > 1,
				},
			};
		};

		const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		await page.goto('/member');
		const card = page.locator('article.report-card', { hasText: 'Reporte página 1' });
		await expect(card).toBeVisible();
		await expect(card).not.toHaveAttribute('role', 'button');
		await expect(card.locator('button')).toHaveCount(0);
		await expect(card.getByRole('link', { name: 'Ver reporte: Reporte página 1' })).toHaveAttribute(
			'href',
			'/member/reports/rep-p1',
		);

		const nav = page.getByRole('navigation', { name: 'Paginación' });
		await expect(nav.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
		await expect(nav.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
		await expect(nav.getByRole('button', { name: 'Página 2' })).not.toHaveAttribute('aria-current', 'page');

		await nav.getByRole('button', { name: 'Página siguiente' }).click();
		await expect(page).toHaveURL(/page=2/);
		await expect(nav.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page');

		// Narrow viewport filter modal
		await page.getByRole('button', { name: /Filtros/ }).click();
		const filterDialog = page.getByRole('dialog', { name: 'Filtrar reportes' });
		await expect(filterDialog).toBeVisible();
		await filterDialog.getByLabel('Sede').selectOption('CUCSUR_AUTLAN');
		await filterDialog.getByRole('button', { name: 'Listo' }).click();
		await expect(filterDialog).toHaveCount(0);
		await expect(page).toHaveURL(/sede=CUCSUR_AUTLAN/);
		await expect(page.getByRole('button', { name: 'Filtros (1 activos)' })).toBeVisible();

		await page.getByRole('button', { name: 'Filtros (1 activos)' }).click();
		await filterDialog.getByRole('button', { name: 'Limpiar' }).click();
		await filterDialog.getByRole('button', { name: 'Listo' }).click();
		await expect(page.getByRole('button', { name: 'Filtros' })).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-035: WEB-015/WEB-017 show ErrorState on stats HTTP 500 and WEB-016/WEB-018 use accurate archive copy', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		faultsStatsStatusCode = 500;
		servicesStatsStatusCode = 500;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/reports/faults');
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toBeVisible();
		faultsStatsStatusCode = 200;
		await page.getByRole('button', { name: /Reintentar/i }).first().click();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toHaveCount(0);

		await page.goto('/manager/reports/services');
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toBeVisible();
		servicesStatsStatusCode = 200;
		await page.getByRole('button', { name: /Reintentar/i }).first().click();
		await expect(page.getByText('No se pudieron cargar las estadísticas')).toHaveCount(0);

		await page.goto('/manager/reports/services/history');
		await expect(
			page.getByText('Historial completo de solicitudes de servicio cerradas, rechazadas o canceladas.'),
		).toBeVisible();
		await expect(
			page.locator('table').getByText('Las solicitudes cerradas, canceladas o rechazadas aparecerán en esta sección.'),
		).toBeVisible();

		await page.goto('/manager/reports/faults/history');
		await expect(
			page.locator('table').getByText('Las fallas cerradas, canceladas o rechazadas aparecerán en esta sección.'),
		).toBeVisible();

		await context.close();
	});

	test('CUCSUR-UX-036: owner/next-action banner, REJECTED recovery CTA, work-log attention badge, and service empty-evidence hiding', async ({
		browser,
	}) => {
		// 1. Member views REJECTED fault -> final notice + "Reportar nueva falla" CTA
		resetMockState(
			{ ...users.member },
			makeReport({
				type: 'FAULT',
				status: 'REJECTED',
				createdById: users.member.id,
				createdBy: users.member,
				statusHistory: [
					{
						id: 'h-rej-1',
						status: 'REJECTED',
						comment: 'Falta evidencia del daño.',
						createdAt: '2026-12-21T10:00:00.000Z',
						changedBy: users.head,
					},
				],
			}),
		);

		const memberCtx = await browser.newContext();
		const mPage = await memberCtx.newPage();
		await seedRoleCookies(memberCtx, users.member);
		await mPage.goto('/member/reports/report-ux-022');

		const memberGuidance = mPage.getByRole('region', {
			name: 'Propietario y siguiente acción',
		});
		await expect(memberGuidance).toBeVisible();
		await expect(memberGuidance).toContainText('estado definitivo');
		await expect(memberGuidance).toContainText('El rechazo es definitivo');
		await expect(memberGuidance.getByRole('link', { name: 'Reportar nueva falla' })).toHaveAttribute(
			'href',
			'/member/reports/new-fault',
		);

		// 2. Member views REJECTED SERVICE_REQUEST -> hides empty evidence placeholder & shows service recovery CTA
		currentReport = makeReport({
			type: 'SERVICE_REQUEST',
			category: 'WATER',
			status: 'REJECTED',
			evidenceUrls: [],
			createdById: users.member.id,
			createdBy: users.member,
		});
		await mPage.goto('/member/reports/report-ux-022');
		await expect(mPage.getByText('No se adjuntaron imágenes.')).toHaveCount(0);
		await expect(mPage.getByText('Impacto considerado')).toHaveCount(0);
		await expect(
			mPage.getByRole('link', { name: 'Solicitar nuevo servicio' }),
		).toHaveAttribute('href', '/member/reports/new-service');
		await memberCtx.close();

		// 3. Manager views APPROVED fault with workLogs -> guidance banner + requiresManagerAttention badge
		resetMockState(
			{ ...users.manager },
			makeReport({
				type: 'FAULT',
				status: 'IN_PROGRESS',
				assignedToId: users.technician.id,
				assignedTo: users.technician,
				workLogs: [
					{
						id: 'wl-urgent',
						comment: 'Se requiere compra de refacción.',
						requiresManagerAttention: true,
						createdAt: '2026-12-22T12:00:00.000Z',
						technician: users.technician,
					},
					{
						id: 'wl-normal',
						comment: 'Inspección inicial realizada.',
						requiresManagerAttention: false,
						createdAt: '2026-12-22T10:00:00.000Z',
						technician: users.technician,
					},
				],
			}),
		);

		const mgrCtx = await browser.newContext();
		const mgrPage = await mgrCtx.newPage();
		await seedRoleCookies(mgrCtx, users.manager);
		await mgrPage.goto('/manager/reports/report-ux-022');

		const mgrGuidance = mgrPage.getByRole('region', {
			name: 'Propietario y siguiente acción',
		});
		await expect(mgrGuidance).toContainText(users.technician.name);
		await expect(mgrGuidance).toContainText('Revisa la bitácora');

		await mgrPage.getByRole('button', { name: /Bitácora/i }).click();
		await expect(mgrPage.getByText('Se requiere compra de refacción.')).toBeVisible();
		await expect(mgrPage.getByText('Atención prioritaria')).toHaveCount(1);

		await mgrCtx.close();
	});

	test('CUCSUR-UX-036: transient HTTP 500 offers Reintentar and evidence lightbox supports keyboard dialog & focus return', async ({
		browser,
	}) => {
		const evidencePath = '/upload/evidence/report-ux-022/11111111-1111-4111-8111-111111111111';
		resetMockState(
			{ ...users.member },
			makeReport({
				type: 'FAULT',
				status: 'PENDING_APPROVAL',
				evidenceUrls: [evidencePath],
			}),
		);

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.member);

		// HTTP 500 shows transient error with explicit Reintentar (distinct from 403/404)
		reportViewStatusCode = 500;
		await page.goto('/member/reports/report-ux-022');
		const errAlert = page.getByRole('alert');
		await expect(errAlert).toContainText('¡Chispas!');
		await expect(errAlert.getByRole('button', { name: 'Reintentar' })).toBeVisible();

		// Recover from HTTP 500 via Reintentar
		reportViewStatusCode = 200;
		await errAlert.getByRole('button', { name: 'Reintentar' }).click();
		const guidance = page.getByRole('region', { name: 'Propietario y siguiente acción' });
		await expect(guidance).toContainText('Jefe de Departamento');

		// HTTP 404 renders distinct not-found message
		reportViewStatusCode = 404;
		await page.goto('/member/reports/report-ux-022');
		await expect(page.getByRole('alert')).toContainText('Reporte no encontrado.');

		// Back to 200 and verify keyboard evidence thumbnail + dialog lightbox + Escape + focus return
		reportViewStatusCode = 200;
		await page.goto('/member/reports/report-ux-022');
		const thumbBtn = page.getByRole('button', { name: 'Ver evidencia en tamaño completo' });
		await expect(thumbBtn).toBeEnabled();
		await thumbBtn.focus();
		await page.keyboard.press('Enter');

		const dialog = page.getByRole('dialog', { name: 'Vista previa de evidencia' });
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveAttribute('aria-modal', 'true');
		await expect(dialog.getByRole('button', { name: 'Cerrar vista previa' })).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(thumbBtn).toBeFocused();

		await context.close();
	});

	test('CUCSUR-WEB-040: ReportExportModal preserves startDate/endDate, warns on preset override, and parses Blob JSON errors', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto(
			'/manager/reports/faults?startDate=2026-12-01&endDate=2026-12-15',
		);
		await page.getByRole('button', { name: /Exportar/i }).click();

		const dialog = page.getByRole('dialog', { name: 'Exportar Fallas a Excel' });
		await expect(dialog).toBeVisible();
		await expect(dialog).toContainText('01/12/2026');
		await expect(dialog).toContainText('15/12/2026');

		const exportBtn = dialog.getByRole('button', { name: 'Exportar' });
		await expect(exportBtn).toBeEnabled();

		// 1. Export without picking a preset Periodo -> preserves startDate/endDate
		await exportBtn.click();
		await expect.poll(() => lastExportQuery).toContain('startDate=2026-12-01');
		expect(lastExportQuery).toContain('endDate=2026-12-15');
		expect(lastExportQuery).not.toContain('period=');

		// 2. Reopen modal, pick preset Periodo -> shows override notice and sends period only
		await page.getByRole('button', { name: /Exportar/i }).click();
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Últimos 7 días' }).click();
		await expect(dialog).toContainText('reemplazará el rango de fechas activo');
		await expect(
			dialog.getByRole('button', { name: 'Últimos 7 días' }),
		).toHaveAttribute('aria-pressed', 'true');

		exportStatusCode = 500;
		await dialog.getByRole('button', { name: 'Exportar' }).click();
		await expect.poll(() => lastExportQuery).toContain('period=7d');
		expect(lastExportQuery).not.toContain('startDate=');
		expect(lastExportQuery).not.toContain('endDate=');

		// 3. HTTP 500 JSON under responseType: 'blob' is parsed and announced
		await expect(dialog.getByRole('alert')).toContainText(
			'La exportación supera el límite de reportes.',
		);

		await context.close();
	});

	test('CUCSUR-WEB-040: DepartmentImportModal file input is keyboard focusable (sr-only)', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/departments/new');
		await page.getByRole('button', { name: /Quiero usar la plantilla de Excel/i }).click();

		const dialog = page.getByRole('dialog', { name: 'Importar Áreas' });
		await expect(dialog).toBeVisible();

		const fileInput = dialog.locator('input[type="file"]');
		await expect(fileInput).toHaveClass(/sr-only/);
		await expect(fileInput).not.toHaveCSS('display', 'none');
		await fileInput.focus();
		await expect(fileInput).toBeFocused();

		await context.close();
	});

	test('CUCSUR-WEB-040: DepartmentDetail disables delete with reports, shows inline errors, and deletes empty department', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		departmentFixture._count.reports = 2;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		// 1. With associated reports -> button disabled + explanatory copy
		await page.goto('/manager/departments/dept-1');
		const deleteSectionBtn = page.getByRole('button', { name: 'Eliminar área' });
		await expect(deleteSectionBtn).toBeDisabled();
		await expect(page.getByText(/2 reportes asociados/)).toBeVisible();

		// 2. Without associated reports -> opens confirmation modal, surfaces API error, then deletes & redirects
		departmentFixture._count.reports = 0;
		await page.goto('/manager/departments/dept-1');
		await expect(deleteSectionBtn).toBeEnabled();
		await deleteSectionBtn.click();

		const dialog = page.getByRole('dialog', { name: 'Eliminar área' });
		await expect(dialog).toBeVisible();

		departmentDeleteStatusCode = 400;
		await dialog.getByRole('button', { name: 'Eliminar' }).click();
		await expect(dialog.getByRole('alert')).toContainText(
			'No se puede eliminar un departamento que tiene reportes asociados',
		);

		departmentDeleteStatusCode = 200;
		await dialog.getByRole('button', { name: 'Eliminar' }).click();
		await expect.poll(() => deletedDepartmentId).toBe('dept-1');
		await expect(page).toHaveURL(/\/manager\/departments$/);

		await context.close();
	});

	test('CUCSUR-WEB-040: access-codes/new sets min date, rejects past dates, fixes Spanish copy, and hides technical fallbacks', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/access-codes/new');

		// Header typo fixed (no "..")
		await expect(page.locator('main header')).not.toContainText('..');

		const now = new Date();
		const expectedMin = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
		const dateInput = page.locator('#expiresAt');
		await expect(dateInput).toHaveAttribute('min', expectedMin);

		// Empty role validation copy
		await page.getByRole('button', { name: 'Generar' }).click();
		await expect(page.getByRole('alert')).toContainText(
			'Selecciona un rol para la clave de registro.',
		);

		// Past date rejected
		await page.locator('#role').selectOption('TECHNICIAN');
		await page.locator('#maxUses').fill('3');
		await dateInput.fill('2020-01-01');
		await page.getByRole('button', { name: 'Generar' }).click();
		await expect(page.getByRole('alert')).toContainText(
			'La fecha de expiración no puede ser anterior a hoy.',
		);

		// API fallback error hides "backend" / "endpoint"
		accessCodeCreateStatusCode = 500;
		await dateInput.fill(expectedMin);
		await page.getByRole('button', { name: 'Generar' }).click();
		const errAlert = page.getByRole('alert');
		await expect(errAlert).toContainText(
			'No se pudo generar la clave de registro. Inténtalo de nuevo.',
		);
		await expect(errAlert).not.toContainText(/backend|endpoint/i);

		await context.close();
	});

	test('CUCSUR-DS-042: web exposes lang=es, single main landmark, header, skip link, labeled credits headers, and decorative 404 art', async ({
		browser,
	}) => {
		resetMockState({ ...users.member }, makeReport());

		const context = await browser.newContext();
		const page = await context.newPage();

		// 1. /auth/login (auth layout)
		await page.goto('/auth/login');
		await expect(page.locator('html')).toHaveAttribute('lang', 'es');
		await expect(page.locator('main#main-content')).toHaveCount(1);
		await expect(page.getByRole('banner')).toHaveCount(1);

		// 2. /member (member layout + skip link + keyboard focus ring)
		await seedRoleCookies(context, users.member);
		await page.goto('/member');
		await expect(page.locator('html')).toHaveAttribute('lang', 'es');
		await expect(page.locator('main#main-content')).toHaveCount(1);
		await expect(page.getByRole('banner')).toHaveCount(1);
		await expect(page.locator('nav[aria-label="Navegación principal"]')).toHaveCount(1);

		// Press Tab to focus skip link and activate it
		await page.keyboard.press('Tab');
		const skipLink = page.getByRole('link', { name: 'Saltar al contenido principal' });
		await expect(skipLink).toBeFocused();
		const skipOutlineStyle = await skipLink.evaluate(
			(el) => getComputedStyle(el).outlineStyle,
		);
		expect(skipOutlineStyle).not.toBe('none');
		await page.keyboard.press('Enter');
		await expect(page.locator('main#main-content')).toBeFocused();

		// 3. /credits (default layout + non-empty <th> headers)
		await page.goto('/credits');
		await expect(page.locator('main#main-content')).toHaveCount(1);
		await expect(page.getByRole('banner')).toHaveCount(1);
		const thTexts = await page.locator('table th').allTextContents();
		expect(thTexts.length).toBeGreaterThan(0);
		for (const txt of thTexts) {
			expect(txt.trim().length).toBeGreaterThan(0);
		}

		// 4. 404 error.vue (single main + decorative alien img alt="")
		await page.goto('/member/nonexistent-route-404');
		await expect(page.locator('main#main-content')).toHaveCount(1);
		const decorativeImg = page.locator('.error-overview img');
		await expect(decorativeImg).toHaveAttribute('alt', '');
		await expect(decorativeImg).toHaveAttribute('aria-hidden', 'true');

		await context.close();
	});

	test('CUCSUR-DS-042: Modal.vue traps Tab focus inside the dialog and restores focus to trigger on Escape', async ({
		browser,
	}) => {
		resetMockState({ ...users.manager }, makeReport());
		departmentFixture._count.reports = 0;

		const context = await browser.newContext();
		const page = await context.newPage();
		await seedRoleCookies(context, users.manager);

		await page.goto('/manager/departments/dept-1');
		const trigger = page.getByRole('button', { name: 'Eliminar área' });
		await trigger.focus();
		await trigger.click();

		const dialog = page.getByRole('dialog', { name: 'Eliminar área' });
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveAttribute('aria-modal', 'true');

		// Tab repeatedly inside dialog and ensure active element stays inside modal overlay
		for (let i = 0; i < 6; i++) {
			await page.keyboard.press('Tab');
			const insideModal = await page.evaluate(() => {
				const dialogEl = document.querySelector('[role="dialog"]');
				const overlay = dialogEl?.parentElement;
				return Boolean(overlay && overlay.contains(document.activeElement));
			});
			expect(insideModal).toBe(true);
		}

		// Shift+Tab also stays trapped inside modal overlay
		for (let i = 0; i < 4; i++) {
			await page.keyboard.press('Shift+Tab');
			const insideModal = await page.evaluate(() => {
				const dialogEl = document.querySelector('[role="dialog"]');
				const overlay = dialogEl?.parentElement;
				return Boolean(overlay && overlay.contains(document.activeElement));
			});
			expect(insideModal).toBe(true);
		}

		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await context.close();
	});
});
