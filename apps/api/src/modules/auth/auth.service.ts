import {
	Injectable,
	Logger,
	UnauthorizedException,
	BadRequestException,
	NotFoundException,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '@/prisma/prisma.service';
import { SignJWT, jwtVerify } from 'jose';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { Role, AccessCodeRole } from '@prisma/client';
import {
	AuthResponse,
	RefreshResponse,
	ApiSuccessResponse,
	ActiveSessionItem,
	ActiveSessionsResponse,
} from './entities/auth.entity';
import { ApiUser } from '../users/entities/user.entity';
import { downgradeHeadIfNoRemainingDepartments } from '@/common/utils/department-scope.util';
import { MailService } from '../mail/mail.service';
import { resolveJwtSecret } from '@/common/config/runtime-config';

const DEFAULT_EMAIL_VERIFICATION_TTL_HOURS = 24;
const DEFAULT_PASSWORD_RESET_TTL_MINUTES = 60;
const DEFAULT_PASSWORD_RESET_COOLDOWN_SECONDS = 60;
const DEFAULT_ACCESS_TOKEN_TTL = '15m';
const DEFAULT_REFRESH_TOKEN_TTL_DAYS = 30;
const DEFAULT_MAX_ACTIVE_SESSIONS = 5;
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

function generateRefreshToken(): { token: string; tokenHash: string } {
	const token = randomBytes(32).toString('base64url');
	return { token, tokenHash: hashToken(token) };
}

function getAccessTokenTtl(): string {
	const raw = process.env.ACCESS_TOKEN_TTL?.trim();
	return raw || DEFAULT_ACCESS_TOKEN_TTL;
}

function getRefreshTokenExpiry(now = new Date()): Date {
	const rawDays = Number(
		process.env.REFRESH_TOKEN_TTL_DAYS || DEFAULT_REFRESH_TOKEN_TTL_DAYS,
	);
	const days =
		Number.isFinite(rawDays) && rawDays > 0
			? rawDays
			: DEFAULT_REFRESH_TOKEN_TTL_DAYS;
	return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

function getMaxActiveSessions(): number {
	const raw = Number(
		process.env.MAX_ACTIVE_SESSIONS || DEFAULT_MAX_ACTIVE_SESSIONS,
	);
	return Number.isFinite(raw) && raw > 0
		? Math.floor(raw)
		: DEFAULT_MAX_ACTIVE_SESSIONS;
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
				avatarPhoto: { select: { version: true } },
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
			avatarPhoto,
			...userBase
		} = user;
		const userWithoutPassword = {
			...userBase,
			avatarPhotoUrl: avatarPhoto?.version
				? `/users/${user.id}/avatar-photo?v=${avatarPhoto.version}`
				: null,
		};

		const token = await this.signAccessToken({
			id: user.id,
			email: user.email,
			role: user.role,
			departmentId: user.department?.id ?? null,
			name: user.name,
			tokenVersion: tokenVersion ?? 0,
		});

		const { token: refreshToken, tokenHash } = generateRefreshToken();
		const familyId = randomUUID();
		const expiresAt = getRefreshTokenExpiry();
		const deviceLabel = dto.deviceLabel?.trim() || null;
		const maxActiveSessions = getMaxActiveSessions();

		const evictedFamilyIds = await this.prisma.$transaction(async (tx) => {
			const txNow = new Date();
			const activeRows = await tx.refreshToken.findMany({
				where: {
					userId: user.id,
					revokedAt: null,
					expiresAt: { gt: txNow },
				},
				select: { familyId: true, createdAt: true },
				orderBy: { createdAt: 'desc' },
			});

			const seenFamilies = new Set<string>();
			const evicted: string[] = [];
			const keepCount = Math.max(0, maxActiveSessions - 1);

			for (const row of activeRows) {
				if (seenFamilies.has(row.familyId)) continue;
				seenFamilies.add(row.familyId);
				if (seenFamilies.size > keepCount) {
					evicted.push(row.familyId);
				}
			}

			if (evicted.length > 0) {
				await tx.refreshToken.updateMany({
					where: {
						userId: user.id,
						familyId: { in: evicted },
						revokedAt: null,
					},
					data: { revokedAt: txNow },
				});
			}

			await tx.refreshToken.create({
				data: {
					userId: user.id,
					tokenHash,
					familyId,
					deviceLabel,
					expiresAt,
				},
			});

			return evicted;
		});

		if (evictedFamilyIds.length > 0) {
			this.logger.log(
				`Evicted ${evictedFamilyIds.length} oldest active session(s) for user ${user.id} (limit=${maxActiveSessions}): ${evictedFamilyIds.join(', ')}`,
			);
		}

		return {
			token,
			refreshToken,
			user: userWithoutPassword as ApiUser,
		};
	}

	async refresh(rawRefreshToken: string): Promise<RefreshResponse> {
		const trimmed = rawRefreshToken.trim();
		const invalidSessionMessage =
			'La sesión no es válida o ha expirado. Inicia sesión de nuevo.';
		if (!trimmed) {
			throw new UnauthorizedException(invalidSessionMessage);
		}

		const tokenHash = hashToken(trimmed);
		const now = new Date();

		const record = await this.prisma.refreshToken.findUnique({
			where: { tokenHash },
			include: {
				user: {
					select: {
						id: true,
						email: true,
						name: true,
						role: true,
						isActive: true,
						emailVerifiedAt: true,
						departmentId: true,
						tokenVersion: true,
					},
				},
			},
		});

		if (!record) {
			throw new UnauthorizedException(invalidSessionMessage);
		}

		if (!record.user.isActive || !record.user.emailVerifiedAt) {
			await this.prisma.refreshToken.updateMany({
				where: { familyId: record.familyId, revokedAt: null },
				data: { revokedAt: now },
			});
			throw new UnauthorizedException(invalidSessionMessage);
		}

		if (record.revokedAt) {
			if (record.replacedById) {
				await this.prisma.refreshToken.updateMany({
					where: { familyId: record.familyId, revokedAt: null },
					data: { revokedAt: now },
				});
				this.logger.warn(
					`Refresh token reuse detected for user ${record.userId} (family ${record.familyId}); revoked entire family.`,
				);
			}
			throw new UnauthorizedException(invalidSessionMessage);
		}

		if (now >= record.expiresAt) {
			throw new UnauthorizedException(invalidSessionMessage);
		}

		const nextId = randomUUID();
		const { token: nextRefreshToken, tokenHash: nextTokenHash } =
			generateRefreshToken();

		const rotation = await this.prisma.$transaction(async (tx) => {
			const txNow = new Date();
			const rotated = await tx.refreshToken.updateMany({
				where: {
					id: record.id,
					revokedAt: null,
					expiresAt: { gt: txNow },
				},
				data: {
					revokedAt: txNow,
					replacedById: nextId,
				},
			});

			if (rotated.count !== 1) {
				return { ok: false as const, reason: 'conflict' as const };
			}

			const currentUser = await tx.user.findUnique({
				where: { id: record.userId },
				select: {
					id: true,
					email: true,
					name: true,
					role: true,
					isActive: true,
					emailVerifiedAt: true,
					departmentId: true,
					tokenVersion: true,
				},
			});

			if (
				!currentUser ||
				!currentUser.isActive ||
				!currentUser.emailVerifiedAt
			) {
				return { ok: false as const, reason: 'inactive' as const };
			}

			await tx.refreshToken.create({
				data: {
					id: nextId,
					userId: currentUser.id,
					tokenHash: nextTokenHash,
					familyId: record.familyId,
					deviceLabel: record.deviceLabel,
					expiresAt: getRefreshTokenExpiry(txNow),
				},
			});

			return {
				ok: true as const,
				user: currentUser,
			};
		});

		if (!rotation.ok) {
			if (rotation.reason === 'conflict') {
				const latest = await this.prisma.refreshToken.findUnique({
					where: { id: record.id },
					select: { replacedById: true, familyId: true },
				});
				if (latest?.replacedById) {
					await this.prisma.refreshToken.updateMany({
						where: { familyId: latest.familyId, revokedAt: null },
						data: { revokedAt: new Date() },
					});
					this.logger.warn(
						`Concurrent refresh token reuse detected for user ${record.userId} (family ${latest.familyId}); revoked entire family.`,
					);
				}
			} else if (rotation.reason === 'inactive') {
				await this.prisma.refreshToken.updateMany({
					where: { familyId: record.familyId, revokedAt: null },
					data: { revokedAt: new Date() },
				});
			}
			throw new UnauthorizedException(invalidSessionMessage);
		}

		const token = await this.signAccessToken({
			id: rotation.user.id,
			email: rotation.user.email,
			role: rotation.user.role,
			departmentId: rotation.user.departmentId,
			name: rotation.user.name,
			tokenVersion: rotation.user.tokenVersion ?? 0,
		});

		return {
			token,
			refreshToken: nextRefreshToken,
		};
	}

	async logout(
		rawRefreshToken: string,
		logoutAll = false,
	): Promise<ApiSuccessResponse> {
		const trimmed = rawRefreshToken.trim();
		if (!trimmed) {
			return { success: true };
		}

		const tokenHash = hashToken(trimmed);
		const now = new Date();
		const record = await this.prisma.refreshToken.findUnique({
			where: { tokenHash },
			select: {
				id: true,
				userId: true,
				familyId: true,
				revokedAt: true,
				expiresAt: true,
			},
		});

		if (!record) {
			return { success: true };
		}

		if (logoutAll) {
			if (!record.revokedAt && now < record.expiresAt) {
				await this.prisma.$transaction(async (tx) => {
					await tx.user.update({
						where: { id: record.userId },
						data: { tokenVersion: { increment: 1 } },
					});
					await tx.refreshToken.updateMany({
						where: { userId: record.userId, revokedAt: null },
						data: { revokedAt: now },
					});
				});
			}
			return { success: true };
		}

		if (!record.revokedAt) {
			await this.prisma.refreshToken.updateMany({
				where: { familyId: record.familyId, revokedAt: null },
				data: { revokedAt: now },
			});
		}

		return { success: true };
	}

	async listSessions(
		userId: string,
		rawRefreshToken?: string,
	): Promise<ActiveSessionsResponse> {
		const now = new Date();
		let currentFamilyId: string | null = null;

		const trimmed = rawRefreshToken?.trim();
		if (trimmed) {
			const currentRecord = await this.prisma.refreshToken.findUnique({
				where: { tokenHash: hashToken(trimmed) },
				select: { userId: true, familyId: true },
			});
			if (currentRecord && currentRecord.userId === userId) {
				currentFamilyId = currentRecord.familyId;
			}
		}

		const rows = await this.prisma.refreshToken.findMany({
			where: {
				userId,
				revokedAt: null,
				expiresAt: { gt: now },
			},
			select: {
				familyId: true,
				deviceLabel: true,
				createdAt: true,
				expiresAt: true,
			},
			orderBy: { createdAt: 'desc' },
		});

		const seenFamilies = new Set<string>();
		const sessions: ActiveSessionItem[] = [];
		for (const row of rows) {
			if (seenFamilies.has(row.familyId)) continue;
			seenFamilies.add(row.familyId);
			sessions.push({
				familyId: row.familyId,
				deviceLabel: row.deviceLabel,
				createdAt: row.createdAt,
				expiresAt: row.expiresAt,
				isCurrent: row.familyId === currentFamilyId,
			});
		}

		sessions.sort((a, b) => {
			if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
			return b.createdAt.getTime() - a.createdAt.getTime();
		});

		return { sessions };
	}

	async revokeSession(
		userId: string,
		familyId: string,
	): Promise<ApiSuccessResponse> {
		const trimmed = familyId.trim();
		if (!trimmed) {
			throw new BadRequestException('La sesión especificada no es válida.');
		}

		await this.prisma.refreshToken.updateMany({
			where: {
				userId,
				familyId: trimmed,
				revokedAt: null,
			},
			data: { revokedAt: new Date() },
		});

		return { success: true };
	}

	private async signAccessToken(user: {
		id: string;
		email: string;
		role: Role;
		departmentId: string | null;
		name: string;
		tokenVersion: number;
	}): Promise<string> {
		return new SignJWT({
			id: user.id,
			email: user.email,
			role: user.role,
			departmentId: user.departmentId,
			fullName: user.name,
			tokenVersion: user.tokenVersion,
		})
			.setProtectedHeader({ alg: 'HS256' })
			.setIssuedAt()
			.setExpirationTime(getAccessTokenTtl())
			.sign(this.secret);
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

			await tx.refreshToken.updateMany({
				where: { userId: currentUser.id, revokedAt: null },
				data: { revokedAt: consumeNow },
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

	@Cron('15 3 * * *', { timeZone: 'America/Mexico_City' })
	async cleanupExpiredRefreshTokens(now = new Date()): Promise<number> {
		// Retain rotated/revoked rows until original expiry so reuse detection stays effective.
		const result = await this.prisma.refreshToken.deleteMany({
			where: { expiresAt: { lte: now } },
		});
		if (result.count > 0) {
			this.logger.log(
				`Cleaned up ${result.count} expired refresh tokens.`,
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
