jest.mock('jose', () => ({
	SignJWT: jest.fn(),
	jwtVerify: jest.fn(),
}));

jest.mock('@nestjs/schedule', () => ({
	Cron: () => () => {},
}));

import { SignJWT } from 'jose';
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
			refreshToken: {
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
			refreshToken: {
				findUnique: jest.fn(),
				create: jest.fn(),
				updateMany: jest.fn(),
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
		expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
			where: { userId: 'u-ok', revokedAt: null },
			data: { revokedAt: expect.any(Date) },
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

describe('AuthService (CUCSUR-AUTH-047 refresh token rotation)', () => {
	const mockSignJwt = () => {
		const instance = {
			setProtectedHeader: jest.fn().mockReturnThis(),
			setIssuedAt: jest.fn().mockReturnThis(),
			setExpirationTime: jest.fn().mockReturnThis(),
			sign: jest.fn().mockResolvedValue('signed-access-jwt'),
		};
		(SignJWT as jest.Mock).mockImplementation(() => instance);
		return instance;
	};

	const createHarness = () => {
		const tx = {
			user: {
				findUnique: jest.fn(),
				update: jest.fn(),
			},
			refreshToken: {
				findMany: jest.fn().mockResolvedValue([]),
				create: jest.fn(),
				updateMany: jest.fn().mockResolvedValue({ count: 0 }),
			},
		};

		const prisma = {
			user: {
				findUnique: jest.fn(),
			},
			refreshToken: {
				findUnique: jest.fn(),
				findMany: jest.fn().mockResolvedValue([]),
				create: jest.fn(),
				updateMany: jest.fn().mockResolvedValue({ count: 1 }),
				deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
			},
			$transaction: jest.fn((cb: (client: typeof tx) => unknown) =>
				cb(tx),
			),
		} as unknown as PrismaService;

		const mailService = {
			sendVerificationEmail: jest.fn(),
			sendPasswordResetEmail: jest.fn(),
			sendPasswordChangedNotice: jest.fn(),
		} as unknown as MailService;

		const service = new AuthService(prisma, mailService);
		return { service, prisma, tx };
	};

	beforeEach(() => {
		delete process.env.ACCESS_TOKEN_TTL;
		delete process.env.REFRESH_TOKEN_TTL_DAYS;
		delete process.env.MAX_ACTIVE_SESSIONS;
		jest.clearAllMocks();
	});

	it('issues a 15m access token and stores a 30d SHA-256 hashed refresh token on login', async () => {
		const jwtMock = mockSignJwt();
		const { service, prisma, tx } = createHarness();
		const hashedPassword = await bcrypt.hash('secret123', 10);
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u1',
			email: 'member@cucsur.udg.mx',
			name: 'Member One',
			role: Role.MEMBER,
			isActive: true,
			emailVerifiedAt: new Date(),
			password: hashedPassword,
			tokenVersion: 2,
			department: { id: 'd1', name: 'Dept 1' },
			headedDepartments: [],
		});
		tx.refreshToken.create.mockResolvedValue({
			id: 'rt-1',
		});

		const before = Date.now();
		const result = await service.login({
			email: 'member@cucsur.udg.mx',
			password: 'secret123',
			deviceLabel: '  Pixel 8  ',
		});

		expect(jwtMock.setExpirationTime).toHaveBeenCalledWith('15m');
		expect(result.token).toBe('signed-access-jwt');
		expect(typeof result.refreshToken).toBe('string');
		expect(result.refreshToken.length).toBeGreaterThanOrEqual(40);

		const createArgs = tx.refreshToken.create.mock.calls[0][0] as {
			data: {
				userId: string;
				tokenHash: string;
				familyId: string;
				deviceLabel: string | null;
				expiresAt: Date;
			};
		};
		expect(createArgs.data.userId).toBe('u1');
		expect(createArgs.data.deviceLabel).toBe('Pixel 8');
		expect(createArgs.data.tokenHash).toBe(
			createHash('sha256').update(result.refreshToken).digest('hex'),
		);
		expect(createArgs.data.tokenHash).not.toBe(result.refreshToken);
		expect(typeof createArgs.data.familyId).toBe('string');
		const ttlMs = createArgs.data.expiresAt.getTime() - before;
		expect(ttlMs).toBeGreaterThanOrEqual(29 * 86400_000);
		expect(ttlMs).toBeLessThanOrEqual(31 * 86400_000);
	});

	it('rotates refresh token atomically within the same family using fresh user claims', async () => {
		const jwtMock = mockSignJwt();
		const { service, prisma, tx } = createHarness();
		const rawOld = 'old-refresh-token';
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValue({
			id: 'rt-old',
			userId: 'u1',
			familyId: 'fam-1',
			deviceLabel: 'Firefox Linux',
			expiresAt: new Date(Date.now() + 86400_000),
			revokedAt: null,
			replacedById: null,
			user: {
				id: 'u1',
				email: 'old@cucsur.udg.mx',
				name: 'Old Name',
				role: Role.MEMBER,
				isActive: true,
				emailVerifiedAt: new Date(),
				departmentId: null,
				tokenVersion: 0,
			},
		});
		tx.refreshToken.updateMany.mockResolvedValue({ count: 1 });
		tx.user.findUnique.mockResolvedValue({
			id: 'u1',
			email: 'new@cucsur.udg.mx',
			name: 'Updated Name',
			role: Role.MANAGER,
			isActive: true,
			emailVerifiedAt: new Date(),
			departmentId: 'd9',
			tokenVersion: 3,
		});
		tx.refreshToken.create.mockResolvedValue({ id: 'rt-new' });

		const res = await service.refresh(rawOld);

		expect(res.token).toBe('signed-access-jwt');
		expect(res.refreshToken).not.toBe(rawOld);
		expect(SignJWT).toHaveBeenCalledWith({
			id: 'u1',
			email: 'new@cucsur.udg.mx',
			role: Role.MANAGER,
			departmentId: 'd9',
			fullName: 'Updated Name',
			tokenVersion: 3,
		});
		expect(jwtMock.setExpirationTime).toHaveBeenCalledWith('15m');

		const createCall = tx.refreshToken.create.mock.calls[0][0] as {
			data: {
				id: string;
				familyId: string;
				deviceLabel: string | null;
				tokenHash: string;
			};
		};
		const rotateCall = tx.refreshToken.updateMany.mock.calls[0][0] as {
			where: { id: string; revokedAt: null; expiresAt: { gt: Date } };
			data: { revokedAt: Date; replacedById: string };
		};
		expect(rotateCall.where.id).toBe('rt-old');
		expect(rotateCall.data.replacedById).toBe(createCall.data.id);
		expect(createCall.data.familyId).toBe('fam-1');
		expect(createCall.data.deviceLabel).toBe('Firefox Linux');
		expect(createCall.data.tokenHash).toBe(
			createHash('sha256').update(res.refreshToken).digest('hex'),
		);
	});

	it('revokes entire token family when an already-rotated token is replayed', async () => {
		const { service, prisma, tx } = createHarness();
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValue({
			id: 'rt-rotated',
			userId: 'u1',
			familyId: 'fam-compromised',
			expiresAt: new Date(Date.now() + 86400_000),
			revokedAt: new Date(Date.now() - 5_000),
			replacedById: 'rt-child',
			user: {
				id: 'u1',
				email: 'u1@cucsur.udg.mx',
				name: 'User',
				role: Role.MEMBER,
				isActive: true,
				emailVerifiedAt: new Date(),
				departmentId: null,
				tokenVersion: 0,
			},
		});

		await expect(service.refresh('replayed-token')).rejects.toBeInstanceOf(
			UnauthorizedException,
		);
		expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
			where: { familyId: 'fam-compromised', revokedAt: null },
			data: { revokedAt: expect.any(Date) },
		});
		expect(tx.refreshToken.create).not.toHaveBeenCalled();
	});

	it('revokes entire family on concurrent rotation conflict when replacement exists', async () => {
		const { service, prisma, tx } = createHarness();
		(prisma.refreshToken.findUnique as jest.Mock)
			.mockResolvedValueOnce({
				id: 'rt-race',
				userId: 'u1',
				familyId: 'fam-race',
				deviceLabel: null,
				expiresAt: new Date(Date.now() + 86400_000),
				revokedAt: null,
				replacedById: null,
				user: {
					id: 'u1',
					email: 'u1@cucsur.udg.mx',
					name: 'User',
					role: Role.MEMBER,
					isActive: true,
					emailVerifiedAt: new Date(),
					departmentId: null,
					tokenVersion: 0,
				},
			})
			.mockResolvedValueOnce({
				replacedById: 'rt-winner',
				familyId: 'fam-race',
			});
		tx.refreshToken.updateMany.mockResolvedValue({ count: 0 });

		await expect(service.refresh('race-token')).rejects.toBeInstanceOf(
			UnauthorizedException,
		);
		expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
			where: { familyId: 'fam-race', revokedAt: null },
			data: { revokedAt: expect.any(Date) },
		});
		expect(tx.refreshToken.create).not.toHaveBeenCalled();
	});

	it('rejects unknown, expired, logged-out, and inactive-user refresh tokens', async () => {
		const { service, prisma } = createHarness();
		(prisma.refreshToken.findUnique as jest.Mock)
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce({
				id: 'rt-exp',
				userId: 'u1',
				familyId: 'fam-exp',
				expiresAt: new Date(Date.now() - 1000),
				revokedAt: null,
				replacedById: null,
				user: {
					id: 'u1',
					isActive: true,
					emailVerifiedAt: new Date(),
				},
			})
			.mockResolvedValueOnce({
				id: 'rt-out',
				userId: 'u1',
				familyId: 'fam-out',
				expiresAt: new Date(Date.now() + 86400_000),
				revokedAt: new Date(),
				replacedById: null,
				user: {
					id: 'u1',
					isActive: true,
					emailVerifiedAt: new Date(),
				},
			})
			.mockResolvedValueOnce({
				id: 'rt-inactive',
				userId: 'u1',
				familyId: 'fam-inactive',
				expiresAt: new Date(Date.now() + 86400_000),
				revokedAt: null,
				replacedById: null,
				user: {
					id: 'u1',
					isActive: false,
					emailVerifiedAt: new Date(),
				},
			});

		for (const tok of ['missing', 'expired', 'logged-out', 'inactive']) {
			await expect(service.refresh(tok)).rejects.toBeInstanceOf(
				UnauthorizedException,
			);
		}
		expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
		expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
			where: { familyId: 'fam-inactive', revokedAt: null },
			data: { revokedAt: expect.any(Date) },
		});
	});

	it('logs out a single device family or all devices safely', async () => {
		const { service, prisma, tx } = createHarness();

		// Unknown token is idempotent success
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValueOnce(
			null,
		);
		await expect(service.logout('unknown')).resolves.toEqual({
			success: true,
		});

		// Single device logout revokes family only
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValueOnce({
			id: 'rt-1',
			userId: 'u1',
			familyId: 'fam-dev1',
			revokedAt: null,
			expiresAt: new Date(Date.now() + 86400_000),
		});
		await expect(service.logout('dev1-tok', false)).resolves.toEqual({
			success: true,
		});
		expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
			where: { familyId: 'fam-dev1', revokedAt: null },
			data: { revokedAt: expect.any(Date) },
		});
		expect(tx.user.update).not.toHaveBeenCalled();

		// Already-revoked token cannot trigger logoutAll
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValueOnce({
			id: 'rt-revoked',
			userId: 'u1',
			familyId: 'fam-old',
			revokedAt: new Date(),
			expiresAt: new Date(Date.now() + 86400_000),
		});
		await expect(service.logout('revoked-tok', true)).resolves.toEqual({
			success: true,
		});
		expect(tx.user.update).not.toHaveBeenCalled();

		// Active token with logoutAll increments tokenVersion and revokes all user tokens
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValueOnce({
			id: 'rt-active',
			userId: 'u1',
			familyId: 'fam-dev2',
			revokedAt: null,
			expiresAt: new Date(Date.now() + 86400_000),
		});
		await expect(service.logout('dev2-tok', true)).resolves.toEqual({
			success: true,
		});
		expect(tx.user.update).toHaveBeenCalledWith({
			where: { id: 'u1' },
			data: { tokenVersion: { increment: 1 } },
		});
		expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
			where: { userId: 'u1', revokedAt: null },
			data: { revokedAt: expect.any(Date) },
		});
	});

	it('cleans up only expired refresh tokens to preserve reuse detection window', async () => {
		const { service, prisma } = createHarness();
		const now = new Date('2026-12-30T03:15:00.000Z');
		(prisma.refreshToken.deleteMany as jest.Mock).mockResolvedValue({
			count: 7,
		});

		const count = await service.cleanupExpiredRefreshTokens(now);

		expect(count).toBe(7);
		expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({
			where: { expiresAt: { lte: now } },
		});
	});

	it('lists active sessions with current device first and ignores other users cookie tokens', async () => {
		const { service, prisma } = createHarness();
		const older = new Date('2026-12-28T10:00:00.000Z');
		const newer = new Date('2026-12-29T10:00:00.000Z');
		const exp = new Date('2027-01-28T10:00:00.000Z');

		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValueOnce({
			userId: 'u1',
			familyId: 'fam-old',
		});
		(prisma.refreshToken.findMany as jest.Mock).mockResolvedValueOnce([
			{
				familyId: 'fam-new',
				deviceLabel: 'Mobile App',
				createdAt: newer,
				expiresAt: exp,
			},
			{
				familyId: 'fam-old',
				deviceLabel: 'Web · Chrome en Linux',
				createdAt: older,
				expiresAt: exp,
			},
		]);

		const res = await service.listSessions('u1', 'current-raw-token');
		expect(res.sessions).toEqual([
			{
				familyId: 'fam-old',
				deviceLabel: 'Web · Chrome en Linux',
				createdAt: older,
				expiresAt: exp,
				isCurrent: true,
			},
			{
				familyId: 'fam-new',
				deviceLabel: 'Mobile App',
				createdAt: newer,
				expiresAt: exp,
				isCurrent: false,
			},
		]);

		// Token belonging to another user is never marked current
		(prisma.refreshToken.findUnique as jest.Mock).mockResolvedValueOnce({
			userId: 'u-other',
			familyId: 'fam-old',
		});
		(prisma.refreshToken.findMany as jest.Mock).mockResolvedValueOnce([
			{
				familyId: 'fam-old',
				deviceLabel: 'Web',
				createdAt: older,
				expiresAt: exp,
			},
		]);
		const cross = await service.listSessions('u1', 'other-user-token');
		expect(cross.sessions[0]?.isCurrent).toBe(false);
	});

	it('revokes a session strictly scoped to the authenticated userId', async () => {
		const { service, prisma } = createHarness();

		await expect(service.revokeSession('u1', '   ')).rejects.toBeInstanceOf(
			BadRequestException,
		);

		const res = await service.revokeSession('u1', 'fam-target');
		expect(res).toEqual({ success: true });
		expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
			where: {
				userId: 'u1',
				familyId: 'fam-target',
				revokedAt: null,
			},
			data: { revokedAt: expect.any(Date) },
		});
	});

	it('evicts the oldest active session family (FIFO) when exceeding the 5-session limit on login', async () => {
		mockSignJwt();
		const { service, prisma, tx } = createHarness();
		const hashedPassword = await bcrypt.hash('secret123', 10);
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u1',
			email: 'member@cucsur.udg.mx',
			name: 'Member One',
			role: Role.MEMBER,
			isActive: true,
			emailVerifiedAt: new Date(),
			password: hashedPassword,
			tokenVersion: 0,
			department: null,
			headedDepartments: [],
		});

		const base = Date.parse('2026-12-30T10:00:00.000Z');
		tx.refreshToken.findMany.mockResolvedValueOnce([
			{ familyId: 'fam-5', createdAt: new Date(base + 5000) },
			{ familyId: 'fam-5', createdAt: new Date(base + 4500) }, // duplicate row same family
			{ familyId: 'fam-4', createdAt: new Date(base + 4000) },
			{ familyId: 'fam-3', createdAt: new Date(base + 3000) },
			{ familyId: 'fam-2', createdAt: new Date(base + 2000) },
			{ familyId: 'fam-1', createdAt: new Date(base + 1000) },
		]);
		tx.refreshToken.create.mockResolvedValueOnce({ id: 'rt-6' });

		await service.login({
			email: 'member@cucsur.udg.mx',
			password: 'secret123',
			deviceLabel: 'Device 6',
		});

		expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
			where: {
				userId: 'u1',
				familyId: { in: ['fam-1'] },
				revokedAt: null,
			},
			data: { revokedAt: expect.any(Date) },
		});
		expect(tx.refreshToken.create).toHaveBeenCalledTimes(1);
	});

	it('evicts multiple oldest families when pre-existing active sessions exceed MAX_ACTIVE_SESSIONS', async () => {
		process.env.MAX_ACTIVE_SESSIONS = '3';
		mockSignJwt();
		const { service, prisma, tx } = createHarness();
		const hashedPassword = await bcrypt.hash('secret123', 10);
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u1',
			email: 'member@cucsur.udg.mx',
			name: 'Member One',
			role: Role.MEMBER,
			isActive: true,
			emailVerifiedAt: new Date(),
			password: hashedPassword,
			tokenVersion: 0,
			department: null,
			headedDepartments: [],
		});

		const base = Date.parse('2026-12-30T10:00:00.000Z');
		tx.refreshToken.findMany.mockResolvedValueOnce([
			{ familyId: 'fam-4', createdAt: new Date(base + 4000) },
			{ familyId: 'fam-3', createdAt: new Date(base + 3000) },
			{ familyId: 'fam-2', createdAt: new Date(base + 2000) },
			{ familyId: 'fam-1', createdAt: new Date(base + 1000) },
		]);
		tx.refreshToken.create.mockResolvedValueOnce({ id: 'rt-5' });

		await service.login({
			email: 'member@cucsur.udg.mx',
			password: 'secret123',
		});

		expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
			where: {
				userId: 'u1',
				familyId: { in: ['fam-2', 'fam-1'] },
				revokedAt: null,
			},
			data: { revokedAt: expect.any(Date) },
		});
	});

	it('does not evict any session when active sessions are below the limit', async () => {
		mockSignJwt();
		const { service, prisma, tx } = createHarness();
		const hashedPassword = await bcrypt.hash('secret123', 10);
		(prisma.user.findUnique as jest.Mock).mockResolvedValue({
			id: 'u1',
			email: 'member@cucsur.udg.mx',
			name: 'Member One',
			role: Role.MEMBER,
			isActive: true,
			emailVerifiedAt: new Date(),
			password: hashedPassword,
			tokenVersion: 0,
			department: null,
			headedDepartments: [],
		});

		const base = Date.parse('2026-12-30T10:00:00.000Z');
		tx.refreshToken.findMany.mockResolvedValueOnce([
			{ familyId: 'fam-4', createdAt: new Date(base + 4000) },
			{ familyId: 'fam-3', createdAt: new Date(base + 3000) },
			{ familyId: 'fam-2', createdAt: new Date(base + 2000) },
			{ familyId: 'fam-1', createdAt: new Date(base + 1000) },
		]);
		tx.refreshToken.create.mockResolvedValueOnce({ id: 'rt-5' });

		await service.login({
			email: 'member@cucsur.udg.mx',
			password: 'secret123',
		});

		expect(tx.refreshToken.updateMany).not.toHaveBeenCalled();
		expect(tx.refreshToken.create).toHaveBeenCalledTimes(1);
	});
});
