import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '@/prisma/prisma.service';
import { MailService } from '@/modules/mail/mail.service';
import { Role, ReportStatus } from '@prisma/client';
import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';
import sharp from 'sharp';

describe('UsersService - changeRole', () => {
	let service: UsersService;
	let prisma: any;
	let mailService: {
		sendEmailChangeVerificationEmail: jest.Mock;
		sendEmailChangeRequestedNotice: jest.Mock;
		sendEmailChangeCompletedNotice: jest.Mock;
	};

	beforeEach(async () => {
		prisma = {
			user: {
				findUnique: jest.fn(),
				update: jest.fn(),
			},
			emailChangeToken: {
				findUnique: jest.fn(),
				create: jest.fn(),
				updateMany: jest.fn(),
			},
			passwordResetToken: {
				updateMany: jest.fn(),
			},
			refreshToken: {
				updateMany: jest.fn(),
			},
			userAvatarPhoto: {
				upsert: jest.fn(),
				deleteMany: jest.fn(),
				findUnique: jest.fn(),
			},
			department: {
				findUnique: jest.fn(),
				findMany: jest.fn(),
				count: jest.fn(),
				update: jest.fn(),
				updateMany: jest.fn(),
			},
			report: {
				findMany: jest.fn(),
				updateMany: jest.fn(),
			},
			$transaction: jest.fn((cb) => cb(prisma)),
		};
		mailService = {
			sendEmailChangeVerificationEmail: jest
				.fn()
				.mockResolvedValue(undefined),
			sendEmailChangeRequestedNotice: jest
				.fn()
				.mockResolvedValue(undefined),
			sendEmailChangeCompletedNotice: jest
				.fn()
				.mockResolvedValue(undefined),
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				UsersService,
				{ provide: PrismaService, useValue: prisma },
				{ provide: MailService, useValue: mailService },
			],
		}).compile();

		service = module.get<UsersService>(UsersService);
	});

	it('should throw NotFoundException if user does not exist', async () => {
		prisma.user.findUnique.mockResolvedValue(null);

		await expect(
			service.changeRole('non-existent', { role: Role.MEMBER }),
		).rejects.toThrow(NotFoundException);
	});

	it('should throw BadRequestException when changing to TECHNICIAN without specialties', async () => {
		prisma.user.findUnique.mockResolvedValue({
			id: 'u1',
			role: Role.MEMBER,
		});

		await expect(
			service.changeRole('u1', {
				role: Role.TECHNICIAN,
				specialties: [],
			}),
		).rejects.toThrow(BadRequestException);
	});

	it('should throw BadRequestException when changing to DEPARTMENT_HEAD without departmentId', async () => {
		prisma.user.findUnique.mockResolvedValue({
			id: 'u1',
			role: Role.MEMBER,
			departmentId: null,
		});

		await expect(
			service.changeRole('u1', { role: Role.DEPARTMENT_HEAD }),
		).rejects.toThrow(BadRequestException);
	});

	it('should downgrade old department head when changing MEMBER to DEPARTMENT_HEAD if they head no other departments', async () => {
		prisma.user.findUnique.mockImplementation(({ where }: any) => {
			if (where.id === 'u1') {
				return {
					id: 'u1',
					role: Role.MEMBER,
					departmentId: 'd1',
					headedDepartments: [],
				};
			}
			if (where.id === 'old-head') {
				return { role: Role.DEPARTMENT_HEAD };
			}
			return null;
		});
		prisma.department.findUnique.mockResolvedValue({
			id: 'd1',
			headUserId: 'old-head',
		});
		prisma.department.count.mockResolvedValue(0);
		prisma.user.update.mockImplementation(({ where, data }: any) => ({
			id: where.id,
			...data,
		}));

		await service.changeRole('u1', { role: Role.DEPARTMENT_HEAD });

		expect(prisma.user.update).toHaveBeenCalledWith({
			where: { id: 'old-head' },
			data: { role: Role.MEMBER },
		});
		expect(prisma.department.update).toHaveBeenCalledWith({
			where: { id: 'd1' },
			data: { headUserId: 'u1' },
		});
	});

	it('should keep old department head role when replaced on one department if they still head others', async () => {
		prisma.user.findUnique.mockImplementation(({ where }: any) => {
			if (where.id === 'u1') {
				return {
					id: 'u1',
					role: Role.MEMBER,
					departmentId: 'd1',
					headedDepartments: [],
				};
			}
			if (where.id === 'old-head') {
				return { role: Role.DEPARTMENT_HEAD };
			}
			return null;
		});
		prisma.department.findUnique.mockResolvedValue({
			id: 'd1',
			headUserId: 'old-head',
		});
		prisma.department.count.mockResolvedValue(1);
		prisma.user.update.mockImplementation(({ where, data }: any) => ({
			id: where.id,
			...data,
		}));

		await service.changeRole('u1', { role: Role.DEPARTMENT_HEAD });

		expect(prisma.user.update).not.toHaveBeenCalledWith({
			where: { id: 'old-head' },
			data: { role: Role.MEMBER },
		});
		expect(prisma.department.update).toHaveBeenCalledWith({
			where: { id: 'd1' },
			data: { headUserId: 'u1' },
		});
	});

	it('should release all headed departments when DEPARTMENT_HEAD changes to MEMBER', async () => {
		prisma.user.findUnique.mockResolvedValue({
			id: 'u-head',
			role: Role.DEPARTMENT_HEAD,
			headedDepartments: [{ id: 'd1' }, { id: 'd2' }],
		});
		prisma.user.update.mockImplementation(({ where, data }: any) => ({
			id: where.id,
			...data,
		}));

		await service.changeRole('u-head', { role: Role.MEMBER });

		expect(prisma.department.updateMany).toHaveBeenCalledWith({
			where: { headUserId: 'u-head' },
			data: { headUserId: null },
		});
	});

	it('should clear specialty and unassign active reports when TECHNICIAN changes to MEMBER', async () => {
		prisma.user.findUnique.mockResolvedValue({
			id: 'u-tech',
			role: Role.TECHNICIAN,
			specialties: ['ELECTRICAL'],
			headedDepartments: [],
		});
		prisma.report.findMany.mockResolvedValue([{ id: 'rep1' }]);
		prisma.user.update.mockImplementation(({ where, data }) => ({
			id: where.id,
			...data,
		}));

		await service.changeRole('u-tech', { role: Role.MEMBER });

		expect(prisma.report.updateMany).toHaveBeenCalledWith({
			where: { id: { in: ['rep1'] } },
			data: { assignedToId: null, status: ReportStatus.APPROVED },
		});
		expect(prisma.user.update).toHaveBeenCalledWith({
			where: { id: 'u-tech' },
			data: { role: Role.MEMBER, specialties: [] },
			select: expect.any(Object),
		});
	});

	describe('assignDepartment', () => {
		it('should update user department membership without altering headUserId on departments', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'dh1',
				role: Role.DEPARTMENT_HEAD,
			});
			prisma.department.findUnique.mockResolvedValue({
				id: 'd2',
				headUserId: 'dh-other',
			});
			prisma.user.update.mockResolvedValue({
				id: 'dh1',
				departmentId: 'd2',
				department: { id: 'd2', name: 'Dept 2' },
				headedDepartments: [{ id: 'd1', name: 'Dept 1' }],
			});

			const res = await service.assignDepartment('dh1', 'd2');

			expect(prisma.department.update).not.toHaveBeenCalled();
			expect(prisma.user.update).toHaveBeenCalledWith({
				where: { id: 'dh1' },
				data: { departmentId: 'd2' },
				include: {
					department: true,
					headedDepartments: {
						select: { id: true, name: true },
						orderBy: { name: 'asc' },
					},
				},
			});
			expect(res.departmentId).toBe('d2');
		});
	});

	describe('A08 staff role hierarchy and directory minimization', () => {
		const headRequester = {
			id: 'head-1',
			email: 'head@example.test',
			name: 'Head User',
			role: Role.DEPARTMENT_HEAD,
			isActive: true,
			departmentId: 'd1',
		};
		const managerRequester = {
			id: 'mgr-1',
			email: 'mgr@example.test',
			name: 'Manager User',
			role: Role.MANAGER,
			isActive: true,
			departmentId: null,
		};

		it('denies DEPARTMENT_HEAD from creating non-MEMBER accounts', async () => {
			await expect(
				service.create(
					{
						name: 'Escalated Manager',
						email: 'esc@example.test',
						role: Role.MANAGER,
						departmentId: 'd1',
					} as any,
					headRequester,
				),
			).rejects.toThrow(ForbiddenException);
			expect(prisma.user.update).not.toHaveBeenCalled();
		});

		it('denies DEPARTMENT_HEAD from editing a non-MEMBER user in their department', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-1',
				role: Role.TECHNICIAN,
				departmentId: 'd1',
			});

			await expect(
				service.update(
					'tech-1',
					{ name: 'Updated Tech' } as any,
					headRequester,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('denies DEPARTMENT_HEAD from deactivating or activating a non-MEMBER user', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-1',
				role: Role.TECHNICIAN,
				departmentId: 'd1',
			});

			await expect(
				service.deactivate('tech-1', headRequester),
			).rejects.toThrow(ForbiddenException);
			await expect(
				service.activate('tech-1', headRequester),
			).rejects.toThrow(ForbiddenException);
		});

		it('denies MANAGER from changing their own role', async () => {
			await expect(
				service.changeRole(
					managerRequester.id,
					{ role: Role.MEMBER },
					managerRequester,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('denies MANAGER from deactivating their own account', async () => {
			await expect(
				service.deactivate(managerRequester.id, managerRequester),
			).rejects.toThrow(ForbiddenException);
		});

		it('denies MANAGER from deactivating their own account via update', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: managerRequester.id,
				role: Role.MANAGER,
				departmentId: null,
			});

			await expect(
				service.update(
					managerRequester.id,
					{ isActive: false },
					managerRequester,
				),
			).rejects.toThrow(ForbiddenException);
			expect(prisma.user.update).not.toHaveBeenCalled();
		});

		it('requests only minimized technician directory fields', async () => {
			prisma.user.findMany = jest.fn().mockResolvedValue([]);
			prisma.user.count = jest.fn().mockResolvedValue(0);
			prisma.$transaction = jest.fn((ops: any[]) => Promise.all(ops));

			await service.findTechnicians({});

			expect(prisma.user.findMany).toHaveBeenCalledWith(
				expect.objectContaining({
					select: {
						id: true,
						name: true,
						email: true,
						avatar: true,
						avatarPhoto: { select: { version: true } },
						specialties: true,
						isActive: true,
					},
				}),
			);
		});
	});

	describe('verified email change (CUCSUR-AUTH-044)', () => {
		it('defers email change to pendingEmail, stores hashed token, and notifies both addresses', async () => {
			prisma.user.findUnique
				.mockResolvedValueOnce({
					id: 'u1',
					email: 'old@cucsur.udg.mx',
				})
				.mockResolvedValueOnce(null);
			prisma.emailChangeToken.updateMany.mockResolvedValue({ count: 0 });
			prisma.emailChangeToken.create.mockResolvedValue({ id: 'tok-1' });
			prisma.user.update.mockResolvedValue({
				id: 'u1',
				name: 'Demo',
				email: 'old@cucsur.udg.mx',
				pendingEmail: 'new@cucsur.udg.mx',
			});

			const result = await service.updateProfile('u1', {
				email: '  New@CUCSUR.UDG.MX  ',
			});

			expect(prisma.user.update).toHaveBeenCalledWith(
				expect.objectContaining({
					where: { id: 'u1' },
					data: { pendingEmail: 'new@cucsur.udg.mx' },
				}),
			);
			expect(prisma.emailChangeToken.create).toHaveBeenCalledWith(
				expect.objectContaining({
					data: expect.objectContaining({
						userId: 'u1',
						newEmail: 'new@cucsur.udg.mx',
						tokenHash: expect.any(String),
					}),
				}),
			);
			expect(
				mailService.sendEmailChangeVerificationEmail,
			).toHaveBeenCalledWith('new@cucsur.udg.mx', expect.any(String));
			expect(
				mailService.sendEmailChangeRequestedNotice,
			).toHaveBeenCalledWith('old@cucsur.udg.mx', 'new@cucsur.udg.mx');
			expect(result.pendingEmail).toBe('new@cucsur.udg.mx');
		});

		it('rejects email change with ConflictException if target email is already taken', async () => {
			prisma.user.findUnique
				.mockResolvedValueOnce({
					id: 'u1',
					email: 'old@cucsur.udg.mx',
				})
				.mockResolvedValueOnce({ id: 'u2' });

			await expect(
				service.updateProfile('u1', { email: 'taken@cucsur.udg.mx' }),
			).rejects.toThrow(ConflictException);
			expect(prisma.emailChangeToken.create).not.toHaveBeenCalled();
		});

		it('confirms email change atomically, clears pendingEmail, and notifies previous address', async () => {
			const future = new Date(Date.now() + 60_000);
			prisma.emailChangeToken.findUnique.mockResolvedValue({
				id: 'tok-1',
				userId: 'u1',
				newEmail: 'new@cucsur.udg.mx',
				expiresAt: future,
				usedAt: null,
				user: { id: 'u1', email: 'old@cucsur.udg.mx' },
			});
			prisma.emailChangeToken.updateMany.mockResolvedValue({ count: 1 });
			prisma.user.findUnique.mockResolvedValue(null);
			prisma.user.update.mockResolvedValue({
				id: 'u1',
				email: 'new@cucsur.udg.mx',
			});

			const res = await service.confirmEmailChange('raw-token');

			expect(res).toEqual({
				success: true,
				email: 'new@cucsur.udg.mx',
				message: 'Tu correo electrónico fue actualizado correctamente.',
			});
			expect(prisma.user.update).toHaveBeenCalledWith(
				expect.objectContaining({
					where: { id: 'u1' },
					data: expect.objectContaining({
						email: 'new@cucsur.udg.mx',
						pendingEmail: null,
					}),
				}),
			);
			expect(
				mailService.sendEmailChangeCompletedNotice,
			).toHaveBeenCalledWith('old@cucsur.udg.mx', 'new@cucsur.udg.mx');
		});

		it('rejects replayed or expired email change tokens', async () => {
			prisma.emailChangeToken.findUnique.mockResolvedValueOnce({
				id: 'tok-used',
				userId: 'u1',
				newEmail: 'new@cucsur.udg.mx',
				expiresAt: new Date(Date.now() + 60_000),
				usedAt: new Date(),
				user: { id: 'u1', email: 'old@cucsur.udg.mx' },
			});
			await expect(
				service.confirmEmailChange('used-token'),
			).rejects.toThrow(BadRequestException);

			prisma.emailChangeToken.findUnique.mockResolvedValueOnce({
				id: 'tok-exp',
				userId: 'u1',
				newEmail: 'new@cucsur.udg.mx',
				expiresAt: new Date(Date.now() - 60_000),
				usedAt: null,
				user: { id: 'u1', email: 'old@cucsur.udg.mx' },
			});
			await expect(
				service.confirmEmailChange('expired-token'),
			).rejects.toThrow(BadRequestException);
		});

		it('cancels pending email change and invalidates unused tokens', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'u1',
				pendingEmail: 'new@cucsur.udg.mx',
			});
			prisma.emailChangeToken.updateMany.mockResolvedValue({ count: 1 });
			prisma.user.update.mockResolvedValue({
				id: 'u1',
				pendingEmail: null,
			});

			const res = await service.cancelPendingEmailChange('u1');

			expect(res.success).toBe(true);
			expect(prisma.emailChangeToken.updateMany).toHaveBeenCalledWith(
				expect.objectContaining({
					where: { userId: 'u1', usedAt: null },
				}),
			);
			expect(prisma.user.update).toHaveBeenCalledWith(
				expect.objectContaining({
					where: { id: 'u1' },
					data: { pendingEmail: null },
				}),
			);
		});
	});

	describe('refresh token revocation hooks (CUCSUR-AUTH-047)', () => {
		const managerRequester = {
			id: 'mgr-1',
			email: 'mgr@example.test',
			name: 'Manager User',
			role: Role.MANAGER,
			isActive: true,
			departmentId: null,
		};

		it('revokes refresh tokens and increments tokenVersion on updateProfile password change', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'u1',
				email: 'u1@cucsur.udg.mx',
			});
			prisma.user.update.mockResolvedValue({ id: 'u1' });

			await service.updateProfile('u1', { password: 'NewPassword123!' });

			expect(prisma.passwordResetToken.updateMany).toHaveBeenCalledWith({
				where: { userId: 'u1', usedAt: null },
				data: { usedAt: expect.any(Date) },
			});
			expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
				where: { userId: 'u1', revokedAt: null },
				data: { revokedAt: expect.any(Date) },
			});
			expect(prisma.user.update).toHaveBeenCalledWith(
				expect.objectContaining({
					where: { id: 'u1' },
					data: expect.objectContaining({
						tokenVersion: { increment: 1 },
					}),
				}),
			);
		});

		it('revokes refresh tokens and increments tokenVersion on admin update password or deactivation', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'u2',
				role: Role.MEMBER,
				departmentId: 'd1',
				isActive: true,
			});
			prisma.user.update.mockResolvedValue({ id: 'u2' });

			await service.update(
				'u2',
				{ isActive: false },
				managerRequester,
			);

			expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
				where: { userId: 'u2', revokedAt: null },
				data: { revokedAt: expect.any(Date) },
			});
			expect(prisma.user.update).toHaveBeenCalledWith({
				where: { id: 'u2' },
				data: {
					isActive: false,
					tokenVersion: { increment: 1 },
				},
			});
		});

		it('revokes refresh tokens on deactivate', async () => {
			prisma.user.findUnique.mockResolvedValue({
				id: 'u3',
				role: Role.MEMBER,
				departmentId: 'd1',
				isActive: true,
			});
			prisma.user.update.mockResolvedValue({
				id: 'u3',
				name: 'User 3',
				isActive: false,
			});

			await service.deactivate('u3', managerRequester);

			expect(prisma.passwordResetToken.updateMany).toHaveBeenCalledWith({
				where: { userId: 'u3', usedAt: null },
				data: { usedAt: expect.any(Date) },
			});
			expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
				where: { userId: 'u3', revokedAt: null },
				data: { revokedAt: expect.any(Date) },
			});
			expect(prisma.user.update).toHaveBeenCalledWith(
				expect.objectContaining({
					where: { id: 'u3' },
					data: {
						isActive: false,
						tokenVersion: { increment: 1 },
					},
				}),
			);
		});
	});

	describe('avatar photo upload (CUCSUR-AUTH-051)', () => {
		const createPngBuffer = (width = 800, height = 600) =>
			sharp({
				create: {
					width,
					height,
					channels: 4,
					background: { r: 30, g: 120, b: 200, alpha: 1 },
				},
			})
				.png()
				.toBuffer();

		it('normalizes valid image uploads to 512x512 WebP and returns versioned avatarPhotoUrl', async () => {
			const input = await createPngBuffer(900, 600);
			prisma.user.findUnique
				.mockResolvedValueOnce({ id: 'u1' })
				.mockImplementationOnce(async () => ({
					id: 'u1',
					name: 'Demo',
					email: 'demo@cucsur.udg.mx',
					pendingEmail: null,
					role: Role.MEMBER,
					isActive: true,
					avatar: null,
					avatarPhoto: {
						version:
							prisma.userAvatarPhoto.upsert.mock.calls[0][0]
								.create.version,
					},
					departmentId: null,
					specialties: [],
					department: null,
					headedDepartments: [],
					createdAt: new Date(),
				}));
			prisma.userAvatarPhoto.upsert.mockResolvedValue({});

			const result = await service.uploadAvatarPhoto('u1', {
				buffer: input,
			} as Express.Multer.File);

			expect(prisma.userAvatarPhoto.upsert).toHaveBeenCalledTimes(1);
			const savedBytes =
				prisma.userAvatarPhoto.upsert.mock.calls[0][0].create.bytes;
			const meta = await sharp(Buffer.from(savedBytes)).metadata();
			expect(meta.format).toBe('webp');
			expect(meta.width).toBe(512);
			expect(meta.height).toBe(512);
			const savedVersion =
				prisma.userAvatarPhoto.upsert.mock.calls[0][0].create.version;
			expect(result.avatarPhotoUrl).toBe(
				`/users/u1/avatar-photo?v=${savedVersion}`,
			);
			expect('avatarPhoto' in result).toBe(false);
		});

		it('rejects missing or empty files', async () => {
			prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
			await expect(
				service.uploadAvatarPhoto('u1', undefined),
			).rejects.toThrow(BadRequestException);
			await expect(
				service.uploadAvatarPhoto('u1', {
					buffer: Buffer.alloc(0),
				} as Express.Multer.File),
			).rejects.toThrow(BadRequestException);
		});

		it('rejects SVG payloads', async () => {
			prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
			const svg = Buffer.from(
				'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
			);
			await expect(
				service.uploadAvatarPhoto('u1', {
					buffer: svg,
				} as Express.Multer.File),
			).rejects.toThrow(BadRequestException);
			expect(prisma.userAvatarPhoto.upsert).not.toHaveBeenCalled();
		});

		it('rejects GIF payloads', async () => {
			prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
			const gif = await sharp({
				create: {
					width: 10,
					height: 10,
					channels: 4,
					background: { r: 255, g: 0, b: 0, alpha: 1 },
				},
			})
				.gif()
				.toBuffer();
			await expect(
				service.uploadAvatarPhoto('u1', {
					buffer: gif,
				} as Express.Multer.File),
			).rejects.toThrow(BadRequestException);
			expect(prisma.userAvatarPhoto.upsert).not.toHaveBeenCalled();
		});

		it('deletes avatar photo idempotently and returns null URL', async () => {
			prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
			prisma.userAvatarPhoto.deleteMany.mockResolvedValue({ count: 0 });
			const res = await service.deleteAvatarPhoto('u1');
			expect(res).toEqual({ avatarPhotoUrl: null });
			expect(prisma.userAvatarPhoto.deleteMany).toHaveBeenCalledWith({
				where: { userId: 'u1' },
			});
		});

		it('sets cache headers based on matching version and throws 404 when absent', async () => {
			prisma.userAvatarPhoto.findUnique.mockResolvedValueOnce({
				bytes: Uint8Array.from([1, 2, 3]),
				version: 'ver-1',
			});
			const hit = await service.getAvatarPhoto('u1', 'ver-1');
			expect(hit.cacheControl).toBe('private, max-age=86400');

			prisma.userAvatarPhoto.findUnique.mockResolvedValueOnce({
				bytes: Uint8Array.from([1, 2, 3]),
				version: 'ver-2',
			});
			const stale = await service.getAvatarPhoto('u1', 'ver-1');
			expect(stale.cacheControl).toBe('private, no-store');

			prisma.userAvatarPhoto.findUnique.mockResolvedValueOnce(null);
			await expect(service.getAvatarPhoto('u1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});
});
