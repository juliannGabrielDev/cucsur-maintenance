import * as net from 'net';
import { MailService } from './mail.service';

interface MockSmtpResult {
	port: number;
	commands: string[];
	data: string;
	close: () => Promise<void>;
}

function startMockSmtpServer(options?: {
	acceptStartTls?: boolean;
	acceptAuth?: boolean;
}): Promise<MockSmtpResult> {
	const commands: string[] = [];
	let capturedData = '';
	const acceptStartTls = options?.acceptStartTls ?? false;
	const acceptAuth = options?.acceptAuth ?? true;

	return new Promise((resolve) => {
		const server = net.createServer((socket) => {
			let inData = false;
			let buffer = '';

			socket.write('220 mock.smtp.local ESMTP ready\r\n');

			socket.on('data', (chunk) => {
				buffer += chunk.toString('utf8');
				const lines = buffer.split(/\r\n/);
				buffer = lines.pop() ?? '';

				for (const line of lines) {
					if (inData) {
						if (line === '.') {
							inData = false;
							socket.write('250 2.0.0 OK queued\r\n');
						} else {
							capturedData += `${line}\r\n`;
						}
						continue;
					}

					commands.push(line);

					if (line.startsWith('EHLO ')) {
						socket.write('250-mock.smtp.local\r\n');
						socket.write('250 OK\r\n');
					} else if (line === 'STARTTLS') {
						socket.write(
							acceptStartTls
								? '220 Ready to start TLS\r\n'
								: '502 STARTTLS not supported\r\n',
						);
					} else if (line.startsWith('AUTH PLAIN ')) {
						socket.write(
							acceptAuth
								? '235 2.7.0 Authentication successful\r\n'
								: '535 5.7.8 Authentication failed\r\n',
						);
					} else if (line.startsWith('MAIL FROM:')) {
						socket.write('250 OK\r\n');
					} else if (line.startsWith('RCPT TO:')) {
						socket.write('250 OK\r\n');
					} else if (line === 'DATA') {
						inData = true;
						socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
					} else if (line === 'QUIT') {
						socket.write('221 Bye\r\n');
						socket.end();
					} else {
						socket.write('500 Unknown command\r\n');
					}
				}
			});
		});

		server.listen(0, '127.0.0.1', () => {
			const address = server.address() as net.AddressInfo;
			resolve({
				port: address.port,
				commands,
				get data() {
					return capturedData;
				},
				close: () =>
					new Promise<void>((res, rej) =>
						server.close((err) => (err ? rej(err) : res())),
					),
			});
		});
	});
}

describe('MailService', () => {
	const originalEnv = process.env;
	let service: MailService;

	beforeEach(() => {
		process.env = { ...originalEnv };
		delete process.env.MAIL_PROVIDER;
		delete process.env.SMTP_HOST;
		delete process.env.SMTP_PORT;
		delete process.env.SMTP_SECURE;
		delete process.env.SMTP_STARTTLS;
		delete process.env.SMTP_USER;
		delete process.env.SMTP_PASS;
		delete process.env.RESEND_API_KEY;
		delete process.env.MAIL_FROM;
		delete process.env.APP_WEB_URL;
		delete process.env.NODE_ENV;
		service = new MailService();
	});

	afterEach(() => {
		process.env = originalEnv;
		jest.restoreAllMocks();
	});

	it('rejects unsupported MAIL_PROVIDER values', async () => {
		process.env.MAIL_PROVIDER = 'sendgrid';

		await expect(
			service.sendMail({
				to: 'user@cucsur.udg.mx',
				subject: 'Test',
				text: 'Body',
			}),
		).rejects.toThrow(/Unsupported MAIL_PROVIDER/);
	});

	it('skips sending in non-production when SMTP_HOST is unset', async () => {
		await expect(
			service.sendMail({
				to: 'user@cucsur.udg.mx',
				subject: 'Test',
				text: 'Body',
			}),
		).resolves.toBeUndefined();
	});

	it('throws in production when SMTP_HOST is unset', async () => {
		process.env.NODE_ENV = 'production';

		await expect(
			service.sendMail({
				to: 'user@cucsur.udg.mx',
				subject: 'Test',
				text: 'Body',
			}),
		).rejects.toThrow(/SMTP_HOST/);
	});

	it('sends plain SMTP mail with optional AUTH PLAIN against a mock server', async () => {
		const mock = await startMockSmtpServer({ acceptAuth: true });
		try {
			process.env.SMTP_HOST = '127.0.0.1';
			process.env.SMTP_PORT = String(mock.port);
			process.env.SMTP_STARTTLS = 'false';
			process.env.SMTP_USER = 'relay-user';
			process.env.SMTP_PASS = 'relay-pass';
			process.env.MAIL_FROM = 'no-reply@cucsur.udg.mx';

			await service.sendMail({
				to: 'student@alumnos.udg.mx',
				subject: 'Verifica tu correo',
				text: 'Hola mundo',
				html: '<p>Hola mundo</p>',
			});

			const expectedAuth = Buffer.from(
				'\0relay-user\0relay-pass',
				'utf8',
			).toString('base64');
			expect(mock.commands).toContain(`AUTH PLAIN ${expectedAuth}`);
			expect(mock.commands).toContain(
				'MAIL FROM:<no-reply@cucsur.udg.mx>',
			);
			expect(mock.commands).toContain(
				'RCPT TO:<student@alumnos.udg.mx>',
			);
			expect(mock.data).toContain('Subject: Verifica tu correo');
			expect(mock.data).toContain('multipart/alternative');
			expect(mock.data).toContain('Content-Type: text/plain; charset=utf-8');
			expect(mock.data).toContain('Content-Type: text/html; charset=utf-8');
			expect(mock.data).toContain('Hola mundo');
			expect(mock.data).toContain('<p>Hola mundo</p>');
		} finally {
			await mock.close();
		}
	});

	it('fails when SMTP_STARTTLS is required but server rejects STARTTLS', async () => {
		const mock = await startMockSmtpServer({ acceptStartTls: false });
		try {
			process.env.SMTP_HOST = '127.0.0.1';
			process.env.SMTP_PORT = String(mock.port);
			process.env.SMTP_STARTTLS = 'true';

			await expect(
				service.sendMail({
					to: 'student@alumnos.udg.mx',
					subject: 'Test',
					text: 'Body',
				}),
			).rejects.toThrow(/STARTTLS/);
		} finally {
			await mock.close();
		}
	});

	it('rejects partial SMTP authentication configuration', async () => {
		process.env.SMTP_HOST = '127.0.0.1';
		process.env.SMTP_USER = 'relay-user';

		await expect(
			service.sendMail({
				to: 'user@cucsur.udg.mx',
				subject: 'Test',
				text: 'Body',
			}),
		).rejects.toThrow(/SMTP_USER and SMTP_PASS/);
	});

	it('sends mail via Resend API when MAIL_PROVIDER=resend', async () => {
		process.env.MAIL_PROVIDER = 'resend';
		process.env.RESEND_API_KEY = 're_test_key';
		process.env.MAIL_FROM = 'no-reply@notify.cucsur.udg.mx';
		process.env.APP_WEB_URL = 'https://mantenimiento.cucsur.udg.mx/';

		const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
			ok: true,
			status: 200,
			statusText: 'OK',
			text: async () => '{"id":"msg_123"}',
		} as Response);

		await service.sendVerificationEmail('user@cucsur.udg.mx', 'tok+1/2');

		expect(fetchSpy).toHaveBeenCalledWith(
			'https://api.resend.com/emails',
			expect.objectContaining({
				method: 'POST',
				headers: {
					Authorization: 'Bearer re_test_key',
					'Content-Type': 'application/json',
				},
			}),
		);
		const callInit = fetchSpy.mock.calls[0][1] as RequestInit;
		const parsedBody = JSON.parse(String(callInit.body)) as {
			from: string;
			to: string[];
			subject: string;
			text: string;
			html?: string;
		};
		expect(parsedBody.from).toBe('no-reply@notify.cucsur.udg.mx');
		expect(parsedBody.to).toEqual(['user@cucsur.udg.mx']);
		expect(parsedBody.text).toContain(
			'https://mantenimiento.cucsur.udg.mx/auth/verify-email?token=tok%2B1%2F2',
		);
		expect(parsedBody.html).toContain('Verificar mi correo');
		expect(parsedBody.html).toContain(
			'https://mantenimiento.cucsur.udg.mx/mail-logo.png',
		);
		expect(parsedBody.html).toContain(
			'https://mantenimiento.cucsur.udg.mx/default-avatar.png',
		);
		expect(parsedBody.html).toContain(
			'href="https://mantenimiento.cucsur.udg.mx/auth/verify-email?token=tok%2B1%2F2"',
		);
	});

	it('throws on non-2xx Resend API response', async () => {
		process.env.MAIL_PROVIDER = 'resend';
		process.env.RESEND_API_KEY = 're_test_key';

		jest.spyOn(global, 'fetch').mockResolvedValue({
			ok: false,
			status: 422,
			statusText: 'Unprocessable Entity',
			text: async () => 'Invalid from domain',
		} as Response);

		await expect(
			service.sendMail({
				to: 'user@cucsur.udg.mx',
				subject: 'Test',
				text: 'Body',
			}),
		).rejects.toThrow(/Resend API error \(422\)/);
	});

	it('throws in production when MAIL_PROVIDER=resend and RESEND_API_KEY is missing', async () => {
		process.env.NODE_ENV = 'production';
		process.env.MAIL_PROVIDER = 'resend';

		await expect(
			service.sendMail({
				to: 'user@cucsur.udg.mx',
				subject: 'Test',
				text: 'Body',
			}),
		).rejects.toThrow(/RESEND_API_KEY/);
	});

	it('renders Spanish Neo-Brutalist password reset email with dynamic expiry and encoded token', async () => {
		process.env.MAIL_PROVIDER = 'resend';
		process.env.RESEND_API_KEY = 're_test_key';
		process.env.APP_WEB_URL = 'https://mantenimiento.cucsur.udg.mx/';

		const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
			ok: true,
			status: 200,
			statusText: 'OK',
			text: async () => '{"id":"msg_reset"}',
		} as Response);

		await service.sendPasswordResetEmail(
			'user@cucsur.udg.mx',
			'rst+1/2',
			60,
		);

		let body = JSON.parse(
			String((fetchSpy.mock.calls[0][1] as RequestInit).body),
		) as { subject: string; text: string; html: string };
		expect(body.subject).toBe('Restablece tu contraseña - CUCSur');
		expect(body.text).toContain(
			'https://mantenimiento.cucsur.udg.mx/auth/reset-password?token=rst%2B1%2F2',
		);
		expect(body.text).toContain('1 hora');
		expect(body.html).toContain('Restablecer contraseña');
		expect(body.html).toContain('<strong>1 hora</strong>');
		expect(body.html).toContain(
			'href="https://mantenimiento.cucsur.udg.mx/auth/reset-password?token=rst%2B1%2F2"',
		);
		expect(body.html).toContain(
			'https://mantenimiento.cucsur.udg.mx/mail-logo.png',
		);

		await service.sendPasswordResetEmail(
			'user@cucsur.udg.mx',
			'tok-30',
			30,
		);
		body = JSON.parse(
			String((fetchSpy.mock.calls[1][1] as RequestInit).body),
		) as { subject: string; text: string; html: string };
		expect(body.text).toContain('30 minutos');
		expect(body.html).toContain('<strong>30 minutos</strong>');
	});

	it('renders Spanish Neo-Brutalist password changed security notice', async () => {
		process.env.MAIL_PROVIDER = 'resend';
		process.env.RESEND_API_KEY = 're_test_key';
		process.env.APP_WEB_URL = 'https://mantenimiento.cucsur.udg.mx';

		const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
			ok: true,
			status: 200,
			statusText: 'OK',
			text: async () => '{"id":"msg_notice"}',
		} as Response);

		await service.sendPasswordChangedNotice('user@cucsur.udg.mx');

		const body = JSON.parse(
			String((fetchSpy.mock.calls[0][1] as RequestInit).body),
		) as { to: string[]; subject: string; text: string; html: string };
		expect(body.to).toEqual(['user@cucsur.udg.mx']);
		expect(body.subject).toBe('Tu contraseña fue actualizada - CUCSur');
		expect(body.text).toContain('fueron cerradas');
		expect(body.html).toContain('Tu contraseña fue actualizada');
		expect(body.html).toContain('contacta al administrador');
	});
});
