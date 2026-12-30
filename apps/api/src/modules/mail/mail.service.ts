import { Injectable, Logger } from '@nestjs/common';
import * as net from 'net';
import * as tls from 'tls';

export interface SendMailOptions {
	to: string;
	subject: string;
	text: string;
	html?: string;
}

export type MailProvider = 'smtp' | 'resend';

const RESEND_API_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_SMTP_TIMEOUT_MS = 10_000;
const DEFAULT_RESEND_TIMEOUT_MS = 10_000;

function parseBooleanFlag(value: string | undefined): boolean | undefined {
	if (value === undefined) return undefined;
	const normalized = value.trim().toLowerCase();
	if (normalized === '') return undefined;
	if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
		return true;
	}
	if (normalized === 'false' || normalized === '0' || normalized === 'no') {
		return false;
	}
	return undefined;
}

function cleanHeaderValue(value: string): string {
	return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

interface BrutalistEmailOptions {
	pageTitle: string;
	preheader: string;
	heading: string;
	bodyHtml: string;
	webBaseUrl: string;
	cta?: { label: string; url: string };
	expiryText?: string;
	footnoteHtml?: string;
}

function formatExpiryEs(ttlMinutes: number): string {
	if (ttlMinutes === 60) return '1 hora';
	if (ttlMinutes > 60 && ttlMinutes % 60 === 0) {
		return `${ttlMinutes / 60} horas`;
	}
	return `${ttlMinutes} minutos`;
}

function buildBrutalistEmailHtml(options: BrutalistEmailOptions): string {
	const logoUrl = escapeHtml(`${options.webBaseUrl}/mail-logo.png`);
	const avatarUrl = escapeHtml(`${options.webBaseUrl}/default-avatar.png`);
	const expiryText = options.expiryText ?? '24 horas';
	const ctaBlock = options.cta
		? `<table role="presentation" align="center" cellspacing="0" cellpadding="0" style="margin:0 auto">
<tr><td align="center" bgcolor="#2563eb" style="border:2px solid #09090b;border-radius:12px;box-shadow:2px 2px 0 #3f3f46">
<a href="${escapeHtml(options.cta.url)}" style="display:block;padding:10px 24px;color:#fff;font:700 16px/22px Poppins,Arial,sans-serif;text-decoration:none">${escapeHtml(options.cta.label)}</a>
</td></tr>
</table>
<div style="clear:both"></div>
<p style="margin:18px 0 26px;text-align:center;font-size:14px;line-height:21px">El enlace es de un solo uso y vence en <strong>${escapeHtml(expiryText)}</strong>.</p>
<div style="border-top:2px dashed #d4d4d8;padding-top:20px;font-size:14px;line-height:21px;color:#52525b">
<p style="margin:0 0 6px">Si el botón no funciona, copia este enlace y pégalo en tu navegador.</p>
<a href="${escapeHtml(options.cta.url)}" style="color:#1d4ed8;word-break:break-all;overflow-wrap:anywhere;text-decoration:underline">${escapeHtml(options.cta.url)}</a>
${options.footnoteHtml ? `<p style="margin:18px 0 0">${options.footnoteHtml}</p>` : ''}
</div>`
		: options.footnoteHtml
			? `<div style="border-top:2px dashed #d4d4d8;padding-top:20px;font-size:14px;line-height:21px;color:#52525b">
<p style="margin:0">${options.footnoteHtml}</p>
</div>`
			: '';

	return `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.pageTitle)} · CUCSur</title>
</head>
<body style="margin:0;background:#f4f4f5;color:#09090b;font-family:Inter,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(options.preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f5">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;table-layout:fixed;background:#fff;border-radius:24px;box-shadow:0 1px 3px rgba(0,0,0,.10),0 1px 2px rgba(0,0,0,.06)">
<tr><td style="border-bottom:1px solid #e4e4e7;padding:22px 6%">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0">
<tr><td width="66"><img src="${logoUrl}" width="56" height="56" alt="" style="display:block;border-radius:12px;border:0;box-shadow:0 4px 6px -1px rgba(96,165,250,.5),0 2px 4px -2px rgba(96,165,250,.5)"></td>
<td style="font:600 14px/19px Inter,Arial,sans-serif;color:#52525b">
<div style="font:800 26px/31px 'Alan Sans',Arial,sans-serif;letter-spacing:-1px;color:#09090b">CUCSur</div>
Reportes de Mantenimiento
</td><td width="52" align="right"><img src="${avatarUrl}" width="46" height="46" alt="" style="display:block;border:0"></td></tr>
</table>
</td></tr>
<tr><td style="padding:32px 6% 26px;text-align:left;font:16px/25px Inter,Arial,sans-serif;color:#27272a">
<h1 style="margin:0 0 12px;font:800 27px/33px Poppins,Arial,sans-serif;letter-spacing:-1px;color:#09090b">${escapeHtml(options.heading)}</h1>
${options.bodyHtml}
${ctaBlock}
</td></tr>
</table>
<p style="margin:26px 0 0;font:13px/20px Inter,Arial,sans-serif;color:#52525b"><strong>Centro Universitario de la Costa Sur</strong><br>Universidad de Guadalajara</p>
</td></tr>
</table>
</body>
</html>`;
}

function buildVerificationEmailHtml(
	verifyUrl: string,
	webBaseUrl: string,
): string {
	return buildBrutalistEmailHtml({
		pageTitle: 'Verifica tu correo institucional',
		preheader:
			'Activa tu cuenta de Reportes de Mantenimiento. El enlace vence en 24 horas.',
		heading: 'Verifica tu correo institucional',
		bodyHtml:
			'<p style="margin:0 0 24px">Confirma que esta dirección es tuya para activar tu cuenta y dar seguimiento a tus reportes.</p>',
		webBaseUrl,
		cta: { label: 'Verificar mi correo', url: verifyUrl },
		footnoteHtml:
			'Si no creaste esta cuenta, puedes ignorar este mensaje.',
	});
}

@Injectable()
export class MailService {
	private readonly logger = new Logger(MailService.name);

	async sendMail(options: SendMailOptions): Promise<void> {
		const provider = this.resolveProvider();
		const from =
			cleanHeaderValue(
				process.env.MAIL_FROM?.trim() || 'no-reply@cucsur.udg.mx',
			);

		if (provider === 'resend') {
			await this.sendViaResend(from, options);
			return;
		}

		await this.sendViaConfiguredSmtp(from, options);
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
				'Este enlace es de un solo uso y expira en 24 horas.',
				'Si no creaste esta cuenta, puedes ignorar este mensaje.',
			].join('\n'),
			html: buildVerificationEmailHtml(verifyUrl, webBaseUrl),
		});
	}

	async sendEmailChangeVerificationEmail(
		to: string,
		token: string,
	): Promise<void> {
		const webBaseUrl = (
			process.env.APP_WEB_URL?.trim() || 'http://localhost:3000'
		).replace(/\/+$/, '');
		const verifyUrl = `${webBaseUrl}/auth/verify-email-change?token=${encodeURIComponent(token)}`;

		await this.sendMail({
			to,
			subject: 'Confirma el cambio de tu correo - CUCSur',
			text: [
				'Hola,',
				'',
				'Recibimos una solicitud para cambiar el correo de tu cuenta en Reportes de Mantenimiento de CUCSur a esta dirección.',
				'Para confirmar el cambio, abre el siguiente enlace:',
				verifyUrl,
				'',
				'Este enlace es de un solo uso y expira en 24 horas.',
				'Si no solicitaste este cambio, ignora este mensaje; tu correo actual no se modificará.',
			].join('\n'),
			html: buildBrutalistEmailHtml({
				pageTitle: 'Confirma el cambio de tu correo',
				preheader:
					'Confirma esta nueva dirección para actualizar tu cuenta. El enlace vence en 24 horas.',
				heading: 'Confirma tu nuevo correo',
				bodyHtml: `<p style="margin:0 0 24px">Recibimos una solicitud para vincular <strong>${escapeHtml(to)}</strong> a tu cuenta en Reportes de Mantenimiento de CUCSur. Confirma que tienes acceso a esta bandeja para completar el cambio.</p>`,
				webBaseUrl,
				cta: { label: 'Confirmar cambio de correo', url: verifyUrl },
				footnoteHtml:
					'Si no solicitaste este cambio, ignora este mensaje; tu correo actual seguirá activo sin cambios.',
			}),
		});
	}

	async sendEmailChangeRequestedNotice(
		previousEmail: string,
		newEmail: string,
	): Promise<void> {
		const webBaseUrl = (
			process.env.APP_WEB_URL?.trim() || 'http://localhost:3000'
		).replace(/\/+$/, '');

		await this.sendMail({
			to: previousEmail,
			subject: 'Solicitud de cambio de correo - CUCSur',
			text: [
				'Hola,',
				'',
				`Se solicitó cambiar el correo de tu cuenta en Reportes de Mantenimiento de CUCSur de ${previousEmail} a ${newEmail}.`,
				'Tu correo actual seguirá activo hasta que la nueva dirección sea verificada.',
				'Si no realizaste esta solicitud, cancela el cambio desde tu perfil o contacta al administrador de inmediato.',
			].join('\n'),
			html: buildBrutalistEmailHtml({
				pageTitle: 'Solicitud de cambio de correo',
				preheader: `Se solicitó cambiar tu correo a ${newEmail}.`,
				heading: 'Solicitud de cambio de correo',
				bodyHtml: `<p style="margin:0 0 14px">Se registró una solicitud para cambiar el correo asociado a tu cuenta:</p>
<div style="margin:0 0 18px;padding:12px 14px;border:2px solid #09090b;border-radius:12px;background:#f4f4f5;font-size:14px;line-height:22px">
<div><strong>Correo actual:</strong> ${escapeHtml(previousEmail)}</div>
<div><strong>Nuevo correo:</strong> ${escapeHtml(newEmail)}</div>
</div>
<p style="margin:0 0 24px">Tu correo actual seguirá activo hasta que la nueva dirección sea verificada.</p>`,
				webBaseUrl,
				footnoteHtml:
					'Si no realizaste esta solicitud, cancela el cambio desde tu perfil o contacta al administrador de inmediato.',
			}),
		});
	}

	async sendEmailChangeCompletedNotice(
		previousEmail: string,
		newEmail: string,
	): Promise<void> {
		const webBaseUrl = (
			process.env.APP_WEB_URL?.trim() || 'http://localhost:3000'
		).replace(/\/+$/, '');

		await this.sendMail({
			to: previousEmail,
			subject: 'Tu correo fue actualizado - CUCSur',
			text: [
				'Hola,',
				'',
				`El correo de tu cuenta en Reportes de Mantenimiento de CUCSur fue actualizado de ${previousEmail} a ${newEmail}.`,
				'Si no autorizaste este cambio, contacta al administrador de inmediato.',
			].join('\n'),
			html: buildBrutalistEmailHtml({
				pageTitle: 'Tu correo fue actualizado',
				preheader: `Tu cuenta ahora usa ${newEmail}.`,
				heading: 'Tu correo fue actualizado',
				bodyHtml: `<p style="margin:0 0 14px">El cambio de correo de tu cuenta se completó correctamente:</p>
<div style="margin:0 0 24px;padding:12px 14px;border:2px solid #09090b;border-radius:12px;background:#f4f4f5;font-size:14px;line-height:22px">
<div><strong>Correo anterior:</strong> ${escapeHtml(previousEmail)}</div>
<div><strong>Nuevo correo activo:</strong> ${escapeHtml(newEmail)}</div>
</div>`,
				webBaseUrl,
				footnoteHtml:
					'Si no autorizaste este cambio, contacta al administrador de inmediato.',
			}),
		});
	}

	async sendPasswordResetEmail(
		to: string,
		token: string,
		ttlMinutes = 60,
	): Promise<void> {
		const webBaseUrl = (
			process.env.APP_WEB_URL?.trim() || 'http://localhost:3000'
		).replace(/\/+$/, '');
		const resetUrl = `${webBaseUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;
		const expiryText = formatExpiryEs(ttlMinutes);

		await this.sendMail({
			to,
			subject: 'Restablece tu contraseña - CUCSur',
			text: [
				'Hola,',
				'',
				'Recibimos una solicitud para restablecer la contraseña de tu cuenta en el sistema de mantenimiento de CUCSur.',
				'Para elegir una nueva contraseña, abre el siguiente enlace:',
				resetUrl,
				'',
				`Este enlace es de un solo uso y expira en ${expiryText}.`,
				'Si no solicitaste este cambio, puedes ignorar este mensaje; tu contraseña actual seguirá siendo válida.',
			].join('\n'),
			html: buildBrutalistEmailHtml({
				pageTitle: 'Restablece tu contraseña',
				preheader: `Crea una nueva contraseña para tu cuenta. El enlace vence en ${expiryText}.`,
				heading: 'Restablece tu contraseña',
				bodyHtml:
					'<p style="margin:0 0 24px">Recibimos una solicitud para restablecer la contraseña de tu cuenta en Reportes de Mantenimiento de CUCSur. Haz clic en el botón para crear una nueva contraseña.</p>',
				webBaseUrl,
				cta: { label: 'Restablecer contraseña', url: resetUrl },
				expiryText,
				footnoteHtml:
					'Si no solicitaste restablecer tu contraseña, ignora este mensaje; tu contraseña actual seguirá siendo válida y no se realizará ningún cambio.',
			}),
		});
	}

	async sendPasswordChangedNotice(to: string): Promise<void> {
		const webBaseUrl = (
			process.env.APP_WEB_URL?.trim() || 'http://localhost:3000'
		).replace(/\/+$/, '');

		await this.sendMail({
			to,
			subject: 'Tu contraseña fue actualizada - CUCSur',
			text: [
				'Hola,',
				'',
				'La contraseña de tu cuenta en Reportes de Mantenimiento de CUCSur fue actualizada correctamente.',
				'Por seguridad, tus sesiones activas en otros dispositivos fueron cerradas.',
				'Si no autorizaste este cambio, contacta al administrador de inmediato.',
			].join('\n'),
			html: buildBrutalistEmailHtml({
				pageTitle: 'Tu contraseña fue actualizada',
				preheader:
					'La contraseña de tu cuenta en Reportes de Mantenimiento fue actualizada.',
				heading: 'Tu contraseña fue actualizada',
				bodyHtml:
					'<p style="margin:0 0 14px">Te confirmamos que la contraseña de tu cuenta en Reportes de Mantenimiento de CUCSur fue restablecida correctamente.</p><p style="margin:0 0 24px">Por tu seguridad, todas las sesiones activas anteriores fueron cerradas y deberás iniciar sesión nuevamente con tu nueva contraseña.</p>',
				webBaseUrl,
				footnoteHtml:
					'Si no autorizaste este cambio, contacta al administrador de inmediato.',
			}),
		});
	}

	private resolveProvider(): MailProvider {
		const raw = process.env.MAIL_PROVIDER?.trim().toLowerCase();
		if (!raw || raw === 'smtp') return 'smtp';
		if (raw === 'resend') return 'resend';
		throw new Error(
			`Unsupported MAIL_PROVIDER "${process.env.MAIL_PROVIDER}". Expected "smtp" or "resend".`,
		);
	}

	private async sendViaResend(
		from: string,
		options: SendMailOptions,
	): Promise<void> {
		const apiKey = process.env.RESEND_API_KEY?.trim();
		const isProduction = process.env.NODE_ENV === 'production';

		if (!apiKey) {
			if (isProduction) {
				throw new Error(
					'RESEND_API_KEY must be configured when MAIL_PROVIDER=resend in production.',
				);
			}
			this.logger.warn(
				`RESEND_API_KEY is not configured; skipping email to ${options.to} (${options.subject}).`,
			);
			return;
		}

		const safeTo = cleanHeaderValue(options.to);
		const safeSubject = cleanHeaderValue(options.subject);

		const payload: {
			from: string;
			to: string[];
			subject: string;
			text: string;
			html?: string;
		} = {
			from,
			to: [safeTo],
			subject: safeSubject,
			text: options.text,
		};
		if (options.html) {
			payload.html = options.html;
		}

		const response = await fetch(RESEND_API_ENDPOINT, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(payload),
			signal: AbortSignal.timeout(DEFAULT_RESEND_TIMEOUT_MS),
		});

		if (!response.ok) {
			const errorBody = await response.text().catch(() => '');
			throw new Error(
				`Resend API error (${response.status}): ${errorBody || response.statusText}`,
			);
		}
	}

	private async sendViaConfiguredSmtp(
		from: string,
		options: SendMailOptions,
	): Promise<void> {
		const host = process.env.SMTP_HOST?.trim();
		const port = Number(process.env.SMTP_PORT || '1025');
		const isProduction = process.env.NODE_ENV === 'production';

		if (!host) {
			if (isProduction) {
				throw new Error(
					'SMTP_HOST must be configured when MAIL_PROVIDER=smtp in production.',
				);
			}
			this.logger.warn(
				`SMTP_HOST is not configured; skipping email to ${options.to} (${options.subject}).`,
			);
			return;
		}

		const secureFlag = parseBooleanFlag(process.env.SMTP_SECURE);
		const secure = secureFlag ?? port === 465;

		const startTlsFlag = parseBooleanFlag(process.env.SMTP_STARTTLS);
		const startTls = !secure && (startTlsFlag ?? isProduction);

		const rejectUnauthorized =
			parseBooleanFlag(process.env.SMTP_TLS_REJECT_UNAUTHORIZED) ?? true;

		const user = process.env.SMTP_USER?.trim() || undefined;
		const pass = process.env.SMTP_PASS ?? undefined;
		if ((user && !pass) || (!user && pass)) {
			throw new Error(
				'SMTP_USER and SMTP_PASS must both be set when using SMTP authentication.',
			);
		}

		const ehloHost = cleanHeaderValue(
			process.env.SMTP_EHLO_HOST?.trim() || 'localhost',
		);

		await this.sendViaSmtp({
			host,
			port,
			from,
			ehloHost,
			secure,
			startTls,
			rejectUnauthorized,
			user,
			pass,
			options,
		});
	}

	private sendViaSmtp(config: {
		host: string;
		port: number;
		from: string;
		ehloHost: string;
		secure: boolean;
		startTls: boolean;
		rejectUnauthorized: boolean;
		user?: string;
		pass?: string;
		options: SendMailOptions;
	}): Promise<void> {
		const safeFrom = cleanHeaderValue(config.from);
		const safeTo = cleanHeaderValue(config.options.to);
		const safeSubject = cleanHeaderValue(config.options.subject);
		const dotStuff = (content: string) =>
			content.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');

		const headers = [
			`From: <${safeFrom}>`,
			`To: <${safeTo}>`,
			`Subject: ${safeSubject}`,
			'MIME-Version: 1.0',
		];

		const message = config.options.html
			? (() => {
					const boundary = `cucsur-${Date.now()}-${Math.random().toString(16).slice(2)}`;
					return [
						...headers,
						`Content-Type: multipart/alternative; boundary="${boundary}"`,
						'',
						`--${boundary}`,
						'Content-Type: text/plain; charset=utf-8',
						'Content-Transfer-Encoding: 8bit',
						'',
						dotStuff(config.options.text),
						'',
						`--${boundary}`,
						'Content-Type: text/html; charset=utf-8',
						'Content-Transfer-Encoding: 8bit',
						'',
						dotStuff(config.options.html),
						'',
						`--${boundary}--`,
						'.',
					].join('\r\n');
				})()
			: [
					...headers,
					'Content-Type: text/plain; charset=utf-8',
					'',
					dotStuff(config.options.text),
					'.',
				].join('\r\n');

		return new Promise((resolve, reject) => {
			let settled = false;
			let activeSocket: net.Socket | tls.TLSSocket = config.secure
				? tls.connect({
						host: config.host,
						port: config.port,
						servername: config.host,
						rejectUnauthorized: config.rejectUnauthorized,
					})
				: net.createConnection({
						host: config.host,
						port: config.port,
					});

			let buffer = '';

			const fail = (err: Error) => {
				if (!settled) {
					settled = true;
					activeSocket.destroy();
					reject(err);
				}
			};

			const finish = () => {
				if (!settled) {
					settled = true;
					activeSocket.end();
					resolve();
				}
			};

			const readResponse = (): Promise<{ code: number; line: string }> =>
				new Promise((res, rej) => {
					const processBuffer = (): boolean => {
						const lines = buffer.split(/\r?\n/);
						buffer = lines.pop() ?? '';
						for (const line of lines) {
							if (!line || line.length < 3) continue;
							if (line.length >= 4 && line[3] === '-') continue;
							const code = Number(line.slice(0, 3));
							cleanup();
							res({ code, line });
							return true;
						}
						return false;
					};

					const onData = (chunk: Buffer) => {
						buffer += chunk.toString('utf8');
						processBuffer();
					};
					const onError = (err: Error) => {
						cleanup();
						rej(err);
					};
					const onClose = () => {
						cleanup();
						rej(new Error('SMTP connection closed unexpectedly'));
					};
					const onTimeout = () => {
						cleanup();
						rej(new Error('SMTP timeout'));
					};

					const cleanup = () => {
						activeSocket.off('data', onData);
						activeSocket.off('error', onError);
						activeSocket.off('close', onClose);
						activeSocket.off('timeout', onTimeout);
					};

					if (processBuffer()) return;

					activeSocket.on('data', onData);
					activeSocket.once('error', onError);
					activeSocket.once('close', onClose);
					activeSocket.once('timeout', onTimeout);
				});

			const sendCommand = async (
				command: string,
				expectedCodes: number[],
				step: string,
			): Promise<void> => {
				activeSocket.write(`${command}\r\n`);
				const { code, line } = await readResponse();
				if (!expectedCodes.includes(code)) {
					throw new Error(
						`SMTP unexpected response at ${step}: ${line}`,
					);
				}
			};

			const upgradeToTls = (): Promise<void> =>
				new Promise((res, rej) => {
					const tlsSocket = tls.connect({
						socket: activeSocket,
						servername: config.host,
						rejectUnauthorized: config.rejectUnauthorized,
					});
					buffer = '';
					const onSecure = () => {
						tlsSocket.off('error', onError);
						activeSocket = tlsSocket;
						activeSocket.setTimeout(DEFAULT_SMTP_TIMEOUT_MS);
						activeSocket.on('error', fail);
						res();
					};
					const onError = (err: Error) => {
						tlsSocket.off('secureConnect', onSecure);
						rej(err);
					};
					tlsSocket.once('secureConnect', onSecure);
					tlsSocket.once('error', onError);
				});

			activeSocket.setTimeout(DEFAULT_SMTP_TIMEOUT_MS);
			activeSocket.on('error', fail);

			void (async () => {
				try {
					const greeting = await readResponse();
					if (greeting.code !== 220) {
						throw new Error(
							`SMTP unexpected greeting: ${greeting.line}`,
						);
					}

					await sendCommand(
						`EHLO ${config.ehloHost}`,
						[250],
						'EHLO',
					);

					if (config.startTls) {
						await sendCommand('STARTTLS', [220], 'STARTTLS');
						await upgradeToTls();
						await sendCommand(
							`EHLO ${config.ehloHost}`,
							[250],
							'EHLO after STARTTLS',
						);
					}

					if (config.user && config.pass) {
						const authToken = Buffer.from(
							`\0${config.user}\0${config.pass}`,
							'utf8',
						).toString('base64');
						await sendCommand(
							`AUTH PLAIN ${authToken}`,
							[235],
							'AUTH PLAIN',
						);
					}

					await sendCommand(
						`MAIL FROM:<${safeFrom}>`,
						[250],
						'MAIL FROM',
					);
					await sendCommand(
						`RCPT TO:<${safeTo}>`,
						[250, 251],
						'RCPT TO',
					);
					await sendCommand('DATA', [354], 'DATA');
					await sendCommand(message, [250], 'DATA body');
					await sendCommand('QUIT', [221], 'QUIT');
					finish();
				} catch (err) {
					fail(err instanceof Error ? err : new Error(String(err)));
				}
			})();
		});
	}
}
