import {
	BadRequestException,
	ConflictException,
	Injectable,
	Logger,
	NotFoundException,
	OnModuleInit,
} from '@nestjs/common';
import * as dns from 'node:dns/promises';
import * as https from 'node:https';
import * as webPush from 'web-push';
import { PushSubscription, Role } from '@prisma/client';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { SubscribeDto } from './dto/push-subscription.dto';
import { PaginationDto } from '@/common/dto/pagination.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';

export interface PushPayload {
	title: string;
	body: string;
	reportId?: string | null;
	icon?: string;
	url?: string;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
	private readonly logger = new Logger(NotificationsService.name);
	private vapidConfigured = false;

	constructor(
		private readonly prisma: PrismaService,
		private readonly gateway: NotificationsGateway,
	) {}

	onModuleInit() {
		const subject = process.env.VAPID_SUBJECT;
		const publicKey = process.env.VAPID_PUBLIC_KEY;
		const privateKey = process.env.VAPID_PRIVATE_KEY;

		if (subject && publicKey && privateKey) {
			webPush.setVapidDetails(subject, publicKey, privateKey);
			this.vapidConfigured = true;
			this.logger.log('Web Push (VAPID) configurado correctamente');
		} else {
			this.logger.warn(
				'Variables VAPID no configuradas (VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY). Web Push inactivo.',
			);
		}
	}

	async create(createNotificationDto: CreateNotificationDto) {
		const { message, userId, reportId } = createNotificationDto;

		const notification = await this.prisma.notification.create({
			data: {
				message,
				userId,
				reportId,
			},
			include: {
				report: true,
			},
		});

		// Emisión en tiempo real al usuario destinatario
		await this.gateway.notifyUser(userId, notification);

		// Web Push en background para que el sistema operativo notifique al usuario (incluso minimizado)
		if (this.vapidConfigured) {
			this.sendPushToUser(userId, {
				title: 'Nueva notificación',
				body: message,
				reportId,
				url: reportId
					? `/technician/reports/${reportId}`
					: '/technician/notifications',
			}).catch((err) => {
				this.logger.error(`Error no fatal en push background: ${err?.message}`);
			});
		}

		return notification;
	}

	async createAndSend(userId: string, message: string, reportId?: string) {
		return this.create({ userId, message, reportId });
	}

	async createAndSendToRole(
		role: Role,
		message: string,
		reportId?: string,
		excludeUserIds: string[] = [],
	) {
		const users = await this.prisma.user.findMany({
			where: {
				role,
				isActive: true,
				...(excludeUserIds.length > 0
					? { id: { notIn: excludeUserIds } }
					: {}),
			},
			select: { id: true },
		});

		return Promise.allSettled(
			users.map((user) => this.createAndSend(user.id, message, reportId)),
		);
	}

	async createAndSendToDepartmentHead(
		departmentId: string,
		message: string,
		reportId?: string,
		excludeUserIds: string[] = [],
	) {
		const heads = await this.prisma.user.findMany({
			where: {
				role: Role.DEPARTMENT_HEAD,
				isActive: true,
				headedDepartments: { some: { id: departmentId } },
				...(excludeUserIds.length > 0
					? { id: { notIn: excludeUserIds } }
					: {}),
			},
			select: { id: true },
		});

		return Promise.allSettled(
			heads.map((head) => this.createAndSend(head.id, message, reportId)),
		);
	}

	notifyRole(role: string, event: string, data: unknown) {
		Promise.resolve(this.gateway.notifyRole(role, event, data)).catch(
			(err) => {
				this.logger.error(
					`Error no fatal emitiendo evento a rol ${role}: ${err?.message}`,
				);
			},
		);
	}

	notifyDepartment(departmentId: string, event: string, data: unknown) {
		Promise.resolve(
			this.gateway.notifyDepartment(departmentId, event, data),
		).catch((err) => {
			this.logger.error(
				`Error no fatal emitiendo evento a departamento ${departmentId}: ${err?.message}`,
			);
		});
	}

	async findAll(pagination: PaginationDto, userId: string) {
		const { page = 1, limit = 10 } = pagination;
		const skip = (page - 1) * limit;

		const where = { userId };

		const [data, total] = await Promise.all([
			this.prisma.notification.findMany({
				where,
				skip,
				take: limit,
				orderBy: {
					createdAt: 'desc',
				},
				include: {
					report: {
						select: {
							id: true,
							type: true,
							category: true,
							subject: true,
						},
					},
				},
			}),
			this.prisma.notification.count({ where }),
		]);

		const lastPage = Math.ceil(total / limit) || 1;

		return {
			data,
			meta: {
				total,
				page,
				limit,
				lastPage,
				hasNextPage: page < Math.ceil(total / limit),
				hasPreviousPage: page > 1,
			},
		};
	}

	async findOne(id: string, userId: string) {
		const notification = await this.prisma.notification.findFirst({
			where: { id, userId },
			include: {
				report: true,
			},
		});

		if (!notification) {
			throw new NotFoundException('Notificación no encontrada');
		}

		return notification;
	}

	async markAsRead(id: string, userId: string) {
		const notification = await this.prisma.notification.findFirst({
			where: { id, userId },
		});

		if (!notification) {
			throw new NotFoundException('Notificación no encontrada');
		}

		return this.prisma.notification.update({
			where: { id },
			data: { read: true },
			include: {
				report: true,
			},
		});
	}

	async markAllAsRead(userId: string) {
		const result = await this.prisma.notification.updateMany({
			where: { userId, read: false },
			data: { read: true },
		});

		return {
			success: true,
			updated: result.count,
		};
	}

	async getUnreadCount(userId: string) {
		const count = await this.prisma.notification.count({
			where: {
				userId,
				read: false,
			},
		});

		return { count };
	}

	async removeOne(id: string, userId: string) {
		const notification = await this.prisma.notification.findFirst({
			where: { id, userId },
		});

		if (!notification) {
			throw new NotFoundException('Notificación no encontrada');
		}

		return this.prisma.notification.delete({
			where: { id },
		});
	}

	async removeAll(userId: string) {
		return this.prisma.notification.deleteMany({
			where: {
				userId,
			},
		});
	}

	async subscribe(userId: string, dto: SubscribeDto) {
		if (!this.isAllowedPushEndpoint(dto.endpoint)) {
			throw new BadRequestException(
				'El endpoint de Web Push debe usar HTTPS y no apuntar a destinos privados.',
			);
		}

		const existing = await this.prisma.pushSubscription.findUnique({
			where: { endpoint: dto.endpoint },
			select: { userId: true },
		});

		if (existing && existing.userId !== userId) {
			throw new ConflictException(
				'Este endpoint de Web Push ya está registrado por otro usuario.',
			);
		}

		return this.prisma.pushSubscription.upsert({
			where: { endpoint: dto.endpoint },
			create: {
				userId,
				endpoint: dto.endpoint,
				p256dh: dto.keys.p256dh,
				auth: dto.keys.auth,
				lastUsedAt: new Date(),
			},
			update: {
				p256dh: dto.keys.p256dh,
				auth: dto.keys.auth,
				lastUsedAt: new Date(),
			},
		});
	}

	async unsubscribe(userId: string, endpoint: string) {
		return this.prisma.pushSubscription.deleteMany({
			where: { userId, endpoint },
		});
	}

	async sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
		if (!this.vapidConfigured) return;

		const subscriptions = await this.prisma.pushSubscription.findMany({
			where: { userId, user: { isActive: true } },
		});

		if (subscriptions.length === 0) return;

		await Promise.allSettled(
			subscriptions.map((sub) => this.sendSinglePush(sub, payload)),
		);
	}

	private async sendSinglePush(
		sub: PushSubscription,
		payload: PushPayload,
	): Promise<void> {
		if (!this.isAllowedPushEndpoint(sub.endpoint)) {
			this.logger.warn(
				`Endpoint Web Push bloqueado por política de destino: ${sub.endpoint}`,
			);
			return;
		}

		const pinnedAgent = await this.createPinnedPushAgent(sub.endpoint);
		if (!pinnedAgent) {
			this.logger.warn(
				`Endpoint Web Push bloqueado por resolución DNS insegura: ${sub.endpoint}`,
			);
			return;
		}

		try {
			await webPush.sendNotification(
				{
					endpoint: sub.endpoint,
					keys: { p256dh: sub.p256dh, auth: sub.auth },
				},
				JSON.stringify(payload),
				{
					TTL: 60 * 60 * 24, // 24 horas de vigencia en el push service
					urgency: 'high',
					agent: pinnedAgent,
				},
			);

			await this.prisma.pushSubscription
				.update({
					where: { id: sub.id },
					data: { lastUsedAt: new Date() },
				})
				.catch(() => {});
		} catch (error: any) {
			const statusCode = error?.statusCode;

			// 404 / 410 = suscripción eliminada, permiso revocado o expirado
			if (statusCode === 404 || statusCode === 410) {
				await this.prisma.pushSubscription
					.delete({ where: { id: sub.id } })
					.catch(() => {});
				this.logger.warn(`Suscripción Web Push expirada eliminada: ${sub.endpoint}`);
				return;
			}

			this.logger.error(
				`Error enviando push (${statusCode ?? 'desconocido'}): ${error?.message}`,
			);
		}
	}

	private async createPinnedPushAgent(
		endpoint: string,
	): Promise<https.Agent | null> {
		let url: URL;
		try {
			url = new URL(endpoint);
		} catch {
			return null;
		}

		const rawHost = url.hostname.toLowerCase();
		const host =
			rawHost.startsWith('[') && rawHost.endsWith(']')
				? rawHost.slice(1, -1)
				: rawHost;

		let resolved: Array<{ address: string; family: number }>;
		try {
			resolved = await dns.lookup(host, { all: true, verbatim: true });
		} catch {
			return null;
		}

		if (
			resolved.length === 0 ||
			resolved.some((entry) => this.isDisallowedIp(entry.address))
		) {
			return null;
		}

		const pinned = resolved[0];
		return new https.Agent({
			lookup: (_hostname, _options, callback) => {
				callback(null, pinned.address, pinned.family);
			},
		});
	}

	private isDisallowedIp(host: string): boolean {
		const normalized = host.toLowerCase();
		if (
			normalized === 'localhost' ||
			normalized === '0.0.0.0' ||
			normalized.endsWith('.local') ||
			normalized === '::1' ||
			normalized === '::' ||
			normalized === '0:0:0:0:0:0:0:1'
		) {
			return true;
		}

		if (
			/^(fc|fd)[0-9a-f]{2}:/.test(normalized) ||
			/^fe[89ab][0-9a-f]:/.test(normalized) ||
			normalized.startsWith('::ffff:')
		) {
			return true;
		}

		if (
			/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(
				normalized,
			)
		) {
			return true;
		}

		return false;
	}

	private isAllowedPushEndpoint(endpoint: string): boolean {
		let url: URL;
		try {
			url = new URL(endpoint);
		} catch {
			return false;
		}

		if (url.protocol !== 'https:') return false;
		if (url.username || url.password) return false;

		const rawHost = url.hostname.toLowerCase();
		const host =
			rawHost.startsWith('[') && rawHost.endsWith(']')
				? rawHost.slice(1, -1)
				: rawHost;

		return !this.isDisallowedIp(host);
	}
}
