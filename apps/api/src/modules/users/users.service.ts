import { UpdateUserDto } from './dto/update-user.dto';
import {
	Injectable,
	Logger,
	NotFoundException,
	ConflictException,
	ForbiddenException,
	BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { MailService } from '@/modules/mail/mail.service';
import { Prisma, Role, ReportStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { ChangeRoleDto } from './dto/chnage-role.dto';
import { UserFiltersDto } from './dto/user-filters.dto';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { UpdateAvatarDto } from './dto/update-avatar-dto';
import { TechnicianFiltersDto } from './dto/technician-filters.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ActiveUser } from '@/interface/active-user.interface';
import { createHash, randomBytes, randomUUID } from 'crypto';
import sharp from 'sharp';
import {
	AVATAR_PHOTO_QUALITY,
	AVATAR_PHOTO_SIZE,
	MAX_AVATAR_INPUT_PIXELS,
	MAX_AVATAR_OUTPUT_BYTES,
	withAvatarPhotoUrl,
} from './avatar-photo-limits';
import {
	downgradeHeadIfNoRemainingDepartments,
	getHeadedDepartmentIds,
	resolveHeadScopedDepartmentIds,
} from '@/common/utils/department-scope.util';

const EMAIL_CHANGE_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class UsersService {
	private readonly logger = new Logger(UsersService.name);

	constructor(
		private prisma: PrismaService,
		private mailService: MailService,
	) {}

	async create(dto: CreateUserDto, requester: ActiveUser) {
		if (requester.role === Role.DEPARTMENT_HEAD) {
			if (dto.role !== Role.MEMBER) {
				throw new ForbiddenException(
					'Solo puede crear usuarios con rol MEMBER dentro de los departamentos que coordina.',
				);
			}
			const headedIds = await getHeadedDepartmentIds(
				this.prisma,
				requester.id,
			);
			if (headedIds.length === 0) {
				throw new ForbiddenException(
					'No tiene un departamento asignado para crear usuarios.',
				);
			}
			if (!dto.departmentId || !headedIds.includes(dto.departmentId)) {
				throw new ForbiddenException(
					'Solo puede crear usuarios dentro de los departamentos que coordina.',
				);
			}
		}

		if (
			dto.role === Role.TECHNICIAN &&
			(!dto.specialties || dto.specialties.length === 0)
		) {
			throw new BadRequestException(
				'Debe proporcionar al menos una especialidad al crear un TÉCNICO',
			);
		}

		if (dto.role === Role.DEPARTMENT_HEAD && !dto.departmentId) {
			throw new BadRequestException(
				'El departamento es obligatorio al crear un Jefe de Departamento',
			);
		}

		if (dto.departmentId) {
			const department = await this.prisma.department.findUnique({
				where: { id: dto.departmentId },
			});
			if (!department) {
				throw new NotFoundException(
					'El departamento especificado no existe',
				);
			}
		}

		const generatedPassword = randomBytes(12).toString('base64url');
		const hashedPassword = await bcrypt.hash(generatedPassword, 10);

		try {
			return await this.prisma.$transaction(async (tx) => {
				const user = await tx.user.create({
					data: {
						name: dto.name,
						email: dto.email,
						password: hashedPassword,
						role: dto.role,
						departmentId: dto.departmentId ?? null,
						specialties:
							dto.role === Role.TECHNICIAN
								? (dto.specialties ?? [])
								: [],
					},
					select: {
						id: true,
					},
				});

				if (dto.role === Role.DEPARTMENT_HEAD && dto.departmentId) {
					const targetDept = await tx.department.findUnique({
						where: { id: dto.departmentId },
					});

					if (
						targetDept?.headUserId &&
						targetDept.headUserId !== user.id
					) {
						await downgradeHeadIfNoRemainingDepartments(
							tx,
							targetDept.headUserId,
							dto.departmentId,
						);
					}

					await tx.department.update({
						where: { id: dto.departmentId },
						data: { headUserId: user.id },
					});
				}

				return { success: true, id: user.id };
			});
		} catch (error) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === 'P2002'
			) {
				throw new ConflictException(
					'El correo ya está en uso por otro usuario',
				);
			}
			throw error;
		}
	}

	async getStats(user: ActiveUser, departmentId?: string) {
		let where: Prisma.UserWhereInput = {};

		if (user.role === Role.DEPARTMENT_HEAD) {
			const headedIds = await resolveHeadScopedDepartmentIds(
				this.prisma,
				user.id,
				departmentId,
			);
			where = { departmentId: { in: headedIds } };
		} else if (departmentId) {
			where = { departmentId };
		}

		const [
			total,
			departmentHeads,
			technicians,
			members,
			actives,
			inactives,
		] = await Promise.all([
			this.prisma.user.count({ where }),
			this.prisma.user.count({
				where: { ...where, role: Role.DEPARTMENT_HEAD },
			}),
			this.prisma.user.count({
				where: { ...where, role: Role.TECHNICIAN },
			}),
			this.prisma.user.count({ where: { ...where, role: Role.MEMBER } }),
			this.prisma.user.count({ where: { ...where, isActive: true } }),
			this.prisma.user.count({ where: { ...where, isActive: false } }),
		]);

		return {
			total,
			departmentHeads: departmentHeads,
			technicians,
			members,
			actives,
			inactives,
		};
	}

	async findAll(user: ActiveUser, filters: UserFiltersDto) {
		let scopedDepartmentIds: string[] | undefined;

		if (user.role === Role.DEPARTMENT_HEAD) {
			scopedDepartmentIds = await resolveHeadScopedDepartmentIds(
				this.prisma,
				user.id,
				filters.departmentId,
			);
		} else if (user.role !== Role.MANAGER) {
			throw new ForbiddenException(
				'No tiene permisos para listar usuarios.',
			);
		}

		const {
			page = 1,
			limit = 10,
			search,
			role,
			departmentId,
			isActive,
			specialty,
		} = filters;
		const skip = (page - 1) * limit;

		const where: any = {};

		if (search) {
			where.OR = [
				{ name: { contains: search, mode: 'insensitive' } },
				{ email: { contains: search, mode: 'insensitive' } },
			];
		}

		if (role) {
			if (Array.isArray(role)) {
				where.role = { in: role };
			} else {
				where.role = role;
			}
		}
		if (scopedDepartmentIds !== undefined) {
			where.departmentId = { in: scopedDepartmentIds };
		} else if (departmentId) {
			where.departmentId = departmentId;
		}
		if (isActive !== undefined) where.isActive = isActive;
		if (specialty) where.specialties = { has: specialty };

		const [data, total] = await this.prisma.$transaction([
			this.prisma.user.findMany({
				where,
				skip,
				take: limit,
				select: {
					id: true,
					name: true,
					email: true,
					role: true,
					isActive: true,
					avatar: true,
					avatarPhoto: { select: { version: true } },
					specialties: true,
					department: {
						select: { id: true, name: true },
					},
					headedDepartments: {
						select: { id: true, name: true },
						orderBy: { name: 'asc' },
					},
				},
				orderBy: { name: 'asc' },
			}),
			this.prisma.user.count({ where }),
		]);

		return {
			data: data.map(withAvatarPhotoUrl),
			meta: {
				total,
				page,
				lastPage: Math.ceil(total / limit),
				hasNextPage: page < Math.ceil(total / limit),
				hasPreviousPage: page > 1,
			},
		};
	}

	async findOne(id: string, requester?: ActiveUser) {
		const user = await this.prisma.user.findUnique({
			where: { id },
			select: {
				id: true,
				name: true,
				email: true,
				pendingEmail: true,
				role: true,
				isActive: true,
				avatar: true,
				avatarPhoto: { select: { version: true } },
				departmentId: true,
				specialties: true,
				department: {
					select: { id: true, name: true },
				},
				headedDepartments: {
					select: { id: true, name: true },
					orderBy: { name: 'asc' },
				},
				createdAt: true,
			},
		});

		if (!user)
			throw new NotFoundException(`Usuario con ID ${id} no encontrado`);

		if (requester) {
			if (requester.role === Role.MANAGER) {
				// Manager can view any profile
			} else if (requester.id === user.id) {
				// Anyone can view their own profile
			} else if (requester.role === Role.DEPARTMENT_HEAD) {
				await this.ensureHeadCanManageDepartment(
					requester.id,
					user.departmentId,
					'No tiene permisos para ver este perfil.',
				);
			} else {
				// Members/Technicians cannot view other profiles
				throw new ForbiddenException(
					'No tiene permisos para ver este perfil.',
				);
			}
		}

		return withAvatarPhotoUrl(user);
	}

	async updateProfile(userId: string, dto: UpdateMyProfileDto) {
		const existingUser = await this.ensureUserExists(userId);

		const updateData: Prisma.UserUpdateInput = {};
		if (dto.name !== undefined) {
			updateData.name = dto.name;
		}
		if (dto.password) {
			updateData.password = await bcrypt.hash(dto.password, 10);
			updateData.tokenVersion = { increment: 1 };
		}

		let rawEmailChangeToken: string | null = null;
		let requestedNewEmail: string | null = null;

		if (dto.email !== undefined) {
			const normalizedEmail = dto.email.trim().toLowerCase();
			if (normalizedEmail !== existingUser.email.toLowerCase()) {
				const emailOwner = await this.prisma.user.findUnique({
					where: { email: normalizedEmail },
					select: { id: true },
				});
				if (emailOwner && emailOwner.id !== userId) {
					throw new ConflictException(
						'Este correo ya está en uso por otra cuenta',
					);
				}

				requestedNewEmail = normalizedEmail;
				rawEmailChangeToken = randomBytes(32).toString('base64url');
				updateData.pendingEmail = normalizedEmail;
			}
		}

		const now = new Date();
		const expiresAt = new Date(now.getTime() + EMAIL_CHANGE_TOKEN_TTL_MS);

		const updatedUser = await this.prisma.$transaction(async (tx) => {
			if (dto.password) {
				await tx.passwordResetToken.updateMany({
					where: { userId, usedAt: null },
					data: { usedAt: now },
				});
				await tx.refreshToken.updateMany({
					where: { userId, revokedAt: null },
					data: { revokedAt: now },
				});
			}

			if (rawEmailChangeToken && requestedNewEmail) {
				await tx.emailChangeToken.updateMany({
					where: { userId, usedAt: null },
					data: { usedAt: now },
				});

				await tx.emailChangeToken.create({
					data: {
						userId,
						newEmail: requestedNewEmail,
						tokenHash: this.hashToken(rawEmailChangeToken),
						expiresAt,
					},
				});
			}

			return tx.user.update({
				where: { id: userId },
				data: updateData,
				select: {
					id: true,
					name: true,
					email: true,
					pendingEmail: true,
					role: true,
					isActive: true,
					avatar: true,
					avatarPhoto: { select: { version: true } },
					departmentId: true,
					specialties: true,
					department: {
						select: { id: true, name: true },
					},
					headedDepartments: {
						select: { id: true, name: true },
						orderBy: { name: 'asc' },
					},
					createdAt: true,
				},
			});
		});

		if (rawEmailChangeToken && requestedNewEmail) {
			await this.mailService.sendEmailChangeVerificationEmail(
				requestedNewEmail,
				rawEmailChangeToken,
			);
			try {
				await this.mailService.sendEmailChangeRequestedNotice(
					existingUser.email,
					requestedNewEmail,
				);
			} catch (err) {
				this.logger.warn(
					`Failed to send email-change notice to previous address for user ${userId}: ${String(err)}`,
				);
			}
		}

		return withAvatarPhotoUrl(updatedUser);
	}

	async confirmEmailChange(rawToken: string) {
		const tokenHash = this.hashToken(rawToken);
		const now = new Date();

		const { previousEmail, newEmail, userId } =
			await this.prisma.$transaction(async (tx) => {
				const record = await tx.emailChangeToken.findUnique({
					where: { tokenHash },
					include: {
						user: { select: { id: true, email: true } },
					},
				});

				if (!record) {
					throw new BadRequestException(
						'El enlace de cambio de correo no es válido.',
					);
				}

				if (record.usedAt) {
					throw new BadRequestException(
						'El enlace de cambio de correo ya fue utilizado.',
					);
				}

				if (now >= record.expiresAt) {
					throw new BadRequestException(
						'El enlace de cambio de correo ha expirado.',
					);
				}

				const consumed = await tx.emailChangeToken.updateMany({
					where: {
						id: record.id,
						usedAt: null,
						expiresAt: { gt: now },
					},
					data: { usedAt: now },
				});

				if (consumed.count !== 1) {
					throw new BadRequestException(
						'El enlace de cambio de correo ya fue utilizado o ha expirado.',
					);
				}

				const emailOwner = await tx.user.findUnique({
					where: { email: record.newEmail },
					select: { id: true },
				});
				if (emailOwner && emailOwner.id !== record.userId) {
					throw new ConflictException(
						'Este correo ya está en uso por otra cuenta.',
					);
				}

				await tx.user.update({
					where: { id: record.userId },
					data: {
						email: record.newEmail,
						pendingEmail: null,
						emailVerifiedAt: now,
					},
				});

				await tx.emailChangeToken.updateMany({
					where: { userId: record.userId, usedAt: null },
					data: { usedAt: now },
				});

				return {
					previousEmail: record.user.email,
					newEmail: record.newEmail,
					userId: record.userId,
				};
			});

		try {
			await this.mailService.sendEmailChangeCompletedNotice(
				previousEmail,
				newEmail,
			);
		} catch (err) {
			this.logger.warn(
				`Failed to send email-change completion notice to previous address for user ${userId}: ${String(err)}`,
			);
		}

		return {
			success: true,
			email: newEmail,
			message: 'Tu correo electrónico fue actualizado correctamente.',
		};
	}

	async cancelPendingEmailChange(userId: string) {
		await this.ensureUserExists(userId);
		const now = new Date();

		await this.prisma.$transaction(async (tx) => {
			await tx.emailChangeToken.updateMany({
				where: { userId, usedAt: null },
				data: { usedAt: now },
			});
			await tx.user.update({
				where: { id: userId },
				data: { pendingEmail: null },
			});
		});

		return {
			success: true,
			message: 'La solicitud de cambio de correo fue cancelada.',
		};
	}

	private hashToken(token: string): string {
		return createHash('sha256').update(token).digest('hex');
	}

	async updateAvatar(userId: string, dto: UpdateAvatarDto) {
		await this.ensureUserExists(userId);

		// ponytail: storing the avatar configuration directly as a JSON value
		const updated = await this.prisma.user.update({
			where: { id: userId },
			data: { avatar: dto as any },
			select: {
				id: true,
				name: true,
				email: true,
				pendingEmail: true,
				role: true,
				isActive: true,
				avatar: true,
				avatarPhoto: { select: { version: true } },
				departmentId: true,
				specialties: true,
				department: {
					select: { id: true, name: true },
				},
				headedDepartments: {
					select: { id: true, name: true },
					orderBy: { name: 'asc' },
				},
				createdAt: true,
			},
		});
		return withAvatarPhotoUrl(updated);
	}

	async uploadAvatarPhoto(userId: string, file?: Express.Multer.File) {
		await this.ensureUserExists(userId);
		if (!file?.buffer?.length) {
			throw new BadRequestException(
				'No se ha enviado una imagen de perfil.',
			);
		}

		const bytes = await this.normalizeAvatarPhoto(file.buffer);
		const version = randomUUID();

		const updated = await this.prisma.$transaction(async (tx) => {
			await tx.userAvatarPhoto.upsert({
				where: { userId },
				create: { userId, bytes, version },
				update: { bytes, version },
			});
			return tx.user.findUnique({
				where: { id: userId },
				select: {
					id: true,
					name: true,
					email: true,
					pendingEmail: true,
					role: true,
					isActive: true,
					avatar: true,
					avatarPhoto: { select: { version: true } },
					departmentId: true,
					specialties: true,
					department: {
						select: { id: true, name: true },
					},
					headedDepartments: {
						select: { id: true, name: true },
						orderBy: { name: 'asc' },
					},
					createdAt: true,
				},
			});
		});

		if (!updated) {
			throw new NotFoundException(
				`Usuario con ID ${userId} no encontrado`,
			);
		}
		return withAvatarPhotoUrl(updated);
	}

	async deleteAvatarPhoto(userId: string) {
		await this.ensureUserExists(userId);
		await this.prisma.userAvatarPhoto.deleteMany({
			where: { userId },
		});
		return { avatarPhotoUrl: null };
	}

	async getAvatarPhoto(userId: string, requestedVersion?: string) {
		const photo = await this.prisma.userAvatarPhoto.findUnique({
			where: { userId },
			select: { bytes: true, version: true },
		});
		if (!photo) {
			throw new NotFoundException('Foto de perfil no encontrada.');
		}
		const cacheControl =
			requestedVersion && requestedVersion === photo.version
				? 'private, max-age=86400'
				: 'private, no-store';
		return {
			bytes: Buffer.from(photo.bytes),
			version: photo.version,
			cacheControl,
		};
	}

	private async normalizeAvatarPhoto(input: Buffer) {
		try {
			const image = sharp(input, {
				limitInputPixels: MAX_AVATAR_INPUT_PIXELS,
				failOn: 'warning',
			});
			const { format, pages } = await image.metadata();
			if (
				(format !== 'jpeg' && format !== 'png' && format !== 'webp') ||
				(pages ?? 1) > 1
			) {
				throw new Error('Unsupported avatar image');
			}

			const bytes = await image
				.rotate()
				.resize({
					width: AVATAR_PHOTO_SIZE,
					height: AVATAR_PHOTO_SIZE,
					fit: 'cover',
					position: 'centre',
				})
				.webp({ quality: AVATAR_PHOTO_QUALITY })
				.toBuffer();

			if (bytes.length > MAX_AVATAR_OUTPUT_BYTES) {
				throw new Error(
					'Normalized avatar exceeds the byte limit',
				);
			}
			return Uint8Array.from(bytes);
		} catch {
			throw new BadRequestException(
				'La foto de perfil debe ser una imagen JPG, PNG o WEBP válida.',
			);
		}
	}

	async update(
		id: string,
		updateData: UpdateUserDto,
		requester?: ActiveUser,
	) {
		const user = await this.ensureUserExists(id);

		if (
			requester &&
			requester.id === id &&
			updateData.isActive === false
		) {
			throw new ForbiddenException(
				'No puede desactivar su propia cuenta.',
			);
		}

		if (requester) {
			if (requester.role === Role.MANAGER) {
				// Manager can edit any user
			} else if (requester.role === Role.DEPARTMENT_HEAD) {
				if (user.role !== Role.MEMBER) {
					throw new ForbiddenException(
						'No tiene permisos para editar este usuario.',
					);
				}
				await this.ensureHeadCanManageDepartment(
					requester.id,
					user.departmentId,
					'No tiene permisos para editar este usuario.',
				);
			} else {
				throw new ForbiddenException(
					'No tiene permisos para editar este usuario.',
				);
			}
		}

		const isPasswordUpdated = Boolean(updateData.password);
		const isDeactivating = updateData.isActive === false;
		const prismaUpdateData: Prisma.UserUpdateInput = { ...updateData };
		if (updateData.password) {
			prismaUpdateData.password = await bcrypt.hash(
				updateData.password,
				10,
			);
			prismaUpdateData.tokenVersion = { increment: 1 };
		} else if (isDeactivating) {
			prismaUpdateData.tokenVersion = { increment: 1 };
		}

		try {
			await this.prisma.$transaction(async (tx) => {
				if (isPasswordUpdated || isDeactivating) {
					const now = new Date();
					if (isPasswordUpdated) {
						await tx.passwordResetToken.updateMany({
							where: { userId: id, usedAt: null },
							data: { usedAt: now },
						});
					}
					await tx.refreshToken.updateMany({
						where: { userId: id, revokedAt: null },
						data: { revokedAt: now },
					});
				}
				await tx.user.update({
					where: { id },
					data: prismaUpdateData,
				});
			});
			return { success: true };
		} catch (error: any) {
			if (error.code === 'P2002') {
				throw new ConflictException(
					'El correo ya está en uso por otro usuario',
				);
			}
			throw error;
		}
	}

	async changeRole(
		id: string,
		dto: ChangeRoleDto,
		requester?: ActiveUser,
	) {
		if (requester && requester.id === id) {
			throw new ForbiddenException(
				'No puede cambiar su propio rol.',
			);
		}

		const user = await this.prisma.user.findUnique({
			where: { id },
			include: { headedDepartments: { select: { id: true } } },
		});

		if (!user) {
			throw new NotFoundException('El usuario especificado no existe');
		}

		const newRole = dto.role;
		const oldRole = user.role;

		if (newRole === Role.TECHNICIAN) {
			if (!dto.specialties || dto.specialties.length === 0) {
				throw new BadRequestException(
					'Debe proporcionar al menos una especialidad al cambiar al rol de TÉCNICO',
				);
			}
		}

		if (newRole === Role.DEPARTMENT_HEAD) {
			if (!user.departmentId) {
				throw new BadRequestException(
					'El usuario debe pertenecer a un departamento para ser Jefe de Departamento',
				);
			}
		}

		return await this.prisma.$transaction(async (tx) => {
			// 1. Handle leaving previous role
			if (
				oldRole === Role.DEPARTMENT_HEAD &&
				newRole !== Role.DEPARTMENT_HEAD
			) {
				if ((user.headedDepartments?.length ?? 0) > 0) {
					await tx.department.updateMany({
						where: { headUserId: id },
						data: { headUserId: null },
					});
				}
			}

			if (oldRole === Role.TECHNICIAN && newRole !== Role.TECHNICIAN) {
				// Clear specialty & unassign active reports
				const activeReports = await tx.report.findMany({
					where: {
						assignedToId: id,
						status: {
							in: [
								ReportStatus.ASSIGNED,
								ReportStatus.IN_PROGRESS,
							],
						},
					},
					select: { id: true },
				});

				if (activeReports.length > 0) {
					await tx.report.updateMany({
						where: { id: { in: activeReports.map((r) => r.id) } },
						data: {
							assignedToId: null,
							status: ReportStatus.APPROVED,
						},
					});
				}

				await tx.report.updateMany({
					where: { assignedToId: id },
					data: { assignedToId: null },
				});
			}

			// 2. Handle entering new role
			if (newRole === Role.DEPARTMENT_HEAD && user.departmentId) {
				const currentDept = await tx.department.findUnique({
					where: { id: user.departmentId },
				});

				if (currentDept?.headUserId && currentDept.headUserId !== id) {
					await downgradeHeadIfNoRemainingDepartments(
						tx,
						currentDept.headUserId,
						user.departmentId,
					);
				}

				await tx.department.update({
					where: { id: user.departmentId },
					data: { headUserId: id },
				});
			}

			const updatedSpecialties =
				newRole === Role.TECHNICIAN ? (dto.specialties ?? []) : [];

			// 3. Update user role and specialty
			return await tx.user.update({
				where: { id },
				data: {
					role: newRole,
					specialties: updatedSpecialties,
				},
				select: {
					id: true,
					name: true,
					email: true,
					role: true,
					departmentId: true,
					specialties: true,
				},
			});
		});
	}

	async assignDepartment(id: string, departmentId: string | null) {
		await this.ensureUserExists(id);

		if (departmentId) {
			const deptExists = await this.prisma.department.findUnique({
				where: { id: departmentId },
			});
			if (!deptExists) {
				throw new NotFoundException(
					'El departamento especificado no existe',
				);
			}
		}

		// Membership (`user.departmentId`) is decoupled from leadership (`Department.headUserId`).
		return await this.prisma.user.update({
			where: { id },
			data: { departmentId },
			include: {
				department: true,
				headedDepartments: {
					select: { id: true, name: true },
					orderBy: { name: 'asc' },
				},
			},
		});
	}

	async deactivate(id: string, requester: ActiveUser) {
		if (requester.id === id) {
			throw new ForbiddenException(
				'No puede desactivar su propia cuenta.',
			);
		}

		const user = await this.ensureUserExists(id);

		if (requester.role !== Role.MANAGER) {
			if (user.role !== Role.MEMBER) {
				throw new ForbiddenException(
					'No tiene permisos para desactivar este usuario.',
				);
			}
			await this.ensureHeadCanManageDepartment(
				requester.id,
				user.departmentId,
				'No tiene permisos para desactivar este usuario.',
			);
		}

		return await this.prisma.$transaction(async (tx) => {
			const now = new Date();
			await tx.passwordResetToken.updateMany({
				where: { userId: id, usedAt: null },
				data: { usedAt: now },
			});
			await tx.refreshToken.updateMany({
				where: { userId: id, revokedAt: null },
				data: { revokedAt: now },
			});
			return tx.user.update({
				where: { id },
				data: {
					isActive: false,
					tokenVersion: { increment: 1 },
				},
				select: { id: true, name: true, isActive: true },
			});
		});
	}

	async activate(id: string, requester: ActiveUser) {
		const user = await this.ensureUserExists(id);

		if (requester.role !== Role.MANAGER) {
			if (user.role !== Role.MEMBER) {
				throw new ForbiddenException(
					'No tiene permisos para activar este usuario.',
				);
			}
			await this.ensureHeadCanManageDepartment(
				requester.id,
				user.departmentId,
				'No tiene permisos para activar este usuario.',
			);
		}

		return await this.prisma.user.update({
			where: { id },
			data: { isActive: true },
			select: { id: true, name: true, isActive: true },
		});
	}

	async findTechnicians(filters: TechnicianFiltersDto) {
		const page = filters.page ?? 1;
		const limit = filters.limit ?? 10;
		const skip = (page - 1) * limit;

		const where = {
			isActive: true,
			role: Role.TECHNICIAN,

			...(filters.specialty && {
				specialties: { has: filters.specialty },
			}),

			...(filters.search && {
				OR: [
					{ name: { contains: filters.search, mode: 'insensitive' as const } },
					{ email: { contains: filters.search, mode: 'insensitive' as const } },
				],
			}),
		};

		const [data, total] = await this.prisma.$transaction([
			this.prisma.user.findMany({
				where,
				skip,
				take: limit,
				select: {
					id: true,
					name: true,
					email: true,
					avatar: true,
					avatarPhoto: { select: { version: true } },
					specialties: true,
					isActive: true,
				},
				orderBy: {
					name: 'asc',
				},
			}),

			this.prisma.user.count({
				where,
			}),
		]);

		return {
			data: data.map(withAvatarPhotoUrl),
			meta: {
				total,
				page,
				limit,
				lastPage: Math.ceil(total / limit),
				specialty: filters.specialty ?? 'ALL',
			},
		};
	}
	private async ensureUserExists(id: string) {
		const user = await this.prisma.user.findUnique({ where: { id } });
		if (!user)
			throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
		return user;
	}

	private async ensureHeadCanManageDepartment(
		headUserId: string,
		targetDepartmentId: string | null | undefined,
		forbiddenMessage: string,
	) {
		if (!targetDepartmentId) {
			throw new ForbiddenException(forbiddenMessage);
		}
		const headedIds = await getHeadedDepartmentIds(this.prisma, headUserId);
		if (!headedIds.includes(targetDepartmentId)) {
			throw new ForbiddenException(forbiddenMessage);
		}
	}
}
