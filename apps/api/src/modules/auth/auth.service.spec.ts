jest.mock('jose', () => ({
	SignJWT: jest.fn(),
	jwtVerify: jest.fn(),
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
			department: {
				findUnique: jest.fn(),
			},
			$transaction: jest.fn((cb: (client: typeof tx) => unknown) =>
				cb(tx),
			),
		} as unknown as PrismaService;

		const mailService = {
			sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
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
