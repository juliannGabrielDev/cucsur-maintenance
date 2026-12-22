import { Injectable, Logger } from '@nestjs/common';
import * as net from 'net';

export interface SendMailOptions {
	to: string;
	subject: string;
	text: string;
}

@Injectable()
export class MailService {
	private readonly logger = new Logger(MailService.name);

	async sendMail(options: SendMailOptions): Promise<void> {
		const host = process.env.SMTP_HOST?.trim();
		const port = Number(process.env.SMTP_PORT || '1025');
		const from = process.env.MAIL_FROM?.trim() || 'no-reply@cucsur.udg.mx';

		if (!host) {
			this.logger.warn(
				`SMTP_HOST is not configured; skipping email to ${options.to} (${options.subject}).`,
			);
			return;
		}

		await this.sendViaSmtp(host, port, from, options);
	}

	async sendVerificationEmail(to: string, token: string): Promise<void> {
		const webBaseUrl = (
			process.env.APP_WEB_URL?.trim() || 'http://localhost:3000'
		).replace(/\/+$/, '');
		const verifyUrl = `${webBaseUrl}/auth/verify-email?token=${encodeURIComponent(token)}`;

		await this.sendMail({
			to,
			subject: 'Verifica tu correo institucional - CUCSur',
			text: [
				'Hola,',
				'',
				'Para activar tu cuenta en el sistema de mantenimiento de CUCSur, verifica tu correo electrónico abriendo el siguiente enlace:',
				verifyUrl,
				'',
				'Si no creaste esta cuenta, puedes ignorar este mensaje.',
			].join('\n'),
		});
	}

	private sendViaSmtp(
		host: string,
		port: number,
		from: string,
		options: SendMailOptions,
	): Promise<void> {
		const clean = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();
		const safeFrom = clean(from);
		const safeTo = clean(options.to);
		const safeSubject = clean(options.subject);
		const body = options.text
			.replace(/\r?\n/g, '\r\n')
			.replace(/^\./gm, '..');

		const message = [
			`From: <${safeFrom}>`,
			`To: <${safeTo}>`,
			`Subject: ${safeSubject}`,
			'MIME-Version: 1.0',
			'Content-Type: text/plain; charset=utf-8',
			'',
			body,
			'.',
		].join('\r\n');

		return new Promise((resolve, reject) => {
			const socket = net.createConnection({ host, port });
			let buffer = '';
			let settled = false;

			const fail = (err: Error) => {
				if (!settled) {
					settled = true;
					socket.destroy();
					reject(err);
				}
			};

			const finish = () => {
				if (!settled) {
					settled = true;
					socket.end();
					resolve();
				}
			};

			socket.setTimeout(5000, () => fail(new Error('SMTP timeout')));
			socket.on('error', fail);

			const steps: Array<{ expect: number; send?: string }> = [
				{ expect: 220, send: 'EHLO localhost\r\n' },
				{ expect: 250, send: `MAIL FROM:<${safeFrom}>\r\n` },
				{ expect: 250, send: `RCPT TO:<${safeTo}>\r\n` },
				{ expect: 250, send: 'DATA\r\n' },
				{ expect: 354, send: `${message}\r\n` },
				{ expect: 250, send: 'QUIT\r\n' },
				{ expect: 221 },
			];
			let stepIndex = 0;

			socket.on('data', (chunk) => {
				buffer += chunk.toString('utf8');
				const lines = buffer.split(/\r?\n/);
				buffer = lines.pop() ?? '';

				for (const line of lines) {
					if (!line || line.length < 3) continue;
					// Wait for final line of multi-line SMTP response (code followed by space)
					if (line.length >= 4 && line[3] === '-') continue;

					const code = Number(line.slice(0, 3));
					const step = steps[stepIndex];
					if (!step) return;

					if (code !== step.expect) {
						fail(
							new Error(
								`SMTP unexpected response at step ${stepIndex}: ${line}`,
							),
						);
						return;
					}

					stepIndex += 1;
					if (step.send) {
						socket.write(step.send);
					} else {
						finish();
					}
				}
			});
		});
	}
}
