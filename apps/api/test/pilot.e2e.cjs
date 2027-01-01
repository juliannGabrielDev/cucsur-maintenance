const { test } = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const request = require('supertest');

function startLocalSmtpSink() {
	const messages = [];
	const server = net.createServer((socket) => {
		let inData = false;
		let current = { to: '', data: '' };
		let buffer = '';
		socket.write('220 localhost ESMTP ready\r\n');
		socket.on('data', (chunk) => {
			buffer += chunk.toString('utf8');
			while (true) {
				const idx = buffer.indexOf('\r\n');
				if (idx === -1) break;
				const line = buffer.slice(0, idx);
				buffer = buffer.slice(idx + 2);
				if (inData) {
					if (line === '.') {
						inData = false;
						messages.push({ ...current });
						current = { to: '', data: '' };
						socket.write('250 OK\r\n');
					} else {
						current.data += line + '\n';
					}
					continue;
				}
				const upper = line.toUpperCase();
				if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
					socket.write('250 localhost\r\n');
				} else if (upper.startsWith('MAIL FROM:')) {
					socket.write('250 OK\r\n');
				} else if (upper.startsWith('RCPT TO:')) {
					const m = line.match(/<([^>]+)>/);
					current.to = m ? m[1] : line.slice(8).trim();
					socket.write('250 OK\r\n');
				} else if (upper === 'DATA') {
					inData = true;
					socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
				} else if (upper === 'QUIT') {
					socket.write('221 Bye\r\n');
					socket.end();
				} else {
					socket.write('250 OK\r\n');
				}
			}
		});
	});
	return new Promise((resolve, reject) => {
		server.on('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const addr = server.address();
			resolve({
				host: '127.0.0.1',
				port: addr.port,
				messages,
				latestTokenFor(email) {
					const normalized = email.toLowerCase();
					const msg = [...messages]
						.reverse()
						.find((m) => m.to.toLowerCase() === normalized);
					assert.ok(msg, `Expected verification email for ${email}`);
					const match = msg.data.match(/token=([A-Za-z0-9_%-]+)/);
					assert.ok(match, `Expected token link in email for ${email}`);
					return decodeURIComponent(match[1]);
				},
				async waitForMessage(predicate, timeoutMs = 2000) {
					const deadline = Date.now() + timeoutMs;
					while (Date.now() < deadline) {
						const found = [...messages].reverse().find(predicate);
						if (found) return found;
						await new Promise((r) => setTimeout(r, 20));
					}
					return undefined;
				},
				async waitForTokenFor(email, afterIndex = 0, timeoutMs = 2000) {
					const normalized = email.toLowerCase();
					const deadline = Date.now() + timeoutMs;
					while (Date.now() < deadline) {
						const slice = messages.slice(afterIndex);
						const msg = [...slice]
							.reverse()
							.find((m) => m.to.toLowerCase() === normalized);
						if (msg) {
							const match = msg.data.match(/token=([A-Za-z0-9_%-]+)/);
							if (match) return decodeURIComponent(match[1]);
						}
						await new Promise((r) => setTimeout(r, 20));
					}
					assert.fail(`Timed out waiting for token email to ${email}`);
				},
				close: () => new Promise((r) => server.close(r)),
			});
		});
	});
}

test('campus pilot', async (t) => {
	const url = new URL(process.env.DATABASE_URL);
	assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname));
	assert.equal(url.pathname, '/cucsur_test');
	assert.equal(url.search, '');
	const smtp = await startLocalSmtpSink();
	t.after(() => smtp.close());
	process.env.SMTP_HOST = smtp.host;
	process.env.SMTP_PORT = String(smtp.port);
	process.env.MAIL_FROM = 'no-reply@cucsur.udg.mx';
	process.env.APP_WEB_URL = 'http://localhost:3000';
	process.env.AUTH_RATE_LIMIT_MAX =
		process.env.AUTH_RATE_LIMIT_MAX || '1000';
	process.env.PASSWORD_RESET_COOLDOWN_SECONDS =
		process.env.PASSWORD_RESET_COOLDOWN_SECONDS ?? '0';
	const { AppModule } = require('../dist/src/app.module');
	const { PrismaService } = require('../dist/src/prisma/prisma.service');
	const app = await NestFactory.create(AppModule, {
		logger: false,
		abortOnError: false,
	});
	t.after(() => app.close());
	app.setGlobalPrefix('api');
	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		}),
	);
	await app.init();
	const api = request(app.getHttpServer());
	const db = app.get(PrismaService);
	const key = randomUUID();
	const pub = await db.department.create({ data: { name: 'Public ' + key } });
	const priv = await db.department.create({
		data: { name: 'Private ' + key, isPublic: false, enrollmentCode: key },
	});
	const member = {
		name: 'Test Member',
		password: randomUUID(),
		email: key + '@alumnos.udg.mx',
	};
	const register = (data) =>
		api.post('/api/auth/register').send({ ...member, ...data });

	await t.test('lists public departments only', async () => {
		const { body } = await api
			.get('/api/departments/public/list')
			.expect(200);
		assert.ok(body.some((d) => d.id === pub.id));
		assert.ok(!body.some((d) => d.id === priv.id));
	});
	await t.test(
		'rejects external email and private selection without a code',
		async () => {
			await register({ email: 'user@alumnos.udg.mx.example.org' }).expect(
				400,
			);
			await register({ departmentId: priv.id }).expect(400);
			assert.equal(
				await db.user.count({ where: { email: member.email } }),
				0,
			);
		},
	);
	await t.test('enrollment code grants membership only', async () => {
		const email = key + '@academicos.udg.mx';
		await register({ email, enrollmentCode: key }).expect(201);
		const user = await db.user.findUniqueOrThrow({ where: { email } });
		assert.equal(user.departmentId, priv.id);
		assert.equal(user.role, 'MEMBER');
	});
	await register({ departmentId: pub.id }).expect(201);
	await api
		.post('/api/auth/login')
		.send({ email: member.email, password: member.password })
		.expect(401);
	const memberToken = smtp.latestTokenFor(member.email);
	await api
		.post('/api/auth/verify-email')
		.send({ token: memberToken })
		.expect(201);
	await api
		.post('/api/auth/verify-email')
		.send({ token: memberToken })
		.expect(400);
	const login = await api
		.post('/api/auth/login')
		.send({ email: member.email, password: member.password })
		.expect(201);
	const password = (
		await db.user.findUniqueOrThrow({ where: { email: member.email } })
	).password;
	async function actor(role) {
		const email = randomUUID() + '@cucsur.udg.mx';
		const user = await db.user.create({
			data: {
				name: role,
				email,
				password,
				role,
				emailVerifiedAt: new Date(),
			},
		});
		const response = await api
			.post('/api/auth/login')
			.send({ email, password: member.password })
			.expect(201);
		return { id: user.id, token: response.body.token };
	}
	const manager = await actor('MANAGER');
	const technician = await actor('TECHNICIAN');
	const outsider = await actor('MEMBER');
	let headEmail = randomUUID() + '@cucsur.udg.mx';
	const competingHeadEmail = randomUUID() + '@cucsur.udg.mx';
	await t.test(
		'one-use invitation assigns a head only to its bound department atomically on verification',
		async () => {
			const invitation = await db.accessCode.create({
				data: {
					role: 'DEPARTMENT_HEAD',
					departmentId: pub.id,
					expiresAt: new Date(Date.now() + 60000),
				},
			});
			await register({
				email: headEmail,
				accessCode: invitation.code,
			}).expect(201);
			await register({
				email: competingHeadEmail,
				accessCode: invitation.code,
			}).expect(201);

			// Unverified registrations must not consume the code or reassign leadership
			const beforeVerify = await db.accessCode.findUniqueOrThrow({
				where: { id: invitation.id },
			});
			assert.equal(beforeVerify.currentUses, 0);
			const deptBefore = await db.department.findUniqueOrThrow({
				where: { id: pub.id },
			});
			assert.equal(deptBefore.headUserId, null);

			const tokenA = smtp.latestTokenFor(headEmail);
			const tokenB = smtp.latestTokenFor(competingHeadEmail);
			const [resA, resB] = await Promise.all([
				api.post('/api/auth/verify-email').send({ token: tokenA }),
				api.post('/api/auth/verify-email').send({ token: tokenB }),
			]);
			const statuses = [resA.status, resB.status].sort((a, b) => a - b);
			assert.deepEqual(statuses, [201, 400]);

			const afterVerify = await db.accessCode.findUniqueOrThrow({
				where: { id: invitation.id },
			});
			assert.equal(afterVerify.currentUses, 1);

			const winnerEmail =
				resA.status === 201 ? headEmail : competingHeadEmail;
			const loserEmail =
				resA.status === 201 ? competingHeadEmail : headEmail;
			const winner = await db.user.findUniqueOrThrow({
				where: { email: winnerEmail },
			});
			const loser = await db.user.findUniqueOrThrow({
				where: { email: loserEmail },
			});
			const department = await db.department.findUniqueOrThrow({
				where: { id: pub.id },
			});
			assert.ok(winner.emailVerifiedAt);
			assert.equal(loser.emailVerifiedAt, null);
			assert.equal(winner.role, 'DEPARTMENT_HEAD');
			assert.equal(department.headUserId, winner.id);

			headEmail = winnerEmail;
		},
	);
	const head = (
		await api
			.post('/api/auth/login')
			.send({ email: headEmail, password: member.password })
			.expect(201)
	).body;

	const invitationAdmin = '/api/access-codes';
	const invitationData = {
		role: 'DEPARTMENT_HEAD',
		departmentId: pub.id,
		expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
		maxUses: 3,
	};

	await t.test(
		'active manager administers invitations and applicants can validate a code',
		async () => {
			const { body: invitation } = await api
				.post(invitationAdmin + '/create')
				.auth(manager.token, { type: 'bearer' })
				.send(invitationData)
				.expect(201);
			assert.equal(invitation.departmentId, pub.id);
			assert.equal(invitation.maxUses, 1);

			const { body: stats } = await api
				.get(invitationAdmin + '/stats')
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			assert.ok(stats.forDepartmentHeads > 0);
			const { body: list } = await api
				.get(invitationAdmin + '/list')
				.query({ search: invitation.code })
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			assert.ok(list.data.some(({ id }) => id === invitation.id));
			await api
				.get(invitationAdmin + '/view/' + invitation.id)
				.auth(manager.token, { type: 'bearer' })
				.expect(200, invitation);

			const { body: validation } = await api
				.post('/api/auth/validate-code')
				.send({ code: invitation.code })
				.expect(201);
			assert.equal(validation.role, 'DEPARTMENT_HEAD');
			assert.equal(validation.departmentName, pub.name);

			const { body: updated } = await api
				.patch(invitationAdmin + '/update/' + invitation.id)
				.auth(manager.token, { type: 'bearer' })
				.send({ maxUses: 5 })
				.expect(200);
			assert.equal(updated.maxUses, 1);
			assert.equal(updated.departmentId, pub.id);

			const { body: technicianCode } = await api
				.patch(invitationAdmin + '/update/' + invitation.id)
				.auth(manager.token, { type: 'bearer' })
				.send({ role: 'TECHNICIAN', maxUses: 5 })
				.expect(200);
			assert.equal(technicianCode.maxUses, 5);
			assert.equal(technicianCode.departmentId, null);
			await api
				.patch(invitationAdmin + '/update/' + invitation.id)
				.auth(manager.token, { type: 'bearer' })
				.send({ role: 'DEPARTMENT_HEAD' })
				.expect(400);

			await api
				.delete(invitationAdmin + '/delete/' + invitation.id)
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			assert.equal(
				await db.accessCode.count({ where: { id: invitation.id } }),
				0,
			);
		},
	);

	await t.test(
		'invitation administration denies anonymous and ineligible sessions without changing invitations',
		async () => {
			const revokedManager = await actor('MANAGER');
			const { id } = await db.accessCode.findFirstOrThrow({
				where: { departmentId: pub.id },
				select: { id: true },
			});
			const readInvitations = () =>
				db.accessCode.findMany({ orderBy: { id: 'asc' } });
			const before = await readInvitations();

			async function expectDenied(token, status) {
				for (const [method, route, body] of [
					['get', '/stats'],
					['get', '/list'],
					['get', '/view/' + id],
					['post', '/create', invitationData],
					['patch', '/update/' + id, { departmentId: priv.id }],
					['delete', '/delete/' + id],
				]) {
					const call = api[method](invitationAdmin + route);
					if (token) call.auth(token, { type: 'bearer' });
					if (body) call.send(body);
					const response = await call.expect(status);
					assert.equal(response.body.code, undefined);
					assert.equal(response.body.data, undefined);
				}
			}

			await expectDenied(undefined, 401);
			for (const { token } of [outsider, technician, head]) {
				await expectDenied(token, 403);
			}
			await db.user.update({
				where: { id: revokedManager.id },
				data: { isActive: false },
			});
			await expectDenied(revokedManager.token, 403);
			await db.user.update({
				where: { id: revokedManager.id },
				data: { isActive: true, role: 'MEMBER' },
			});
			await expectDenied(revokedManager.token, 403);
			assert.deepEqual(await readInvitations(), before);
		},
	);

	await t.test(
		'report evidence stays private through assignment, reassignment and retention',
		async () => {
			const png = await require('sharp')({
				create: {
					width: 4,
					height: 4,
					channels: 3,
					background: '#327abc',
				},
			})
				.png()
				.toBuffer();
			const memberToken = login.body.token;
			const stage = (bytes = png) =>
				api
					.post('/api/upload')
					.auth(memberToken, { type: 'bearer' })
					.attach('files', bytes, {
						filename: 'fixture.png',
						contentType: 'image/png',
					});
			const submit = (token, evidenceIds) =>
				api
					.post('/api/reports/create')
					.auth(token, { type: 'bearer' })
					.send({
						type: 'FAULT',
						category: 'PLUMBING',
						subject: 'Evidence retention',
						location: 'Lab',
						sede: 'CUCSUR_AUTLAN',
						description: 'Synthetic evidence fixture',
						evidenceIds,
					});
			const view = (reportId) =>
				api
					.get('/api/reports/' + reportId + '/view')
					.auth(memberToken, { type: 'bearer' });
			const download = (path, token) => {
				const call = api.get('/api' + path);
				return token ? call.auth(token, { type: 'bearer' }) : call;
			};
			const transition = (reportId, action, token, body = {}) =>
				api
					.patch('/api/reports/' + reportId + '/' + action)
					.auth(token, { type: 'bearer' })
					.send(body)
					.expect(200);

			await api
				.post('/api/upload')
				.attach('files', png, 'fixture.png')
				.expect(401);
			await stage(Buffer.from('This fixture is not an image.')).expect(
				400,
			);
			const { body: staged } = await stage().expect(201);
			const [attachment] = staged.ids;
			await submit(outsider.token, staged.ids).expect(400);
			await submit(memberToken, [attachment, randomUUID()]).expect(400);
			assert.equal(
				(
					await db.reportEvidence.findUniqueOrThrow({
						where: { id: attachment },
					})
				).reportId,
				null,
			);

			const outcomes = await Promise.all([
				submit(memberToken, staged.ids),
				submit(memberToken, staged.ids),
			]);
			assert.deepEqual(
				outcomes.map(({ status }) => status).sort(),
				[201, 400],
			);
			const { id: reportId } = outcomes.find(
				({ status }) => status === 201,
			).body;
			const { body } = await view(reportId).expect(200);
			assert.equal(body.evidenceUrls.length, 1);
			const [path] = body.evidenceUrls;
			await download(path).expect(401);
			await download(path, outsider.token).expect(404);
			await download(path, head.token).expect(200);
			const media = await download(path, memberToken)
				.expect('Content-Type', 'image/webp')
				.expect('Cache-Control', 'private, no-store')
				.expect('X-Content-Type-Options', 'nosniff')
				.expect(200);
			assert.equal(
				(await require('sharp')(media.body).metadata()).format,
				'webp',
			);

			const replacement = await actor('TECHNICIAN');
			await db.user.update({
				where: { id: technician.id },
				data: { specialties: ['PLUMBING'] },
			});
			await transition(reportId, 'approve', head.token);
			await download(path, technician.token).expect(404);
			await transition(reportId, 'assign', manager.token, {
				assignedToId: technician.id,
			});
			await download(path, technician.token).expect(200);
			await transition(reportId, 'reassign', manager.token, {
				assignedToId: replacement.id,
			});
			await download(path, technician.token).expect(404);
			await download(path, replacement.token).expect(200);
			await transition(reportId, 'start', replacement.token);
			await transition(reportId, 'resolve', replacement.token);
			await transition(reportId, 'close', manager.token);
			await download(path, memberToken).expect(200);

			const { body: secondStage } = await stage().expect(201);
			const { body: cancelled } = await submit(
				memberToken,
				secondStage.ids,
			).expect(201);
			await transition(cancelled.id, 'cancel', memberToken);
			const cancelledDetail = await view(cancelled.id).expect(200);
			await download(
				cancelledDetail.body.evidenceUrls[0],
				memberToken,
			).expect(200);

			const { body: expiredStage } = await stage().expect(201);
			const expiredAt = new Date(Date.now() - 25 * 60 * 60 * 1000);
			await db.reportEvidence.updateMany({
				where: {
					id: { in: [...expiredStage.ids, ...secondStage.ids] },
				},
				data: { createdAt: expiredAt },
			});
			await submit(memberToken, expiredStage.ids).expect(400);
			const {
				UploadService,
			} = require('../dist/src/modules/upload/upload.service');
			await app.get(UploadService).removeExpiredUploads();
			assert.equal(
				await db.reportEvidence.count({
					where: { id: expiredStage.ids[0] },
				}),
				0,
			);
			await download(
				cancelledDetail.body.evidenceUrls[0],
				memberToken,
			).expect(200);
			await download(path, manager.token).expect(200);
		},
	);

	await t.test(
		'report list, stats and detail follow ownership, department and specialty scope',
		async () => {
			const reporter = await actor('MEMBER');
			const privateName = 'Author ' + randomUUID();
			await db.user.update({
				where: { id: reporter.id },
				data: { name: privateName },
			});
			const plumber = await actor('TECHNICIAN');
			const electrician = await actor('TECHNICIAN');
			await db.user.update({
				where: { id: plumber.id },
				data: { specialties: ['PLUMBING'] },
			});
			await db.user.update({
				where: { id: electrician.id },
				data: { specialties: ['ELECTRICAL'] },
			});
			const department = (headed) =>
				db.department.create({
					data: {
						name: 'Scope ' + randomUUID(),
						headUserId: headed ? head.user.id : null,
					},
				});
			const first = await department(true);
			const second = await department(true);
			const outside = await department(false);
			const fixture = (data = {}) =>
				db.report.create({
					data: {
						type: 'FAULT',
						category: 'PLUMBING',
						status: 'APPROVED',
						subject: 'Scope fixture',
						location: 'Synthetic location',
						sede: 'CUCSUR_AUTLAN',
						description: 'Restricted description',
						departmentId: second.id,
						createdById: reporter.id,
						...data,
					},
				});
			const pending = await fixture({
				departmentId: first.id,
				status: 'PENDING_APPROVAL',
			});
			const available = await fixture();
			const differentSpecialty = await fixture({
				category: 'ELECTRICAL',
			});
			const ownedByPlumber = await fixture({
				createdById: plumber.id,
				category: 'ELECTRICAL',
			});
			const assignedElsewhere = await fixture({
				status: 'ASSIGNED',
				assignedToId: electrician.id,
			});
			const service = await fixture({
				type: 'SERVICE_REQUEST',
				category: 'WATER',
			});
			const outsideReport = await fixture({
				departmentId: outside.id,
				status: 'CLOSED',
			});
			const list = (token, departmentId, filters = {}) =>
				api
					.get('/api/reports/list')
					.auth(token, { type: 'bearer' })
					.query({ departmentId, ...filters });
			const stats = (token, departmentId, path = 'faults') =>
				api
					.get('/api/reports/' + path + '/stats')
					.auth(token, { type: 'bearer' })
					.query({ departmentId });
			const detail = (token, report) =>
				api
					.get('/api/reports/' + report.id + '/view')
					.auth(token, { type: 'bearer' });
			const assertList = async (token, dept, expected) => {
				const { body } = await list(token, dept.id, {
					type: 'FAULT',
				}).expect(200);
				assert.equal(body.meta.total, expected.length);
				assert.deepEqual(
					body.data.map(({ id }) => id).sort(),
					expected.map(({ id }) => id).sort(),
				);
				return body.data;
			};

			const queue = await assertList(plumber.token, second, [
				available,
				ownedByPlumber,
			]);
			const preview = queue.find(({ id }) => id === available.id);
			assert.equal(preview.queuePreview, true);
			assert.equal(preview.createdBy, null);
			assert.equal(preview.createdById, null);
			assert.equal(preview.description, '');
			const { body: queueDetail } = await detail(
				plumber.token,
				available,
			).expect(200);
			assert.deepEqual(queueDetail, preview);
			assert.deepEqual(queueDetail.statusHistory, []);
			assert.deepEqual(queueDetail.workLogs, []);
			assert.deepEqual(queueDetail.evidenceUrls, []);
			const own = await detail(plumber.token, ownedByPlumber).expect(200);
			assert.equal(own.body.createdBy.id, plumber.id);
			assert.equal(own.body.description, 'Restricted description');
			for (const hidden of [
				pending,
				differentSpecialty,
				assignedElsewhere,
				service,
				outsideReport,
			]) {
				await detail(plumber.token, hidden).expect(403);
			}
			for (const filters of [
				{ search: privateName },
				{ createdById: reporter.id },
			]) {
				const { body } = await list(
					plumber.token,
					second.id,
					filters,
				).expect(200);
				assert.equal(body.meta.total, 0);
			}
			const count = await stats(plumber.token, second.id).expect(200);
			assert.equal(count.body.total, 2);
			assert.equal(count.body.assigned, 1);
			assert.equal(
				(await stats(plumber.token, second.id, 'services').expect(200))
					.body.total,
				0,
			);

			await assertList(reporter.token, second, [
				available,
				differentSpecialty,
				assignedElsewhere,
			]);
			await detail(reporter.token, available).expect(200);
			await detail(reporter.token, ownedByPlumber).expect(403);
			await assertList(outsider.token, second, []);
			await detail(outsider.token, available).expect(403);
			await assertList(head.token, first, [pending]);
			await assertList(head.token, second, [
				available,
				differentSpecialty,
				ownedByPlumber,
				assignedElsewhere,
			]);
			await detail(head.token, pending).expect(200);
			await detail(head.token, available).expect(200);
			await list(head.token, outside.id).expect(403);
			await stats(head.token, outside.id).expect(403);
			await detail(head.token, outsideReport).expect(403);
			assert.equal(
				(await stats(head.token, second.id).expect(200)).body.total,
				4,
			);
			await assertList(manager.token, outside, [outsideReport]);
			await detail(manager.token, outsideReport).expect(200);
			const managerOutsideStats = await stats(
				manager.token,
				outside.id,
			).expect(200);
			assert.equal(managerOutsideStats.body.total, 1);
			assert.equal(managerOutsideStats.body.pendingApproval, 0);
			const managerFirstStats = await stats(
				manager.token,
				first.id,
			).expect(200);
			assert.equal(managerFirstStats.body.pendingApproval, 1);

			const route = '/api/reports/' + available.id;
			await api
				.patch(route + '/assign')
				.auth(manager.token, { type: 'bearer' })
				.send({ assignedToId: plumber.id })
				.expect(200);
			const assigned = await detail(plumber.token, available).expect(200);
			assert.equal(assigned.body.createdBy.id, reporter.id);
			assert.ok(assigned.body.statusHistory.length > 0);
			await api
				.patch(route + '/reassign')
				.auth(manager.token, { type: 'bearer' })
				.send({ assignedToId: electrician.id })
				.expect(200);
			await assertList(plumber.token, second, [ownedByPlumber]);
			assert.equal(
				(await stats(plumber.token, second.id).expect(200)).body.total,
				1,
			);
			await detail(plumber.token, available).expect(403);
			await detail(electrician.token, available).expect(200);
		},
	);

	for (const [type, category, status] of [
		['FAULT', 'PLUMBING', 'PENDING_APPROVAL'],
		['SERVICE_REQUEST', 'WATER', 'APPROVED'],
	]) {
		await t.test(
			type + ' through manager closure and retention',
			async () => {
				const { body } = await api
					.post('/api/reports/create')
					.auth(login.body.token, { type: 'bearer' })
					.send({
						type,
						category,
						subject: 'QA',
						location: 'Lab',
						sede: 'CUCSUR_AUTLAN',
						description: 'Synthetic pilot test',
					})
					.expect(201);
				const report = await db.report.findUniqueOrThrow({
					where: { id: body.id },
				});
				assert.equal(report.status, status);
				assert.equal(report.departmentId, pub.id);
				assert.equal(Boolean(report.slaDeadline), type === 'FAULT');
				const route = '/api/reports/' + report.id + '/';
				await api
					.get(route + 'view')
					.auth(outsider.token, { type: 'bearer' })
					.expect(403);
				const act = (user, action, data = {}) =>
					api
						.patch(route + action)
						.auth(user.token, { type: 'bearer' })
						.send(data);
				if (type === 'FAULT') await act(head, 'approve').expect(200);
				await act(manager, 'assign', {
					assignedToId: technician.id,
				}).expect(200);
				await act(technician, 'start').expect(200);
				await act(technician, 'resolve').expect(200);
				await act(technician, 'close').expect(403);
				await act(manager, 'close').expect(200);
				await api
					.delete(route + 'remove')
					.auth(manager.token, { type: 'bearer' })
					.expect(404);
				assert.equal(
					(
						await db.report.findUniqueOrThrow({
							where: { id: report.id },
						})
					).status,
					'CLOSED',
				);
				const history = await db.reportStatusHistory.findMany({
					where: { reportId: report.id },
					orderBy: { createdAt: 'asc' },
				});
				assert.deepEqual(
					history.map((h) => h.status),
					[
						status,
						...(type === 'FAULT' ? ['APPROVED'] : []),
						'ASSIGNED',
						'IN_PROGRESS',
						'RESOLVED',
						'CLOSED',
					],
				);
			},
		);
	}

	await t.test(
		'existing HTTP sessions enforce current account status, role and department',
		async () => {
			const deptA = await db.department.create({
				data: { name: 'A05 Dept A ' + randomUUID() },
			});
			const deptB = await db.department.create({
				data: { name: 'A05 Dept B ' + randomUUID() },
			});
			const makeActor = async (role, extra = {}) => {
				const email = randomUUID() + '@cucsur.udg.mx';
				const user = await db.user.create({
					data: { name: 'A05 ' + role, email, password, role, emailVerifiedAt: new Date(), ...extra },
				});
				const response = await api
					.post('/api/auth/login')
					.send({ email, password: member.password })
					.expect(201);
				return { id: user.id, token: response.body.token };
			};
			const activeControl = await makeActor('MANAGER');
			const subjectManager = await makeActor('MANAGER');
			const subjectTech = await makeActor('TECHNICIAN', {
				specialties: ['PLUMBING'],
			});
			const subjectMember = await makeActor('MEMBER', {
				departmentId: deptA.id,
			});
			const subjectHead = await makeActor('DEPARTMENT_HEAD', {
				departmentId: deptA.id,
			});
			await db.department.update({
				where: { id: deptA.id },
				data: { headUserId: subjectHead.id },
			});
			const ephemeral = await makeActor('MEMBER', {
				departmentId: deptA.id,
			});
			const deptAReport = await db.report.create({
				data: {
					type: 'FAULT',
					category: 'PLUMBING',
					subject: 'A05 Valve',
					sede: 'CUCSUR_AUTLAN',
					location: 'Lab A05',
					description: 'Restricted A05 description',
					status: 'APPROVED',
					createdById: subjectMember.id,
					departmentId: deptA.id,
				},
			});

			// Allowed controls before mutation
			await api
				.get('/api/departments/list')
				.auth(activeControl.token, { type: 'bearer' })
				.expect(200);
			const initialPreview = await api
				.get('/api/reports/' + deptAReport.id + '/view')
				.auth(subjectTech.token, { type: 'bearer' })
				.expect(200);
			assert.equal(initialPreview.body.queuePreview, true);
			await api
				.get('/api/departments/' + deptA.id + '/view')
				.auth(subjectHead.token, { type: 'bearer' })
				.expect(200);

			// 1. Deactivation blocks the existing session across protected routes
			await db.user.update({
				where: { id: subjectManager.id },
				data: { isActive: false },
			});
			for (const route of [
				'/api/users/me',
				'/api/reports/list',
				'/api/departments/list',
				'/api/notifications',
				'/api/access-codes/list',
			]) {
				await api
					.get(route)
					.auth(subjectManager.token, { type: 'bearer' })
					.expect(403);
			}
			await api
				.get('/api/reports/list')
				.auth(activeControl.token, { type: 'bearer' })
				.expect(200);

			// 2. Demotion updates role and report scope immediately on the existing token
			await db.user.update({
				where: { id: subjectManager.id },
				data: { isActive: true, role: 'MEMBER' },
			});
			for (const route of [
				'/api/departments/list',
				'/api/access-codes/list',
				'/api/users/list',
			]) {
				await api
					.get(route)
					.auth(subjectManager.token, { type: 'bearer' })
					.expect(403);
			}
			await api
				.get('/api/reports/export')
				.query({ period: '7d' })
				.auth(subjectManager.token, { type: 'bearer' })
				.expect(403);
			const demotedList = await api
				.get('/api/reports/list')
				.auth(subjectManager.token, { type: 'bearer' })
				.expect(200);
			assert.equal(demotedList.body.meta.total, 0);
			await api
				.get('/api/reports/' + deptAReport.id + '/view')
				.auth(subjectManager.token, { type: 'bearer' })
				.expect(403);

			// Demoted technician loses A04 specialty preview and operational access
			await db.user.update({
				where: { id: subjectTech.id },
				data: { role: 'MEMBER' },
			});
			await api
				.get('/api/reports/' + deptAReport.id + '/view')
				.auth(subjectTech.token, { type: 'bearer' })
				.expect(403);
			await api
				.patch('/api/reports/' + deptAReport.id + '/start')
				.auth(subjectTech.token, { type: 'bearer' })
				.send({})
				.expect(403);

			// Demoted & transferred head loses old department access
			await db.department.update({
				where: { id: deptA.id },
				data: { headUserId: null },
			});
			await db.user.update({
				where: { id: subjectHead.id },
				data: { role: 'MEMBER', departmentId: deptB.id },
			});
			await api
				.get('/api/departments/' + deptA.id + '/view')
				.auth(subjectHead.token, { type: 'bearer' })
				.expect(403);
			await api
				.get('/api/reports/' + deptAReport.id + '/view')
				.auth(subjectHead.token, { type: 'bearer' })
				.expect(403);

			// 3. Department transfer governs new reports on the existing member token
			await db.user.update({
				where: { id: subjectMember.id },
				data: { departmentId: deptB.id },
			});
			await api
				.post('/api/reports/create')
				.auth(subjectMember.token, { type: 'bearer' })
				.send({
					type: 'FAULT',
					category: 'PLUMBING',
					subject: 'Stale Dept Attempt',
					location: 'Old Building',
					sede: 'CUCSUR_AUTLAN',
					description: 'Should be forbidden',
					departmentId: deptA.id,
				})
				.expect(403);
			const movedReport = await api
				.post('/api/reports/create')
				.auth(subjectMember.token, { type: 'bearer' })
				.send({
					type: 'FAULT',
					category: 'PLUMBING',
					subject: 'Current Dept Report',
					location: 'New Building',
					sede: 'CUCSUR_AUTLAN',
					description: 'Should bind to deptB',
				})
				.expect(201);
			const persistedMoved = await db.report.findUniqueOrThrow({
				where: { id: movedReport.body.id },
			});
			assert.equal(persistedMoved.departmentId, deptB.id);

			// 4. Deleted account fails closed with 401
			await db.user.delete({ where: { id: ephemeral.id } });
			await api
				.get('/api/users/me')
				.auth(ephemeral.token, { type: 'bearer' })
				.expect(401);
		},
	);

	await t.test(
		'existing Socket.IO sessions enforce current account status, role and department',
		async () => {
			const { io } = require(
				require.resolve('socket.io-client', {
					paths: [path.join(__dirname, '../../web')],
				}),
			);
			const {
				NotificationsGateway,
			} = require('../dist/src/modules/notifications/notifications.gateway');
			const gateway = app.get(NotificationsGateway);
			await app.listen(0, '127.0.0.1');
			const { port } = app.getHttpServer().address();
			const baseUrl = `http://127.0.0.1:${port}`;

			const deptA = await db.department.create({
				data: { name: 'A05 Socket A ' + randomUUID() },
			});
			const deptB = await db.department.create({
				data: { name: 'A05 Socket B ' + randomUUID() },
			});
			const makeActor = async (role, extra = {}) => {
				const email = randomUUID() + '@cucsur.udg.mx';
				const user = await db.user.create({
					data: { name: 'Sock ' + role, email, password, role, emailVerifiedAt: new Date(), ...extra },
				});
				const response = await api
					.post('/api/auth/login')
					.send({ email, password: member.password })
					.expect(201);
				return { id: user.id, token: response.body.token };
			};

			const activeManager = await makeActor('MANAGER');
			const deactivatedManager = await makeActor('MANAGER');
			const demotedManager = await makeActor('MANAGER');
			const activeHead = await makeActor('DEPARTMENT_HEAD', {
				departmentId: deptA.id,
			});
			const transferredHead = await makeActor('DEPARTMENT_HEAD', {
				departmentId: deptA.id,
			});
			await db.department.update({
				where: { id: deptA.id },
				data: { headUserId: activeHead.id },
			});

			const connectSocket = (token) =>
				new Promise((resolve, reject) => {
					const socket = io(baseUrl, {
						transports: ['websocket'],
						auth: { token },
						reconnection: false,
						forceNew: true,
					});
					const received = [];
					for (const event of [
						'notification',
						'a05:role',
						'a05:dept',
					]) {
						socket.on(event, (payload) =>
							received.push({ event, payload }),
						);
					}
					const timer = setTimeout(() => {
						socket.close();
						reject(new Error('Socket connect timeout'));
					}, 5000);
					socket.once('connect', () => {
						clearTimeout(timer);
						resolve({ socket, received });
					});
					socket.once('connect_error', (err) => {
						clearTimeout(timer);
						reject(err);
					});
				});

			const clients = [];
			try {
				const activeMgrConn = await connectSocket(activeManager.token);
				const deactivatedConn = await connectSocket(
					deactivatedManager.token,
				);
				const demotedConn = await connectSocket(demotedManager.token);
				const activeHeadConn = await connectSocket(activeHead.token);
				const transferredHeadConn = await connectSocket(
					transferredHead.token,
				);
				clients.push(
					activeMgrConn.socket,
					deactivatedConn.socket,
					demotedConn.socket,
					activeHeadConn.socket,
					transferredHeadConn.socket,
				);

				// Wait briefly for handleConnection async room joins to complete
				await new Promise((r) => setTimeout(r, 200));

				// Mutate DB directly while sockets remain open
				await db.user.update({
					where: { id: deactivatedManager.id },
					data: { isActive: false },
				});
				await db.user.update({
					where: { id: demotedManager.id },
					data: { role: 'MEMBER' },
				});
				await db.user.update({
					where: { id: transferredHead.id },
					data: { role: 'MEMBER', departmentId: deptB.id },
				});

				// Emit targeted notifications
				await gateway.notifyUser(deactivatedManager.id, {
					marker: 'user-deactivated',
				});
				await gateway.notifyRole('MANAGER', 'a05:role', {
					marker: 'manager-only',
				});
				await gateway.notifyDepartment(deptA.id, 'a05:dept', {
					marker: 'dept-a-only',
				});

				await new Promise((r) => setTimeout(r, 200));

				// Active controls MUST receive authorized events
				assert.ok(
					activeMgrConn.received.some(
						(m) =>
							m.event === 'a05:role' &&
							m.payload?.marker === 'manager-only',
					),
				);
				assert.ok(
					activeHeadConn.received.some(
						(m) =>
							m.event === 'a05:dept' &&
							m.payload?.marker === 'dept-a-only',
					),
				);

				// Stale connections MUST NOT receive restricted events
				assert.equal(deactivatedConn.received.length, 0);
				assert.equal(deactivatedConn.socket.connected, false);
				assert.equal(demotedConn.received.length, 0);
				assert.equal(transferredHeadConn.received.length, 0);

				// Fresh connection with deactivated user's old token must be disconnected
				const lateDeactivated = await connectSocket(
					deactivatedManager.token,
				);
				clients.push(lateDeactivated.socket);
				await new Promise((r) => setTimeout(r, 200));
				assert.equal(lateDeactivated.socket.connected, false);
				await gateway.notifyRole('MANAGER', 'a05:role', {
					marker: 'manager-only-2',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.equal(lateDeactivated.received.length, 0);

				// --- Review follow-up 1: session expiry on open Socket.IO connection ---
				const { SignJWT } = require(
					require.resolve('jose', {
						paths: [path.join(__dirname, '..')],
					}),
				);
				const secretKey = new TextEncoder().encode(
					process.env.JWT_SECRET,
				);
				const expiringUser = await makeActor('MANAGER');
				const shortToken = await new SignJWT({
					id: expiringUser.id,
					email: expiringUser.id + '@cucsur.udg.mx',
					role: 'MANAGER',
					departmentId: null,
					fullName: 'Expiring Manager',
				})
					.setProtectedHeader({ alg: 'HS256' })
					.setIssuedAt()
					.setExpirationTime('2s')
					.sign(secretKey);

				const expiringConn = await connectSocket(shortToken);
				clients.push(expiringConn.socket);
				await new Promise((r) => setTimeout(r, 150));

				// Before expiry: both expiring socket and active control receive event
				await gateway.notifyRole('MANAGER', 'a05:role', {
					marker: 'before-expiry',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.ok(
					expiringConn.received.some(
						(m) => m.payload?.marker === 'before-expiry',
					),
				);
				assert.ok(
					activeMgrConn.received.some(
						(m) => m.payload?.marker === 'before-expiry',
					),
				);

				// Wait past the 2s signed expiry
				await new Promise((r) => setTimeout(r, 2300));
				await gateway.notifyUser(expiringUser.id, {
					marker: 'after-expiry-user',
				});
				await gateway.notifyRole('MANAGER', 'a05:role', {
					marker: 'after-expiry-role',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.equal(expiringConn.socket.connected, false);
				assert.ok(
					!expiringConn.received.some(
						(m) =>
							m.payload?.marker === 'after-expiry-user' ||
							m.payload?.marker === 'after-expiry-role',
					),
				);
				assert.ok(
					activeMgrConn.received.some(
						(m) => m.payload?.marker === 'after-expiry-role',
					),
				);

				// --- Review follow-up 2a: first delivery after role change ---
				const roleMover = await makeActor('MEMBER');
				const oldRoleControl = await makeActor('MEMBER');
				const newRoleControl = await makeActor('TECHNICIAN');
				const roleMoverConn = await connectSocket(roleMover.token);
				const oldRoleCtrlConn = await connectSocket(
					oldRoleControl.token,
				);
				const newRoleCtrlConn = await connectSocket(
					newRoleControl.token,
				);
				clients.push(
					roleMoverConn.socket,
					oldRoleCtrlConn.socket,
					newRoleCtrlConn.socket,
				);
				await new Promise((r) => setTimeout(r, 150));

				await db.user.update({
					where: { id: roleMover.id },
					data: { role: 'TECHNICIAN' },
				});
				// First eligible event goes directly to new role (no prior old-room event, no reconnect)
				await gateway.notifyRole('TECHNICIAN', 'a05:role', {
					marker: 'first-tech-event',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.ok(
					roleMoverConn.received.some(
						(m) => m.payload?.marker === 'first-tech-event',
					),
				);
				assert.ok(
					newRoleCtrlConn.received.some(
						(m) => m.payload?.marker === 'first-tech-event',
					),
				);
				assert.equal(oldRoleCtrlConn.received.length, 0);

				await gateway.notifyRole('MEMBER', 'a05:role', {
					marker: 'old-member-event',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.ok(
					!roleMoverConn.received.some(
						(m) => m.payload?.marker === 'old-member-event',
					),
				);
				assert.ok(
					oldRoleCtrlConn.received.some(
						(m) => m.payload?.marker === 'old-member-event',
					),
				);

				// --- Review follow-up 2b: first delivery after department transfer ---
				const deptC = await db.department.create({
					data: { name: 'A05 Socket C ' + randomUUID() },
				});
				const deptMover = await makeActor('MEMBER', {
					departmentId: deptA.id,
				});
				const deptACtrl = await makeActor('MEMBER', {
					departmentId: deptA.id,
				});
				const deptBCtrl = await makeActor('MEMBER', {
					departmentId: deptB.id,
				});
				const deptCCtrl = await makeActor('MEMBER', {
					departmentId: deptC.id,
				});
				const deptMoverConn = await connectSocket(deptMover.token);
				const deptACtrlConn = await connectSocket(deptACtrl.token);
				const deptBCtrlConn = await connectSocket(deptBCtrl.token);
				const deptCCtrlConn = await connectSocket(deptCCtrl.token);
				clients.push(
					deptMoverConn.socket,
					deptACtrlConn.socket,
					deptBCtrlConn.socket,
					deptCCtrlConn.socket,
				);
				await new Promise((r) => setTimeout(r, 150));

				await db.user.update({
					where: { id: deptMover.id },
					data: { departmentId: deptB.id },
				});
				// First eligible event goes directly to new department (no prior old-room event, no reconnect)
				await gateway.notifyDepartment(deptB.id, 'a05:dept', {
					marker: 'first-dept-b-event',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.ok(
					deptMoverConn.received.some(
						(m) => m.payload?.marker === 'first-dept-b-event',
					),
				);
				assert.ok(
					deptBCtrlConn.received.some(
						(m) => m.payload?.marker === 'first-dept-b-event',
					),
				);
				assert.equal(deptACtrlConn.received.length, 0);
				assert.equal(deptCCtrlConn.received.length, 0);

				await gateway.notifyDepartment(deptA.id, 'a05:dept', {
					marker: 'old-dept-a-event',
				});
				await new Promise((r) => setTimeout(r, 150));
				assert.ok(
					!deptMoverConn.received.some(
						(m) => m.payload?.marker === 'old-dept-a-event',
					),
				);
				assert.ok(
					deptACtrlConn.received.some(
						(m) => m.payload?.marker === 'old-dept-a-event',
					),
				);
				assert.equal(deptCCtrlConn.received.length, 0);
			} finally {
				for (const s of clients) {
					s.close();
				}
			}
		},
	);

	await t.test(
		'A08 enforces technician directory minimization, head scope and manager self-lockout protection',
		async () => {
			const deptA = await db.department.create({
				data: { name: 'A08 Dept A ' + randomUUID() },
			});
			const deptB = await db.department.create({
				data: { name: 'A08 Dept B ' + randomUUID() },
			});
			const makeActor = async (role, extra = {}) => {
				const email = randomUUID() + '@cucsur.udg.mx';
				const user = await db.user.create({
					data: { name: 'A08 ' + role, email, password, role, emailVerifiedAt: new Date(), ...extra },
				});
				const response = await api
					.post('/api/auth/login')
					.send({ email, password: member.password })
					.expect(201);
				return { id: user.id, email, token: response.body.token };
			};
			const a08Manager = await makeActor('MANAGER');
			const a08Head = await makeActor('DEPARTMENT_HEAD', {
				departmentId: deptA.id,
			});
			await db.department.update({
				where: { id: deptA.id },
				data: { headUserId: a08Head.id },
			});
			const a08MemberA = await makeActor('MEMBER', {
				departmentId: deptA.id,
			});
			const a08MemberB = await makeActor('MEMBER', {
				departmentId: deptB.id,
			});
			const a08Tech = await makeActor('TECHNICIAN', {
				specialties: ['PLUMBING'],
			});

			// /users/technician/list: MANAGER only and minimized directory fields
			// (email + avatar intentionally allowed for MANAGER assignment modal per CUCSUR-UX-038)
			const techList = await api
				.get('/api/users/technician/list')
				.auth(a08Manager.token, { type: 'bearer' })
				.expect(200);
			assert.ok(Array.isArray(techList.body.data));
			const foundTech = techList.body.data.find((u) => u.id === a08Tech.id);
			assert.ok(foundTech);
			assert.equal(foundTech.password, undefined);
			assert.equal(foundTech.departmentId, undefined);
			assert.equal(foundTech.email, a08Tech.email);
			assert.ok('avatar' in foundTech);
			for (const denied of [a08Head, a08MemberA, a08Tech]) {
				await api
					.get('/api/users/technician/list')
					.auth(denied.token, { type: 'bearer' })
					.expect(403);
			}

			// DEPARTMENT_HEAD restrictions: own department MEMBER allowed, outside/elevated denied
			await api
				.patch('/api/users/' + a08MemberA.id + '/edit')
				.auth(a08Head.token, { type: 'bearer' })
				.send({ name: 'Updated Member A' })
				.expect(200);
			await api
				.patch('/api/users/' + a08MemberB.id + '/edit')
				.auth(a08Head.token, { type: 'bearer' })
				.send({ name: 'Forbidden Outside' })
				.expect(403);
			await api
				.patch('/api/users/' + a08Tech.id + '/edit')
				.auth(a08Head.token, { type: 'bearer' })
				.send({ name: 'Forbidden Tech' })
				.expect(403);
			await api
				.patch('/api/users/' + a08MemberA.id + '/deactivate')
				.auth(a08Head.token, { type: 'bearer' })
				.expect(200);
			await api
				.patch('/api/users/' + a08MemberA.id + '/activate')
				.auth(a08Head.token, { type: 'bearer' })
				.expect(200);
			await api
				.patch('/api/users/' + a08MemberB.id + '/deactivate')
				.auth(a08Head.token, { type: 'bearer' })
				.expect(403);
			await api
				.patch('/api/users/' + a08Manager.id + '/deactivate')
				.auth(a08Head.token, { type: 'bearer' })
				.expect(403);

			// MANAGER self-demotion and self-deactivation blocked
			await api
				.patch('/api/users/' + a08Manager.id + '/edit/role')
				.auth(a08Manager.token, { type: 'bearer' })
				.send({ role: 'MEMBER' })
				.expect(403);
			await api
				.patch('/api/users/' + a08Manager.id + '/deactivate')
				.auth(a08Manager.token, { type: 'bearer' })
				.expect(403);
			await api
				.patch('/api/users/' + a08Manager.id + '/edit')
				.auth(a08Manager.token, { type: 'bearer' })
				.send({ role: 'MEMBER' })
				.expect(400);
			await api
				.patch('/api/users/' + a08Manager.id + '/edit')
				.auth(a08Manager.token, { type: 'bearer' })
				.send({ isActive: false })
				.expect(403);
			const stillManager = await db.user.findUniqueOrThrow({
				where: { id: a08Manager.id },
			});
			assert.equal(stillManager.role, 'MANAGER');
			assert.equal(stillManager.isActive, true);
		},
	);

	await t.test(
		'A09 removes POST /notifications and rejects unsafe Web Push endpoints',
		async () => {
			await api
				.post('/api/notifications')
				.auth(manager.token, { type: 'bearer' })
				.send({ title: 'X', message: 'Y', userId: outsider.id })
				.expect(404);

			const badEndpoints = [
				'http://fcm.googleapis.com/fcm/send/test',
				'https://127.0.0.1/push',
				'https://10.0.0.1/push',
				'https://192.168.1.1/push',
				'https://169.254.169.254/latest/meta-data',
				'https://[::1]/push',
				'https://[fc00::1]/push',
				'https://localhost/push',
			];
			for (const endpoint of badEndpoints) {
				await api
					.post('/api/notifications/subscribe')
					.auth(outsider.token, { type: 'bearer' })
					.send({
						endpoint,
						keys: { p256dh: 'test-p256dh', auth: 'test-auth' },
					})
					.expect(400);
			}
		},
	);

	await t.test(
		'A15 restricts GET /reports/export to MANAGER and neutralizes formula injection',
		async () => {
			const ExcelJS = require('exceljs');
			const marker = 'A15_' + randomUUID();
			await db.report.create({
				data: {
					type: 'FAULT',
					category: 'PLUMBING',
					status: 'PENDING_APPROVAL',
					subject: `=CMD|' /C calc'!A0 ${marker}`,
					location: `+SUM(1,1) ${marker}`,
					sede: 'CUCSUR_AUTLAN',
					description: `@HYPERLINK("http://evil.example","x") ${marker}`,
					createdById: outsider.id,
					departmentId: pub.id,
				},
			});

			for (const denied of [outsider, technician, head]) {
				await api
					.get('/api/reports/export')
					.auth(denied.token, { type: 'bearer' })
					.expect(403);
			}

			const res = await api
				.get('/api/reports/export')
				.query({ search: marker, period: '7d' })
				.auth(manager.token, { type: 'bearer' })
				.buffer(true)
				.parse((resp, cb) => {
					const chunks = [];
					resp.on('data', (chunk) => chunks.push(chunk));
					resp.on('end', () => cb(null, Buffer.concat(chunks)));
				})
				.expect(200);

			const workbook = new ExcelJS.Workbook();
			await workbook.xlsx.load(res.body);
			const sheet = workbook.worksheets[0];
			assert.ok(sheet);

			const values = [];
			sheet.eachRow((row) => {
				row.eachCell((cell) => {
					if (typeof cell.value === 'string' && cell.value.includes(marker)) {
						values.push(cell.value);
					}
				});
			});
			assert.ok(values.length >= 3, 'Expected exported marker cells');
			for (const val of values) {
				assert.ok(
					!['=', '+', '-', '@'].includes(val[0]),
					`Expected neutralized cell value, got: ${val}`,
				);
			}
		},
	);

	await t.test(
		'CUCSUR-API-030 persists lifecycle handoff notifications without self-notification or broken displaced links',
		async () => {
			const suffix = randomUUID();
			const nDept = await db.department.create({
				data: { name: 'NotifDept ' + suffix, requiresApproval: true },
			});
			const nOtherDept = await db.department.create({
				data: { name: 'OtherNotifDept ' + suffix, requiresApproval: true },
			});
			const { SignJWT } = require(
				require.resolve('jose', {
					paths: [path.join(__dirname, '..')],
				}),
			);
			const secretKey = new TextEncoder().encode(process.env.JWT_SECRET);
			const makeActive = async (role, departmentId = null) => {
				const email = `${role.toLowerCase()}-${suffix}-${randomUUID().slice(0, 6)}@cucsur.udg.mx`;
				const name = `${role} ${suffix.slice(0, 4)}`;
				const user = await db.user.create({
					data: {
						name,
						email,
						password: 'synthetic-hash-unused',
						role,
						departmentId,
						isActive: true,
						emailVerifiedAt: new Date(),
					},
				});
				const token = await new SignJWT({
					id: user.id,
					email,
					role,
					departmentId,
					fullName: name,
				})
					.setProtectedHeader({ alg: 'HS256' })
					.setIssuedAt()
					.setExpirationTime('10m')
					.sign(secretKey);
				return { id: user.id, token };
			};
			const creator = await makeActive('MEMBER', nDept.id);
			const nHead = await makeActive('DEPARTMENT_HEAD', nDept.id);
			const nOtherHead = await makeActive('DEPARTMENT_HEAD', nOtherDept.id);
			await db.department.update({
				where: { id: nDept.id },
				data: { headUserId: nHead.id },
			});
			await db.department.update({
				where: { id: nOtherDept.id },
				data: { headUserId: nOtherHead.id },
			});
			const nManager = await makeActive('MANAGER');
			const techA = await makeActive('TECHNICIAN');
			const techB = await makeActive('TECHNICIAN');

			// 1. Create PENDING_APPROVAL fault -> owning head notified, unrelated head and manager NOT notified
			const { body: fault } = await api
				.post('/api/reports/create')
				.auth(creator.token, { type: 'bearer' })
				.send({
					type: 'FAULT',
					category: 'PLUMBING',
					subject: 'Notif fault ' + suffix.slice(0, 6),
					location: 'Lab N1',
					sede: 'CUCSUR_AUTLAN',
					description: 'Synthetic notification test',
				})
				.expect(201);
			const headCreateNotifs = await db.notification.findMany({
				where: { userId: nHead.id, reportId: fault.id },
			});
			assert.equal(headCreateNotifs.length, 1);
			assert.equal(
				await db.notification.count({
					where: { userId: nOtherHead.id, reportId: fault.id },
				}),
				0,
			);
			assert.equal(
				await db.notification.count({
					where: { userId: nManager.id, reportId: fault.id },
				}),
				0,
			);

			// 2. Approve -> creator and manager notified, head not self-notified
			await api
				.patch(`/api/reports/${fault.id}/approve`)
				.auth(nHead.token, { type: 'bearer' })
				.send({ comment: 'Aprobado para atención' })
				.expect(200);
			assert.equal(
				await db.notification.count({
					where: { userId: creator.id, reportId: fault.id },
				}),
				1,
			);
			assert.equal(
				await db.notification.count({
					where: { userId: nManager.id, reportId: fault.id },
				}),
				1,
			);
			assert.equal(
				await db.notification.count({
					where: { userId: nHead.id, reportId: fault.id },
				}),
				1,
			);

			// 3. Assign to techA -> techA and creator notified
			await api
				.patch(`/api/reports/${fault.id}/assign`)
				.auth(nManager.token, { type: 'bearer' })
				.send({ assignedToId: techA.id })
				.expect(200);
			assert.equal(
				await db.notification.count({
					where: { userId: techA.id, reportId: fault.id },
				}),
				1,
			);
			assert.equal(
				await db.notification.count({
					where: { userId: creator.id, reportId: fault.id },
				}),
				2,
			);

			// 4. Reassign from techA to techB -> techB gets reportId, displaced techA gets notification with reportId=null
			await api
				.patch(`/api/reports/${fault.id}/reassign`)
				.auth(nManager.token, { type: 'bearer' })
				.send({ assignedToId: techB.id })
				.expect(200);
			assert.equal(
				await db.notification.count({
					where: { userId: techB.id, reportId: fault.id },
				}),
				1,
			);
			const displacedNotifs = await db.notification.findMany({
				where: { userId: techA.id, reportId: null },
			});
			assert.equal(displacedNotifs.length, 1);
			assert.ok(
				displacedNotifs[0].message.includes(
					'Reporte reasignado a otro técnico',
				),
			);

			// 5. Resolve -> creator and manager notified; Close -> creator notified
			await api
				.patch(`/api/reports/${fault.id}/start`)
				.auth(techB.token, { type: 'bearer' })
				.send({})
				.expect(200);
			await api
				.patch(`/api/reports/${fault.id}/resolve`)
				.auth(techB.token, { type: 'bearer' })
				.send({ comment: 'Reparado' })
				.expect(200);
			assert.equal(
				await db.notification.count({
					where: { userId: nManager.id, reportId: fault.id },
				}),
				2,
			);
			await api
				.patch(`/api/reports/${fault.id}/close`)
				.auth(nManager.token, { type: 'bearer' })
				.send({ comment: 'Verificado' })
				.expect(200);
			assert.equal(
				await db.notification.count({
					where: { userId: creator.id, reportId: fault.id },
				}),
				4,
			);

			// 6. Cancel PENDING_APPROVAL by creator -> head notified, creator not self-notified, manager NOT notified
			const { body: toCancel } = await api
				.post('/api/reports/create')
				.auth(creator.token, { type: 'bearer' })
				.send({
					type: 'FAULT',
					category: 'PLUMBING',
					subject: 'Cancel notif ' + suffix.slice(0, 6),
					location: 'Lab N2',
					sede: 'CUCSUR_AUTLAN',
					description: 'To be cancelled',
				})
				.expect(201);
			await api
				.patch(`/api/reports/${toCancel.id}/cancel`)
				.auth(creator.token, { type: 'bearer' })
				.send({ comment: 'Ya no aplica' })
				.expect(200);
			assert.equal(
				await db.notification.count({
					where: { userId: creator.id, reportId: toCancel.id },
				}),
				0,
			);
			assert.equal(
				await db.notification.count({
					where: { userId: nHead.id, reportId: toCancel.id },
				}),
				2,
			);
			assert.equal(
				await db.notification.count({
					where: { userId: nManager.id, reportId: toCancel.id },
				}),
				0,
			);
		},
	);

	await t.test(
		'CUCSUR-AUTH-044: verified email change defers swap, notifies previous address, supports cancel and rejects replay',
		async () => {
			const suffix = randomUUID().slice(0, 8);
			const initialEmail = `auth044-old-${suffix}@cucsur.udg.mx`;
			const pendingEmail = `auth044-new-${suffix}@cucsur.udg.mx`;
			const finalEmail = `auth044-final-${suffix}@cucsur.udg.mx`;

			const user = await db.user.create({
				data: {
					name: 'AUTH044 User',
					email: initialEmail,
					password,
					role: 'MEMBER',
					emailVerifiedAt: new Date(),
				},
			});

			const loginRes = await api
				.post('/api/auth/login')
				.send({ email: initialEmail, password: member.password })
				.expect(201);
			const token = loginRes.body.token;

			// Non-institutional domain is rejected
			await api
				.patch('/api/users/me/edit')
				.auth(token, { type: 'bearer' })
				.send({ email: `bad-${suffix}@gmail.com` })
				.expect(400);

			// Request email change -> email unchanged, pendingEmail set, both addresses emailed
			const req1 = await api
				.patch('/api/users/me/edit')
				.auth(token, { type: 'bearer' })
				.send({ email: pendingEmail })
				.expect(200);
			assert.equal(req1.body.email, initialEmail);
			assert.equal(req1.body.pendingEmail, pendingEmail);

			const cancelledToken = smtp.latestTokenFor(pendingEmail);
			assert.ok(
				smtp.messages.some(
					(m) =>
						m.to.toLowerCase() === initialEmail.toLowerCase() &&
						/Solicitud de cambio de correo/i.test(m.data),
				),
				'Expected security notice at previous address',
			);

			// Cancel invalidates pendingEmail and token
			await api
				.post('/api/users/me/cancel-email-change')
				.auth(token, { type: 'bearer' })
				.expect(201);
			await api
				.post('/api/auth/confirm-email-change')
				.send({ token: cancelledToken })
				.expect(400);

			// Request again and confirm atomically
			await api
				.patch('/api/users/me/edit')
				.auth(token, { type: 'bearer' })
				.send({ email: finalEmail })
				.expect(200);
			const confirmToken = smtp.latestTokenFor(finalEmail);
			const confirmRes = await api
				.post('/api/auth/confirm-email-change')
				.send({ token: confirmToken })
				.expect(201);
			assert.equal(confirmRes.body.email, finalEmail);

			// Replay rejected
			await api
				.post('/api/auth/confirm-email-change')
				.send({ token: confirmToken })
				.expect(400);

			// DB updated and completion notice sent to previous address
			const updated = await db.user.findUniqueOrThrow({
				where: { id: user.id },
			});
			assert.equal(updated.email, finalEmail);
			assert.equal(updated.pendingEmail, null);
			assert.ok(
				smtp.messages.some(
					(m) =>
						m.to.toLowerCase() === initialEmail.toLowerCase() &&
						/actualizado/i.test(m.data),
				),
				'Expected completion notice at previous address',
			);
		},
	);

	await t.test(
		'CUCSUR-AUTH-045: password recovery is non-enumerating, hashes tokens, prevents replay, validates length, and revokes old JWTs',
		async () => {
			const { createHash } = require('node:crypto');
			const suffix = randomUUID().slice(0, 8);
			const activeEmail = `auth045-active-${suffix}@cucsur.udg.mx`;
			const unverifiedEmail = `auth045-unverified-${suffix}@cucsur.udg.mx`;
			const inactiveEmail = `auth045-inactive-${suffix}@cucsur.udg.mx`;
			const unknownEmail = `auth045-missing-${suffix}@cucsur.udg.mx`;
			const newPassword = `Recovered-${suffix}!`;

			const user = await db.user.create({
				data: {
					name: 'AUTH045 User',
					email: activeEmail,
					password,
					role: 'MEMBER',
					emailVerifiedAt: new Date(),
				},
			});
			await db.user.create({
				data: {
					name: 'AUTH045 Unverified',
					email: unverifiedEmail,
					password,
					role: 'MEMBER',
					emailVerifiedAt: null,
				},
			});
			await db.user.create({
				data: {
					name: 'AUTH045 Inactive',
					email: inactiveEmail,
					password,
					role: 'MEMBER',
					isActive: false,
					emailVerifiedAt: new Date(),
				},
			});

			const initialLogin = await api
				.post('/api/auth/login')
				.send({ email: activeEmail, password: member.password })
				.expect(201);
			const oldJwt = initialLogin.body.token;
			assert.equal(initialLogin.body.user.tokenVersion, undefined);

			await api
				.get('/api/users/me')
				.auth(oldJwt, { type: 'bearer' })
				.expect(200);

			// Non-enumerating responses for unknown, unverified, and inactive emails
			const msgBefore = smtp.messages.length;
			let expectedMsg;
			for (const email of [unknownEmail, unverifiedEmail, inactiveEmail]) {
				const res = await api
					.post('/api/auth/forgot-password')
					.send({ email })
					.expect(201);
				assert.equal(res.body.success, true);
				if (!expectedMsg) expectedMsg = res.body.message;
				else assert.equal(res.body.message, expectedMsg);
			}
			assert.equal(smtp.messages.length, msgBefore);

			// Request 1 sends email asynchronously and stores only SHA-256 hash
			const beforeReq1 = smtp.messages.length;
			const req1 = await api
				.post('/api/auth/forgot-password')
				.send({ email: activeEmail })
				.expect(201);
			assert.deepEqual(req1.body, { success: true, message: expectedMsg });
			const firstToken = await smtp.waitForTokenFor(activeEmail, beforeReq1);
			const firstHash = createHash('sha256')
				.update(firstToken)
				.digest('hex');
			const firstRow = await db.passwordResetToken.findUniqueOrThrow({
				where: { tokenHash: firstHash },
			});
			assert.equal(firstRow.userId, user.id);
			assert.equal(firstRow.usedAt, null);

			// Request 2 invalidates first token
			const beforeReq2 = smtp.messages.length;
			await api
				.post('/api/auth/forgot-password')
				.send({ email: activeEmail })
				.expect(201);
			const secondToken = await smtp.waitForTokenFor(activeEmail, beforeReq2);
			assert.notEqual(secondToken, firstToken);
			await api
				.post('/api/auth/reset-password')
				.send({ token: firstToken, newPassword })
				.expect(400);

			// Expired token is rejected
			const expiredRaw = `expired-${suffix}`;
			await db.passwordResetToken.create({
				data: {
					userId: user.id,
					tokenHash: createHash('sha256').update(expiredRaw).digest('hex'),
					expiresAt: new Date(Date.now() - 60_000),
				},
			});
			await api
				.post('/api/auth/reset-password')
				.send({ token: expiredRaw, newPassword })
				.expect(400);

			// Password length validation (min 8, max 72 UTF-8 bytes, non-whitespace)
			await api
				.post('/api/auth/reset-password')
				.send({ token: secondToken, newPassword: 'short' })
				.expect(400);
			await api
				.post('/api/auth/reset-password')
				.send({ token: secondToken, newPassword: '        ' })
				.expect(400);
			await api
				.post('/api/auth/reset-password')
				.send({ token: secondToken, newPassword: 'a'.repeat(73) })
				.expect(400);
			await api
				.post('/api/auth/reset-password')
				.send({ token: secondToken, newPassword: 'ñ'.repeat(37) })
				.expect(400);

			// Concurrent reset yields exactly one 201 and one 400
			const [raceA, raceB] = await Promise.all([
				api
					.post('/api/auth/reset-password')
					.send({ token: secondToken, newPassword }),
				api
					.post('/api/auth/reset-password')
					.send({ token: secondToken, newPassword }),
			]);
			assert.deepEqual(
				[raceA.status, raceB.status].sort((a, b) => a - b),
				[201, 400],
			);

			// Replay rejected
			await api
				.post('/api/auth/reset-password')
				.send({ token: secondToken, newPassword })
				.expect(400);

			// Old JWT and old password are rejected immediately
			await api
				.get('/api/users/me')
				.auth(oldJwt, { type: 'bearer' })
				.expect(401);
			await api
				.post('/api/auth/login')
				.send({ email: activeEmail, password: member.password })
				.expect(401);

			// New password works and issues a valid JWT with incremented tokenVersion
			const newLogin = await api
				.post('/api/auth/login')
				.send({ email: activeEmail, password: newPassword })
				.expect(201);
			await api
				.get('/api/users/me')
				.auth(newLogin.body.token, { type: 'bearer' })
				.expect(200);

			// Notice sent asynchronously to user's email
			const noticeMsg = await smtp.waitForMessage(
				(m) =>
					m.to.toLowerCase() === activeEmail.toLowerCase() &&
					/actualizada/i.test(m.data),
			);
			assert.ok(noticeMsg, 'Expected password changed notice email');
		},
	);

	await t.test(
		'CUCSUR-AUTH-047: short-lived access tokens, rotated refresh tokens, reuse detection, logout, and revocation hooks',
		async () => {
			const { createHash } = require('node:crypto');
			const bcrypt = require('bcrypt');
			const suffix = randomUUID().slice(0, 8);
			const email = `auth047-${suffix}@cucsur.udg.mx`;
			const plainPassword = `Initial-${suffix}!`;
			const updatedPassword = `Updated-${suffix}!`;
			const hashedPassword = await bcrypt.hash(plainPassword, 10);
			const user = await db.user.create({
				data: {
					email,
					password: hashedPassword,
					name: 'Usuario Refresh',
					role: 'MEMBER',
					emailVerifiedAt: new Date(),
				},
			});

			// 1. Login returns ~15m access JWT + 30d refreshToken stored only as SHA-256 hash
			const devA = await api
				.post('/api/auth/login')
				.send({ email, password: plainPassword, deviceLabel: 'Laptop Web' })
				.expect(201);
			assert.ok(devA.body.token);
			assert.ok(devA.body.refreshToken);

			const payloadB64 = devA.body.token.split('.')[1];
			const payload = JSON.parse(
				Buffer.from(payloadB64, 'base64url').toString('utf8'),
			);
			assert.equal(payload.exp - payload.iat, 900);

			const devAHash = createHash('sha256')
				.update(devA.body.refreshToken)
				.digest('hex');
			const devARow = await db.refreshToken.findUniqueOrThrow({
				where: { tokenHash: devAHash },
			});
			assert.equal(devARow.userId, user.id);
			assert.equal(devARow.deviceLabel, 'Laptop Web');
			assert.equal(devARow.revokedAt, null);
			const ttlDays =
				(devARow.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
			assert.ok(ttlDays > 29 && ttlDays <= 30.1);

			// 2. Refresh rotates token atomically within the same family
			const rotatedA = await api
				.post('/api/auth/refresh')
				.send({ refreshToken: devA.body.refreshToken })
				.expect(201);
			assert.ok(rotatedA.body.token);
			assert.ok(rotatedA.body.refreshToken);
			assert.notEqual(rotatedA.body.refreshToken, devA.body.refreshToken);

			const oldRowAfter = await db.refreshToken.findUniqueOrThrow({
				where: { id: devARow.id },
			});
			const newHash = createHash('sha256')
				.update(rotatedA.body.refreshToken)
				.digest('hex');
			const newRow = await db.refreshToken.findUniqueOrThrow({
				where: { tokenHash: newHash },
			});
			assert.ok(oldRowAfter.revokedAt);
			assert.equal(oldRowAfter.replacedById, newRow.id);
			assert.equal(newRow.familyId, devARow.familyId);
			assert.equal(newRow.deviceLabel, 'Laptop Web');

			// 3. Replaying previously rotated token revokes entire family (401)
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: devA.body.refreshToken })
				.expect(401);
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: rotatedA.body.refreshToken })
				.expect(401);

			// 4. Concurrent refresh calls with the same token yield exactly one 201 and one 401
			const devRace = await api
				.post('/api/auth/login')
				.send({ email, password: plainPassword, deviceLabel: 'Race Device' })
				.expect(201);
			const [race1, race2] = await Promise.all([
				api
					.post('/api/auth/refresh')
					.send({ refreshToken: devRace.body.refreshToken }),
				api
					.post('/api/auth/refresh')
					.send({ refreshToken: devRace.body.refreshToken }),
			]);
			assert.deepEqual(
				[race1.status, race2.status].sort((a, b) => a - b),
				[201, 401],
			);
			const raceWinner = race1.status === 201 ? race1 : race2;
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: raceWinner.body.refreshToken })
				.expect(401);

			// 5. Single-device logout isolates other active devices
			const dev1 = await api
				.post('/api/auth/login')
				.send({ email, password: plainPassword, deviceLabel: 'Phone' })
				.expect(201);
			const dev2 = await api
				.post('/api/auth/login')
				.send({ email, password: plainPassword, deviceLabel: 'Tablet' })
				.expect(201);

			await api
				.post('/api/auth/logout')
				.send({ refreshToken: dev1.body.refreshToken })
				.expect(201);
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: dev1.body.refreshToken })
				.expect(401);

			// Revoked token cannot trigger logoutAll on other devices
			await api
				.post('/api/auth/logout')
				.send({ refreshToken: dev1.body.refreshToken, logoutAll: true })
				.expect(201);
			const dev2Alive = await api
				.post('/api/auth/refresh')
				.send({ refreshToken: dev2.body.refreshToken })
				.expect(201);

			// 6. Active logoutAll revokes all families and invalidates access JWTs
			await api
				.post('/api/auth/logout')
				.send({
					refreshToken: dev2Alive.body.refreshToken,
					logoutAll: true,
				})
				.expect(201);
			await api
				.get('/api/users/me')
				.auth(dev2Alive.body.token, { type: 'bearer' })
				.expect(401);
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: dev2Alive.body.refreshToken })
				.expect(401);

			// 7. Password reset revokes active refresh tokens across devices
			const preReset = await api
				.post('/api/auth/login')
				.send({ email, password: plainPassword })
				.expect(201);
			const beforeResetMsg = smtp.messages.length;
			await api
				.post('/api/auth/forgot-password')
				.send({ email })
				.expect(201);
			const resetToken = await smtp.waitForTokenFor(email, beforeResetMsg);
			await api
				.post('/api/auth/reset-password')
				.send({ token: resetToken, newPassword: updatedPassword })
				.expect(201);
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: preReset.body.refreshToken })
				.expect(401);

			// 8. Admin deactivation revokes active refresh tokens immediately
			const preDeactivate = await api
				.post('/api/auth/login')
				.send({ email, password: updatedPassword })
				.expect(201);
			await api
				.patch(`/api/users/${user.id}/deactivate`)
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: preDeactivate.body.refreshToken })
				.expect(401);

			// 9. HttpOnly cookie flow works with empty request body (Web)
			await api
				.patch(`/api/users/${user.id}/activate`)
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			const cookieLogin = await api
				.post('/api/auth/login')
				.send({ email, password: updatedPassword, deviceLabel: 'Cookie Web' })
				.expect(201);
			const setCookies = cookieLogin.headers['set-cookie'] || [];
			const refreshSetCookie = setCookies.find((c) =>
				c.startsWith('refreshToken='),
			);
			assert.ok(refreshSetCookie, 'Expected refreshToken Set-Cookie header');
			assert.match(refreshSetCookie, /HttpOnly/i);
			assert.match(refreshSetCookie, /Path=\/api\/auth/i);
			assert.match(refreshSetCookie, /SameSite=Lax/i);
			const cookiePair = refreshSetCookie.split(';')[0];

			const cookieRefresh = await api
				.post('/api/auth/refresh')
				.set('Cookie', cookiePair)
				.send({})
				.expect(201);
			assert.ok(cookieRefresh.body.token);
			const rotatedSetCookie = (cookieRefresh.headers['set-cookie'] || []).find(
				(c) => c.startsWith('refreshToken='),
			);
			assert.ok(rotatedSetCookie);
			const rotatedCookiePair = rotatedSetCookie.split(';')[0];
			assert.notEqual(rotatedCookiePair, cookiePair);

			const cookieLogout = await api
				.post('/api/auth/logout')
				.set('Cookie', rotatedCookiePair)
				.send({})
				.expect(201);
			assert.deepEqual(cookieLogout.body, { success: true });
			const clearedCookie = (cookieLogout.headers['set-cookie'] || []).find(
				(c) => c.startsWith('refreshToken=;'),
			);
			assert.ok(clearedCookie, 'Expected refreshToken cookie to be cleared');
			await api
				.post('/api/auth/refresh')
				.set('Cookie', rotatedCookiePair)
				.send({})
				.expect(401);

			// 10. CUCSUR-WEB-049: GET /auth/sessions and DELETE /auth/sessions/:familyId enforce ownership
			const webSess = await api
				.post('/api/auth/login')
				.send({
					email,
					password: updatedPassword,
					deviceLabel: 'Web · Chrome en Linux',
				})
				.expect(201);
			const mobSess = await api
				.post('/api/auth/login')
				.send({
					email,
					password: updatedPassword,
					deviceLabel: 'Mobile App',
				})
				.expect(201);
			const webCookiePair = (webSess.headers['set-cookie'] || [])
				.find((c) => c.startsWith('refreshToken='))
				.split(';')[0];

			const listRes = await api
				.get('/api/auth/sessions')
				.auth(webSess.body.token, { type: 'bearer' })
				.set('Cookie', webCookiePair)
				.expect(200);
			assert.equal(listRes.body.sessions.length, 2);
			assert.equal(listRes.body.sessions[0].isCurrent, true);
			assert.equal(
				listRes.body.sessions[0].deviceLabel,
				'Web · Chrome en Linux',
			);
			assert.equal(listRes.body.sessions[0].tokenHash, undefined);
			const mobileSession = listRes.body.sessions.find((s) => !s.isCurrent);
			assert.ok(mobileSession);

			// Another user cannot revoke this user's session
			await api
				.delete(`/api/auth/sessions/${mobileSession.familyId}`)
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			const mobStillAlive = await api
				.post('/api/auth/refresh')
				.send({ refreshToken: mobSess.body.refreshToken })
				.expect(201);

			// Owner revokes mobile session cleanly while keeping web session active
			await api
				.delete(`/api/auth/sessions/${mobileSession.familyId}`)
				.auth(webSess.body.token, { type: 'bearer' })
				.expect(200);
			await api
				.post('/api/auth/refresh')
				.send({ refreshToken: mobStillAlive.body.refreshToken })
				.expect(401);
			await api
				.post('/api/auth/refresh')
				.set('Cookie', webCookiePair)
				.send({})
				.expect(201);
		},
	);

	await t.test(
		'CUCSUR-AUTH-051: uploads, serves with cache headers, rejects invalid, and deletes avatar photos',
		async () => {
			const sharp = require('sharp');
			const png = await sharp({
				create: {
					width: 800,
					height: 600,
					channels: 4,
					background: { r: 20, g: 110, b: 190, alpha: 1 },
				},
			})
				.png()
				.toBuffer();

			const me = await api
				.get('/api/users/me')
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			const userId = me.body.id;

			// Unauthenticated access denied
			await api
				.put('/api/users/me/avatar-photo')
				.attach('file', png, {
					filename: 'avatar.png',
					contentType: 'image/png',
				})
				.expect(401);
			await api
				.get(`/api/users/${userId}/avatar-photo`)
				.expect(401);
			await api
				.delete('/api/users/me/avatar-photo')
				.expect(401);

			// Invalid SVG rejected
			await api
				.put('/api/users/me/avatar-photo')
				.auth(manager.token, { type: 'bearer' })
				.attach(
					'file',
					Buffer.from(
						'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
					),
					{ filename: 'bad.svg', contentType: 'image/svg+xml' },
				)
				.expect(400);

			// Upload valid PNG -> normalized 512x512 WebP with rotated version URL
			const uploadRes = await api
				.put('/api/users/me/avatar-photo')
				.auth(manager.token, { type: 'bearer' })
				.attach('file', png, {
					filename: 'avatar.png',
					contentType: 'image/png',
				})
				.expect(200);
			assert.match(
				uploadRes.body.avatarPhotoUrl,
				new RegExp(`^/users/${userId}/avatar-photo\\?v=[a-f0-9-]+$`),
			);
			assert.equal(uploadRes.body.avatarPhoto, undefined);

			// Matching version returns private, max-age=86400; stale version returns private, no-store
			const hitRes = await api
				.get(`/api${uploadRes.body.avatarPhotoUrl}`)
				.auth(manager.token, { type: 'bearer' })
				.buffer(true)
				.parse((res, cb) => {
					const chunks = [];
					res.on('data', (chunk) => chunks.push(chunk));
					res.on('end', () => cb(null, Buffer.concat(chunks)));
				})
				.expect(200);
			assert.equal(hitRes.headers['content-type'], 'image/webp');
			assert.equal(hitRes.headers['x-content-type-options'], 'nosniff');
			assert.equal(hitRes.headers['cache-control'], 'private, max-age=86400');
			const meta = await sharp(hitRes.body).metadata();
			assert.equal(meta.format, 'webp');
			assert.equal(meta.width, 512);
			assert.equal(meta.height, 512);

			const staleRes = await api
				.get(`/api/users/${userId}/avatar-photo?v=stale`)
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			assert.equal(staleRes.headers['cache-control'], 'private, no-store');

			// List endpoints expose avatarPhotoUrl without raw bytes
			const listRes = await api
				.get(`/api/users/list?search=${encodeURIComponent(me.body.email)}`)
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			const listed = listRes.body.data.find((u) => u.id === userId);
			assert.ok(listed);
			assert.equal(listed.avatarPhotoUrl, uploadRes.body.avatarPhotoUrl);
			assert.equal(listed.avatarPhoto, undefined);

			// Replacing photo rotates version
			const replaceRes = await api
				.put('/api/users/me/avatar-photo')
				.auth(manager.token, { type: 'bearer' })
				.attach('file', png, {
					filename: 'avatar2.png',
					contentType: 'image/png',
				})
				.expect(200);
			assert.notEqual(
				replaceRes.body.avatarPhotoUrl,
				uploadRes.body.avatarPhotoUrl,
			);

			// Delete removes photo and falls back to Humation avatar
			const delRes = await api
				.delete('/api/users/me/avatar-photo')
				.auth(manager.token, { type: 'bearer' })
				.expect(200);
			assert.deepEqual(delRes.body, { avatarPhotoUrl: null });
			await api
				.get(`/api/users/${userId}/avatar-photo`)
				.auth(manager.token, { type: 'bearer' })
				.expect(404);
		},
	);
});
