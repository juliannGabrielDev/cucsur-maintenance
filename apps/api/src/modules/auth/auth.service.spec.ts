jest.mock('jose', () => ({
	SignJWT: jest.fn(),
	jwtVerify: jest.fn(),
}));

jest.mock('@nestjs/schedule', () => ({
	Cron: () => () => {},
}));

import {
	BadRequestException,
	UnauthorizedException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import * as bcrypt from 'bcrypt';
import { AccessCodeRole, Role } from '@prisma/client';
import { AuthService } from './auth.service';
import type { PrismaService } from '@/prisma/prisma.service';
import type { MailService } from '../mail/mail.service';

describe('AuthService (CUCSUR-AUTH-009 email verification)', () => {
	const createHarness = () => {
		const tx = {
			user: {
				create: jest.fn(),
				update: jest.fn(),
			},
			emailVerificationToken: {
				findUnique: jest.fn(),
				create: jest.fn(),
				updateMany: jest.fn(),
			},
			passwordResetToken: {
				create: jest.fn(),
				updateMany: jest.fn(),
			},
			accessCode: {
				findUnique: jest.fn(),
				updateMany: jest.fn(),
				update: jest.fn(),
			},
			department: {
				findUnique: jest.fn(),
				update: jest.fn(),
			},
		};

		const prisma = {
			user: {
				findUnique: jest.fn(),
			},
			passwordResetToken: {
				findUnique: jest.fn(),
			},
			department: {
				findUnique: jest.fn(),
			},
			$transaction: jest.fn((cb: (client: typeof tx) => unknown) =>
				cb(tx),
			),
		} as unknown as PrismaService;

		const mailService = {
			sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
			sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
			sendPasswordChangedNotice: jest.fn().mockResolvedValue(undefined),
		} as unknown as MailService;

		const service = new AuthService(prisma, mailService);
		return { service, prisma, tx, mailService };
	};

	it('rejects login when email is not verified', async () => {
		const { service, prisma } = createHarness();
		const hashedPassword = await bcrypt.hash('secret123', 10);

		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'user-1',
			email: 'alumno@alumnos.udg.mx',
			name: 'Alumno',
			role: Role.MEMBER,
			isActive: true,
			emailVerifiedAt: null,
			password: hashedPassword,
			department: null,
			headedDepartments: [],
		});

		await expect(
			service.login({
				email: 'Alumno@alumnos.udg.mx',
				password: 'secret123',
			}),
		).rejects.toBeInstanceOf(UnauthorizedException);
	});

	it('creates unverified member with hashed token and sends verification email', async () => {
		const { service, prisma, tx, mailService } = createHarness();
		(prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
		tx.user.create.mockResolvedValue({ id: 'user-2' });
		tx.emailVerificationToken.create.mockResolvedValue({ id: 'tok-1' });

		const result = await service.register({
			name: 'Ana',
			email: 'Ana@cucsur.udg.mx',
			password: 'password123',
		});

		expect(result).toEqual({ success: true });
		expect(tx.user.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					email: 'ana@cucsur.udg.mx',
					role: Role.MEMBER,
					emailVerifiedAt: null,
				}),
			}),
		);

		expect(mailService.sendVerificationEmail).toHaveBeenCalledTimes(1);
		const [sentTo, rawToken] = (
			mailService.sendVerificationEmail as jest.Mock
		).mock.calls[0] as [string, string];
		expect(sentTo).toBe('ana@cucsur.udg.mx');

		const expectedHash = createHash('sha256')
			.update(rawToken)
			.digest('hex');
		expect(tx.emailVerificationToken.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				userId: 'user-2',
				tokenHash: expectedHash,
			}),
		});
	});

	it('defers access code consumption and head assignment until verification', async () => {
		const { service, prisma, tx, mailService } = createHarness();
		(prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
		tx.accessCode.findUnique.mockResolvedValue({
			id: 'code-1',
			code: 'HEAD-CODE',
			role: AccessCodeRole.DEPARTMENT_HEAD,
			departmentId: 'dept-1',
			maxUses: 1,
			currentUses: 0,
			expiresAt: new Date(Date.now() + 3600_000),
		});
		tx.user.create.mockResolvedValue({ id: 'head-new' });
		tx.emailVerificationToken.create.mockResolvedValue({ id: 'tok-2' });

		await service.register({
			name: 'Jefe Nuevo',
			email: 'jefe@cucsur.udg.mx',
			password: 'password123',
			accessCode: 'HEAD-CODE',
		});

		expect(tx.accessCode.update).not.toHaveBeenCalled();
		expect(tx.accessCode.updateMany).not.toHaveBeenCalled();
		expect(tx.department.update).not.toHaveBeenCalled();
		expect(mailService.sendVerificationEmail).toHaveBeenCalledTimes(1);
	});

	it('denies expired and replayed verification tokens', async () => {
		const { service, tx } = createHarness();

		tx.emailVerificationToken.findUnique.mockResolvedValueOnce({
			id: 'tok-expired',
			usedAt: null,
			expiresAt: new Date(Date.now() - 1000),
			user: { id: 'u1', emailVerifiedAt: null, accessCodeId: null },
		});
		await expect(service.verifyEmail('expired-token')).rejects.toThrow(
			BadRequestException,
		);

		tx.emailVerificationToken.findUnique.mockResolvedValueOnce({
			id: 'tok-used',
			usedAt: new Date(),
			expiresAt: new Date(Date.now() + 3600_000),
			user: { id: 'u1', emailVerifiedAt: null, accessCodeId: null },
		});
		await expect(service.verifyEmail('replayed-token')).rejects.toThrow(
			BadRequestException,
		);
	});

	it('rejects concurrent access code redemption when atomic increment returns 0', async () => {
		const { service, tx } = createHarness();

		tx.emailVerificationToken.findUnique.mockResolvedValue({
			id: 'tok-race',
			usedAt: null,
			expiresAt: new Date(Date.now() + 3600_000),
			user: {
				id: 'head-race',
				role: Role.DEPARTMENT_HEAD,
				departmentId: 'dept-1',
				accessCodeId: 'code-1',
				emailVerifiedAt: null,
			},
		});
		tx.emailVerificationToken.updateMany.mockResolvedValue({ count: 1 });
		tx.accessCode.findUnique.mockResolvedValue({
			id: 'code-1',
			maxUses: 1,
			currentUses: 0,
			expiresAt: new Date(Date.now() + 3600_000),
		});
		tx.accessCode.updateMany.mockResolvedValue({ count: 0 });

		await expect(service.verifyEmail('race-token')).rejects.toThrow(
			BadRequestException,
		);
		expect(tx.department.update).not.toHaveBeenCalled();
		expect(tx.user.update).not.toHaveBeenCalled();
	});

	it('returns success on resendVerification without leaking unknown emails', async () => {
		const { service, prisma, mailService } = createHarness();
		(prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

		const result = await service.resendVerification('missing@cucsur.udg.mx');
		expect(result).toEqual({ success: true });
		expect(mailService.sendVerificationEmail).not.toHaveBeenCalled();
	});
});

describe('AuthService (CUCSUR-AUTH-045 password recovery)', () => {
	const createHarness = () => {
		const tx = {
			user: {
				findUnique: jest.fn(),
				update: jest.fn(),
			},
			passwordResetToken: {
				findFirst: jest.fn().mockResolvedValue(null),
				create: jest.fn(),
				updateMany: jest.fn(),
			},
		};

		const prisma = {
			user: {
				findUnique: jest.fn(),
			},
			passwordResetToken: {
				findUnique: jest.fn(),
				deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
			},
			$transaction: jest.fn((cb: (client: typeof tx) => unknown) =>
				cb(tx),
			),
		} as unknown as PrismaService;

		const mailService = {
			sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
			sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
			sendPasswordChangedNotice: jest.fn().mockResolvedValue(undefined),
		} as unknown as MailService;

		const service = new AuthService(prisma, mailService);
		return { service, prisma, tx, mailService };
	};

	const genericMessage =
		'Si el correo está registrado y activo, recibirás un enlace para restablecer tu contraseña.';

	it('returns identical generic success without issuing tokens for unknown, unverified, or inactive accounts', async () => {
		const { service, prisma, tx, mailService } = createHarness();

		(prisma.user.findUnique as jest.Mock)
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce({
				id: 'u-unverified',
				email: 'unverified@cucsur.udg.mx',
				isActive: true,
				emailVerifiedAt: null,
			})
			.mockResolvedValueOnce({
				id: 'u-inactive',
				email: 'inactive@cucsur.udg.mx',
				isActive: false,
				emailVerifiedAt: new Date(),
			});

		for (const email of [
			'missing@cucsur.udg.mx',
			'unverified@cucsur.udg.mx',
			'inactive@cucsur.udg.mx',
		]) {
			await expect(service.forgotPassword(email)).resolves.toEqual({
				success: true,
				message: genericMessage,
			});
		}

		expect(tx.passwordResetToken.create).not.toHaveBeenCalled();
		expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
	});

	it('invalidates prior unused tokens, stores SHA-256 hash only, and sends reset email', async () => {
		const { service, prisma, tx, mailService } = createHarness();
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u-active',
			email: 'docente@academicos.udg.mx',
			isActive: true,
			emailVerifiedAt: new Date(),
		});
		tx.passwordResetToken.updateMany.mockResolvedValue({ count: 1 });
		tx.passwordResetToken.create.mockResolvedValue({ id: 'prt-1' });

		const result = await service.forgotPassword(
			' Docente@ACADEMICOS.udg.mx ',
		);

		expect(result).toEqual({ success: true, message: genericMessage });
		expect(tx.passwordResetToken.updateMany).toHaveBeenCalledWith({
			where: { userId: 'u-active', usedAt: null },
			data: { usedAt: expect.any(Date) },
		});
		expect(mailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
		const [sentTo, rawToken, ttlMinutes] = (
			mailService.sendPasswordResetEmail as jest.Mock
		).mock.calls[0] as [string, string, number];
		expect(sentTo).toBe('docente@academicos.udg.mx');
		expect(ttlMinutes).toBe(60);

		const expectedHash = createHash('sha256')
			.update(rawToken)
			.digest('hex');
		expect(tx.passwordResetToken.create).toHaveBeenCalledWith({
			data: expect.objectContaining({
				userId: 'u-active',
				tokenHash: expectedHash,
				expiresAt: expect.any(Date),
			}),
		});
		expect(expectedHash).not.toBe(rawToken);
	});

	it('keeps forgotPassword non-enumerating when mail delivery fails', async () => {
		const { service, prisma, tx, mailService } = createHarness();
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u-mail-fail',
			email: 'user@cucsur.udg.mx',
			isActive: true,
			emailVerifiedAt: new Date(),
		});
		tx.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
		tx.passwordResetToken.create.mockResolvedValue({ id: 'prt-2' });
		(mailService.sendPasswordResetEmail as jest.Mock).mockRejectedValue(
			new Error('SMTP unreachable'),
		);

		await expect(
			service.forgotPassword('user@cucsur.udg.mx'),
		).resolves.toEqual({
			success: true,
			message: genericMessage,
		});
	});

	it('rejects invalid, used, expired, inactive-user, and unverified-user reset tokens', async () => {
		const { service, prisma, tx } = createHarness();

		(prisma.passwordResetToken.findUnique as jest.Mock)
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce({
				id: 'prt-used',
				userId: 'u1',
				usedAt: new Date(),
				expiresAt: new Date(Date.now() + 60_000),
				user: {
					id: 'u1',
					email: 'u1@cucsur.udg.mx',
					isActive: true,
					emailVerifiedAt: new Date(),
				},
			})
			.mockResolvedValueOnce({
				id: 'prt-exp',
				userId: 'u1',
				usedAt: null,
				expiresAt: new Date(Date.now() - 1_000),
				user: {
					id: 'u1',
					email: 'u1@cucsur.udg.mx',
					isActive: true,
					emailVerifiedAt: new Date(),
				},
			})
			.mockResolvedValueOnce({
				id: 'prt-inactive',
				userId: 'u1',
				usedAt: null,
				expiresAt: new Date(Date.now() + 60_000),
				user: {
					id: 'u1',
					email: 'u1@cucsur.udg.mx',
					isActive: false,
					emailVerifiedAt: new Date(),
				},
			})
			.mockResolvedValueOnce({
				id: 'prt-unverified',
				userId: 'u1',
				usedAt: null,
				expiresAt: new Date(Date.now() + 60_000),
				user: {
					id: 'u1',
					email: 'u1@cucsur.udg.mx',
					isActive: true,
					emailVerifiedAt: null,
				},
			});

		for (const token of [
			'missing',
			'used',
			'expired',
			'inactive',
			'unverified',
		]) {
			await expect(
				service.resetPassword(token, 'NewPass123!'),
			).rejects.toBeInstanceOf(BadRequestException);
		}
		expect(tx.user.update).not.toHaveBeenCalled();
	});

	it('rejects concurrent resetPassword replay when atomic consume returns 0', async () => {
		const { service, prisma, tx } = createHarness();
		(prisma.passwordResetToken.findUnique as jest.Mock).mockResolvedValue({
			id: 'prt-race',
			userId: 'u1',
			usedAt: null,
			expiresAt: new Date(Date.now() + 60_000),
			user: {
				id: 'u1',
				email: 'u1@cucsur.udg.mx',
				isActive: true,
				emailVerifiedAt: new Date(),
			},
		});
		tx.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });

		await expect(
			service.resetPassword('race-token', 'NewPass123!'),
		).rejects.toBeInstanceOf(BadRequestException);
		expect(tx.user.update).not.toHaveBeenCalled();
	});

	it('resets password atomically, increments tokenVersion, revokes sibling tokens, and sends best-effort notice', async () => {
		const { service, prisma, tx, mailService } = createHarness();
		(prisma.passwordResetToken.findUnique as jest.Mock).mockResolvedValue({
			id: 'prt-ok',
			userId: 'u-ok',
			usedAt: null,
			expiresAt: new Date(Date.now() + 60_000),
			user: {
				id: 'u-ok',
				email: 'ok@cucsur.udg.mx',
				isActive: true,
				emailVerifiedAt: new Date(),
			},
		});
		tx.passwordResetToken.updateMany
			.mockResolvedValueOnce({ count: 1 })
			.mockResolvedValueOnce({ count: 0 });
		tx.user.findUnique.mockResolvedValue({
			id: 'u-ok',
			email: 'ok@cucsur.udg.mx',
			isActive: true,
			emailVerifiedAt: new Date(),
		});
		tx.user.update.mockResolvedValue({ id: 'u-ok' });
		(mailService.sendPasswordChangedNotice as jest.Mock).mockRejectedValue(
			new Error('notice smtp down'),
		);

		const result = await service.resetPassword('valid-token', 'NewPass123!');

		expect(result).toEqual({
			success: true,
			message: 'Tu contraseña ha sido actualizada correctamente.',
		});
		expect(tx.user.update).toHaveBeenCalledTimes(1);
		const updateCall = tx.user.update.mock.calls[0][0] as {
			where: { id: string };
			data: { password: string; tokenVersion: { increment: number } };
		};
		expect(updateCall.where).toEqual({ id: 'u-ok' });
		expect(updateCall.data.tokenVersion).toEqual({ increment: 1 });
		expect(
			await bcrypt.compare('NewPass123!', updateCall.data.password),
		).toBe(true);
		expect(tx.passwordResetToken.updateMany).toHaveBeenNthCalledWith(2, {
			where: { userId: 'u-ok', usedAt: null },
			data: { usedAt: expect.any(Date) },
		});
		expect(mailService.sendPasswordChangedNotice).toHaveBeenCalledWith(
			'ok@cucsur.udg.mx',
		);
	});

	it('skips creating a new token or sending mail during per-email cooldown', async () => {
		const { service, prisma, tx, mailService } = createHarness();
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u-cool',
			email: 'cool@cucsur.udg.mx',
			isActive: true,
			emailVerifiedAt: new Date(),
		});
		tx.passwordResetToken.findFirst.mockResolvedValue({ id: 'prt-recent' });

		const result = await service.forgotPassword('cool@cucsur.udg.mx');

		expect(result).toEqual({ success: true, message: genericMessage });
		expect(tx.passwordResetToken.updateMany).not.toHaveBeenCalled();
		expect(tx.passwordResetToken.create).not.toHaveBeenCalled();
		expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
	});

	it('cleans up used and expired password reset tokens', async () => {
		const { service, prisma } = createHarness();
		const now = new Date('2026-12-30T03:00:00.000Z');
		(prisma.passwordResetToken.deleteMany as jest.Mock).mockResolvedValue({
			count: 4,
		});

		const deleted = await service.cleanupExpiredPasswordResetTokens(now);

		expect(deleted).toBe(4);
		expect(prisma.passwordResetToken.deleteMany).toHaveBeenCalledWith({
			where: {
				OR: [{ usedAt: { not: null } }, { expiresAt: { lte: now } }],
			},
		});
	});
});
