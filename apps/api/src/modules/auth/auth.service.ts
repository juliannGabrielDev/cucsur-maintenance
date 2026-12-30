import {
	Injectable,
	Logger,
	UnauthorizedException,
	BadRequestException,
	NotFoundException,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '@/prisma/prisma.service';
import { SignJWT, jwtVerify } from 'jose';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Role, AccessCodeRole } from '@prisma/client';
import { AuthResponse, ApiSuccessResponse } from './entities/auth.entity';
import { ApiUser } from '../users/entities/user.entity';
import { downgradeHeadIfNoRemainingDepartments } from '@/common/utils/department-scope.util';
import { MailService } from '../mail/mail.service';
import { resolveJwtSecret } from '@/common/config/runtime-config';

const DEFAULT_EMAIL_VERIFICATION_TTL_HOURS = 24;
const DEFAULT_PASSWORD_RESET_TTL_MINUTES = 60;
const DEFAULT_PASSWORD_RESET_COOLDOWN_SECONDS = 60;
const FORGOT_PASSWORD_GENERIC_MESSAGE =
	'Si el correo está registrado y activo, recibirás un enlace para restablecer tu contraseña.';

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

function generateVerificationToken(): { token: string; tokenHash: string } {
	const token = randomBytes(32).toString('hex');
	return { token, tokenHash: hashToken(token) };
}

function generatePasswordResetToken(): { token: string; tokenHash: string } {
	const token = randomBytes(32).toString('base64url');
	return { token, tokenHash: hashToken(token) };
}

function getVerificationExpiry(now = new Date()): Date {
	const rawHours = Number(
		process.env.EMAIL_VERIFICATION_TTL_HOURS ||
			DEFAULT_EMAIL_VERIFICATION_TTL_HOURS,
	);
	const hours =
		Number.isFinite(rawHours) && rawHours > 0
			? rawHours
			: DEFAULT_EMAIL_VERIFICATION_TTL_HOURS;
	return new Date(now.getTime() + hours * 60 * 60 * 1000);
}

function getPasswordResetTtlMinutes(): number {
	const rawMinutes = Number(
		process.env.PASSWORD_RESET_TTL_MINUTES ||
			DEFAULT_PASSWORD_RESET_TTL_MINUTES,
	);
	return Number.isFinite(rawMinutes) && rawMinutes > 0
		? Math.floor(rawMinutes)
		: DEFAULT_PASSWORD_RESET_TTL_MINUTES;
}

function getPasswordResetCooldownSeconds(): number {
	const raw = process.env.PASSWORD_RESET_COOLDOWN_SECONDS;
	if (raw === undefined || raw.trim() === '') {
		return DEFAULT_PASSWORD_RESET_COOLDOWN_SECONDS;
	}
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed >= 0
		? Math.floor(parsed)
		: DEFAULT_PASSWORD_RESET_COOLDOWN_SECONDS;
}

@Injectable()
export class AuthService {
	private readonly logger = new Logger(AuthService.name);
	private readonly secret: Uint8Array;

	constructor(
		private prisma: PrismaService,
		private mailService: MailService,
	) {
		this.secret = new TextEncoder().encode(resolveJwtSecret());
	}

	async login(dto: LoginDto): Promise<AuthResponse> {
		const normalizedEmail = dto.email.trim().toLowerCase();
		const user = await this.prisma.user.findUnique({
			where: { email: normalizedEmail },
			select: {
				id: true,
				email: true,
				name: true,
				role: true,
				isActive: true,
				emailVerifiedAt: true,
				avatar: true,
				specialties: true,
				department: {
					select: {
						id: true,
						name: true,
					},
				},
				headedDepartments: {
					select: {
						id: true,
						name: true,
					},
					orderBy: { name: 'asc' },
				},
				createdAt: true,
				password: true,
				tokenVersion: true,
			},
		});

		if (!user) {
			throw new UnauthorizedException(
				'El correo electrónico o la contraseña son incorrectos.',
			);
		}

		if (!user.isActive) {
			throw new UnauthorizedException(
				'Su cuenta está inactiva. Por favor, contacte al administrador.',
			);
		}

		if (!user.emailVerifiedAt) {
			throw new UnauthorizedException(
				'Debes verificar tu correo electrónico antes de iniciar sesión.',
			);
		}

		const isPasswordValid = await bcrypt.compare(
			dto.password,
			user.password,
		);

		if (!isPasswordValid) {
			throw new UnauthorizedException(
				'El correo electrónico o la contraseña son incorrectos.',
			);
		}

		const {
			password,
			tokenVersion,
			...userWithoutPassword
		} = user;

		const token = await new SignJWT({
			id: user.id,
			email: user.email,
			role: user.role,
			departmentId: user.department?.id ?? null,
			fullName: user.name,
			tokenVersion: tokenVersion ?? 0,
		})
			.setProtectedHeader({ alg: 'HS256' })
			.setIssuedAt()
			.setExpirationTime('7d')
			.sign(this.secret);

		return {
			token: token,
			user: userWithoutPassword as ApiUser,
		};
	}

	async register(dto: RegisterDto): Promise<ApiSuccessResponse> {
		const normalizedEmail = dto.email.trim().toLowerCase();
		const existingUser = await this.prisma.user.findUnique({
			where: { email: normalizedEmail },
		});

		if (existingUser) {
			throw new BadRequestException(
				'El correo electrónico ya está registrado.',
			);
		}

		const hashedPassword = await bcrypt.hash(dto.password, 10);
		const { token, tokenHash } = generateVerificationToken();
		const expiresAt = getVerificationExpiry();

		if (dto.accessCode) {
			await this.prisma.$transaction(async (tx) => {
				const accessCode = await tx.accessCode.findUnique({
					where: { code: dto.accessCode },
				});

				if (!accessCode) {
					throw new BadRequestException(
						'El código de acceso no es válido.',
					);
				}

				if (new Date() > accessCode.expiresAt) {
					throw new BadRequestException(
						'El código de acceso ha expirado.',
					);
				}

				if (accessCode.currentUses >= accessCode.maxUses) {
					throw new BadRequestException(
						'El código de acceso ha superado su límite de usos.',
					);
				}

				let role: Role;
				let specialties: string[] = [];
				let departmentId: string | null = null;

				if (accessCode.role === AccessCodeRole.TECHNICIAN) {
					role = Role.TECHNICIAN;
					if (!dto.specialties || dto.specialties.length === 0) {
						throw new BadRequestException(
							'Debe proporcionar al menos una especialidad para el técnico.',
						);
					}
					specialties = dto.specialties;
				} else if (accessCode.role === AccessCodeRole.DEPARTMENT_HEAD) {
					role = Role.DEPARTMENT_HEAD;
					departmentId = accessCode.departmentId;
				} else {
					throw new BadRequestException(
						'Rol de código de acceso no soportado.',
					);
				}

				// Defer access-code consumption and head reassignment until email verification
				const user = await tx.user.create({
					data: {
						name: dto.name,
						email: normalizedEmail,
						password: hashedPassword,
						role,
						specialties,
						departmentId,
						accessCodeId: accessCode.id,
						emailVerifiedAt: null,
					},
				});

				await tx.emailVerificationToken.create({
					data: {
						userId: user.id,
						tokenHash,
						expiresAt,
					},
				});
			});

			await this.mailService.sendVerificationEmail(
				normalizedEmail,
				token,
			);
			return { success: true };
		} else {
			// Flow 1: Conventional registration (defaults to MEMBER role)
			let departmentId = dto.departmentId || null;

			if (dto.enrollmentCode && !departmentId) {
				const department = await this.prisma.department.findUnique({
					where: { enrollmentCode: dto.enrollmentCode },
				});

				if (!department) {
					throw new BadRequestException(
						'El código de inscripción especificado no es válido.',
					);
				}
				departmentId = department.id;
			} else if (dto.departmentId) {
				const department = await this.prisma.department.findUnique({
					where: { id: dto.departmentId },
				});

				if (!department) {
					throw new NotFoundException(
						'El departamento especificado no existe.',
					);
				}

				if (!department.isPublic) {
					if (
						!department.enrollmentCode ||
						department.enrollmentCode !== dto.enrollmentCode
					) {
						throw new BadRequestException(
							'El código de inscripción para el departamento es incorrecto.',
						);
					}
				}
			}

			await this.prisma.$transaction(async (tx) => {
				const user = await tx.user.create({
					data: {
						name: dto.name,
						email: normalizedEmail,
						password: hashedPassword,
						role: Role.MEMBER,
						departmentId,
						emailVerifiedAt: null,
					},
				});

				await tx.emailVerificationToken.create({
					data: {
						userId: user.id,
						tokenHash,
						expiresAt,
					},
				});
			});

			await this.mailService.sendVerificationEmail(
				normalizedEmail,
				token,
			);
			return { success: true };
		}
	}

	async verifyEmail(rawToken: string): Promise<ApiSuccessResponse> {
		const tokenHash = hashToken(rawToken.trim());
		const now = new Date();

		await this.prisma.$transaction(async (tx) => {
			const record = await tx.emailVerificationToken.findUnique({
				where: { tokenHash },
				include: {
					user: {
						select: {
							id: true,
							role: true,
							departmentId: true,
							accessCodeId: true,
							emailVerifiedAt: true,
						},
					},
				},
			});

			if (!record) {
				throw new BadRequestException(
					'El enlace de verificación no es válido.',
				);
			}

			if (record.usedAt) {
				throw new BadRequestException(
					'El enlace de verificación ya fue utilizado.',
				);
			}

			if (now >= record.expiresAt) {
				throw new BadRequestException(
					'El enlace de verificación ha expirado.',
				);
			}

			const consumed = await tx.emailVerificationToken.updateMany({
				where: {
					id: record.id,
					usedAt: null,
					expiresAt: { gt: now },
				},
				data: { usedAt: now },
			});

			if (consumed.count !== 1) {
				throw new BadRequestException(
					'El enlace de verificación ya fue utilizado o ha expirado.',
				);
			}

			const { user } = record;
			if (user.emailVerifiedAt) {
				return;
			}

			if (user.accessCodeId) {
				const accessCode = await tx.accessCode.findUnique({
					where: { id: user.accessCodeId },
				});

				if (!accessCode) {
					throw new BadRequestException(
						'El código de acceso no es válido.',
					);
				}

				if (now > accessCode.expiresAt) {
					throw new BadRequestException(
						'El código de acceso ha expirado.',
					);
				}

				const incremented = await tx.accessCode.updateMany({
					where: {
						id: accessCode.id,
						expiresAt: { gt: now },
						currentUses: { lt: accessCode.maxUses },
					},
					data: {
						currentUses: { increment: 1 },
					},
				});

				if (incremented.count !== 1) {
					throw new BadRequestException(
						'El código de acceso ha superado su límite de usos o ha expirado.',
					);
				}

				if (user.role === Role.DEPARTMENT_HEAD && user.departmentId) {
					const targetDept = await tx.department.findUnique({
						where: { id: user.departmentId },
						select: { headUserId: true },
					});

					if (
						targetDept?.headUserId &&
						targetDept.headUserId !== user.id
					) {
						await downgradeHeadIfNoRemainingDepartments(
							tx,
							targetDept.headUserId,
							user.departmentId,
						);
					}

					await tx.department.update({
						where: { id: user.departmentId },
						data: { headUserId: user.id },
					});
				}
			}

			await tx.user.update({
				where: { id: user.id },
				data: { emailVerifiedAt: now },
			});
		});

		return { success: true };
	}

	async resendVerification(email: string): Promise<ApiSuccessResponse> {
		const normalizedEmail = email.trim().toLowerCase();
		const user = await this.prisma.user.findUnique({
			where: { email: normalizedEmail },
			select: { id: true, email: true, emailVerifiedAt: true },
		});

		if (!user || user.emailVerifiedAt) {
			return { success: true };
		}

		const now = new Date();
		const { token, tokenHash } = generateVerificationToken();
		const expiresAt = getVerificationExpiry(now);

		await this.prisma.$transaction(async (tx) => {
			await tx.emailVerificationToken.updateMany({
				where: { userId: user.id, usedAt: null },
				data: { usedAt: now },
			});

			await tx.emailVerificationToken.create({
				data: {
					userId: user.id,
					tokenHash,
					expiresAt,
				},
			});
		});

		await this.mailService.sendVerificationEmail(user.email, token);
		return { success: true };
	}

	async forgotPassword(email: string): Promise<ApiSuccessResponse> {
		const normalizedEmail = email.trim().toLowerCase();
		const genericResponse: ApiSuccessResponse = {
			success: true,
			message: FORGOT_PASSWORD_GENERIC_MESSAGE,
		};

		const user = await this.prisma.user.findUnique({
			where: { email: normalizedEmail },
			select: {
				id: true,
				email: true,
				isActive: true,
				emailVerifiedAt: true,
			},
		});

		if (!user || !user.isActive || !user.emailVerifiedAt) {
			return genericResponse;
		}

		const now = new Date();
		const ttlMinutes = getPasswordResetTtlMinutes();
		const cooldownSeconds = getPasswordResetCooldownSeconds();
		const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);
		const { token, tokenHash } = generatePasswordResetToken();

		const created = await this.prisma.$transaction(async (tx) => {
			if (cooldownSeconds > 0) {
				const recent = await tx.passwordResetToken.findFirst({
					where: {
						userId: user.id,
						usedAt: null,
						createdAt: {
							gt: new Date(now.getTime() - cooldownSeconds * 1000),
						},
					},
					select: { id: true },
				});
				if (recent) {
					return false;
				}
			}

			await tx.passwordResetToken.updateMany({
				where: { userId: user.id, usedAt: null },
				data: { usedAt: now },
			});

			await tx.passwordResetToken.create({
				data: {
					userId: user.id,
					tokenHash,
					expiresAt,
				},
			});
			return true;
		});

		if (!created) {
			return genericResponse;
		}

		// Dispatch asynchronously so response latency does not leak account existence.
		void Promise.resolve(
			this.mailService.sendPasswordResetEmail(
				user.email,
				token,
				ttlMinutes,
			),
		).catch((err) => {
			this.logger.warn(
				`Failed to send password reset email for user ${user.id}: ${String(err)}`,
			);
		});

		return genericResponse;
	}

	async resetPassword(
		rawToken: string,
		newPassword: string,
	): Promise<ApiSuccessResponse> {
		const tokenHash = hashToken(rawToken.trim());
		const preCheckNow = new Date();
		const invalidResetMessage =
			'El enlace de recuperación no es válido o ha expirado.';

		const existingRecord = await this.prisma.passwordResetToken.findUnique({
			where: { tokenHash },
			include: {
				user: {
					select: {
						id: true,
						email: true,
						isActive: true,
						emailVerifiedAt: true,
					},
				},
			},
		});

		if (
			!existingRecord ||
			existingRecord.usedAt ||
			preCheckNow >= existingRecord.expiresAt ||
			!existingRecord.user.isActive ||
			!existingRecord.user.emailVerifiedAt
		) {
			throw new BadRequestException(invalidResetMessage);
		}

		const hashedPassword = await bcrypt.hash(newPassword, 10);

		const { email, userId } = await this.prisma.$transaction(async (tx) => {
			// Re-capture time after bcrypt hashing so a token expiring mid-hash is rejected.
			const consumeNow = new Date();
			const consumed = await tx.passwordResetToken.updateMany({
				where: {
					id: existingRecord.id,
					usedAt: null,
					expiresAt: { gt: consumeNow },
				},
				data: { usedAt: consumeNow },
			});

			if (consumed.count !== 1) {
				throw new BadRequestException(invalidResetMessage);
			}

			const currentUser = await tx.user.findUnique({
				where: { id: existingRecord.userId },
				select: {
					id: true,
					email: true,
					isActive: true,
					emailVerifiedAt: true,
				},
			});

			if (
				!currentUser ||
				!currentUser.isActive ||
				!currentUser.emailVerifiedAt
			) {
				throw new BadRequestException(invalidResetMessage);
			}

			await tx.user.update({
				where: { id: currentUser.id },
				data: {
					password: hashedPassword,
					tokenVersion: { increment: 1 },
				},
			});

			await tx.passwordResetToken.updateMany({
				where: { userId: currentUser.id, usedAt: null },
				data: { usedAt: consumeNow },
			});

			return { userId: currentUser.id, email: currentUser.email };
		});

		void Promise.resolve(
			this.mailService.sendPasswordChangedNotice(email),
		).catch((err) => {
			this.logger.warn(
				`Failed to send password changed notice for user ${userId}: ${String(err)}`,
			);
		});

		return {
			success: true,
			message: 'Tu contraseña ha sido actualizada correctamente.',
		};
	}

	async validateAccessCode(code: string) {
		const accessCode = await this.prisma.accessCode.findUnique({
			where: { code },
			include: {
				department: {
					select: {
						name: true,
					},
				},
			},
		});

		if (!accessCode) {
			throw new BadRequestException('El código de acceso no es válido.');
		}

		if (new Date() > new Date(accessCode.expiresAt)) {
			throw new BadRequestException('El código de acceso ha vencido.');
		}

		if (accessCode.currentUses >= accessCode.maxUses) {
			throw new BadRequestException(
				'El código de acceso ha superado su límite de usos.',
			);
		}

		return {
			role: accessCode.role,
			departmentName: accessCode.department?.name || null,
		};
	}

	@Cron('0 3 * * *', { timeZone: 'America/Mexico_City' })
	async cleanupExpiredPasswordResetTokens(
		now = new Date(),
	): Promise<number> {
		const result = await this.prisma.passwordResetToken.deleteMany({
			where: {
				OR: [{ usedAt: { not: null } }, { expiresAt: { lte: now } }],
			},
		});
		if (result.count > 0) {
			this.logger.log(
				`Cleaned up ${result.count} used/expired password reset tokens.`,
			);
		}
		return result.count;
	}

	async verifyToken(token: string) {
		try {
			const { payload } = await jwtVerify(token, this.secret);
			return payload;
		} catch {
			throw new Error('Token is invalid or expired');
		}
	}
}
