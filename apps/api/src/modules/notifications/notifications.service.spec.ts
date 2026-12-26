import {
	BadRequestException,
	ConflictException,
	ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as dns from 'node:dns/promises';
import * as https from 'node:https';
import * as webPush from 'web-push';
import { SubscribeDto } from './dto/push-subscription.dto';
import { NotificationsService } from './notifications.service';
import { NotificationsGateway } from './notifications.gateway';
import { PrismaService } from '@/prisma/prisma.service';
import { Role } from '@prisma/client';

jest.mock('jose', () => ({
	jwtVerify: jest.fn(),
}));

jest.mock('node:dns/promises', () => ({
	lookup: jest.fn(),
}));

jest.mock('web-push', () => ({
	setVapidDetails: jest.fn(),
	sendNotification: jest.fn(),
}));

describe('NotificationsService (Web Push)', () => {
	let service: NotificationsService;

	const mockPrisma = {
		notification: {
			create: jest.fn(),
		},
		user: {
			findMany: jest.fn(),
		},
		pushSubscription: {
			findUnique: jest.fn(),
			upsert: jest.fn(),
			deleteMany: jest.fn(),
			findMany: jest.fn(),
			delete: jest.fn(),
			update: jest.fn(),
		},
	};

	const mockGateway = {
		notifyUser: jest.fn(),
		isUserOnline: jest.fn(),
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				NotificationsService,
				{
					provide: PrismaService,
					useValue: mockPrisma,
				},
				{
					provide: NotificationsGateway,
					useValue: mockGateway,
				},
			],
		}).compile();

		service = module.get<NotificationsService>(NotificationsService);
		jest.clearAllMocks();
		mockPrisma.pushSubscription.findUnique.mockResolvedValue(null);
		(dns.lookup as jest.Mock).mockResolvedValue([
			{ address: '142.250.190.78', family: 4 },
		]);
	});

	it('should upsert subscription on subscribe and accept expirationTime in ValidationPipe', async () => {
		const pipe = new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		});

		const browserJsonPayload = {
			endpoint: 'https://push.example.com/123',
			expirationTime: null,
			keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
		};

		const validated = await pipe.transform(browserJsonPayload, {
			type: 'body',
			metatype: SubscribeDto,
		});

		mockPrisma.pushSubscription.upsert.mockResolvedValue({ id: 'sub-1' });

		await service.subscribe('user-1', validated);

		expect(mockPrisma.pushSubscription.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				where: { endpoint: browserJsonPayload.endpoint },
			}),
		);
	});

	it('should delete subscription on unsubscribe', async () => {
		mockPrisma.pushSubscription.deleteMany.mockResolvedValue({ count: 1 });

		await service.unsubscribe('user-1', 'https://push.example.com/123');

		expect(mockPrisma.pushSubscription.deleteMany).toHaveBeenCalledWith({
			where: {
				userId: 'user-1',
				endpoint: 'https://push.example.com/123',
			},
		});
	});

	it('should delete expired subscription on 410 Gone', async () => {
		(service as any).vapidConfigured = true;
		mockPrisma.pushSubscription.findMany.mockResolvedValue([
			{ id: 'sub-dead', endpoint: 'https://push.example.com/dead', p256dh: 'k', auth: 'a' },
		]);
		mockPrisma.pushSubscription.delete.mockResolvedValue({});

		(webPush.sendNotification as jest.Mock).mockRejectedValueOnce({ statusCode: 410 });

		await service.sendPushToUser('user-1', { title: 'Test', body: 'Msg' });

		expect(mockPrisma.pushSubscription.delete).toHaveBeenCalledWith({
			where: { id: 'sub-dead' },
		});
	});

	it('should send notifications to all active users with the specified role', async () => {
		mockPrisma.user.findMany.mockResolvedValue([
			{ id: 'manager-1' },
			{ id: 'manager-2' },
		]);
		mockPrisma.notification.create.mockResolvedValue({ id: 'notif-1' });

		await service.createAndSendToRole(
			Role.MANAGER,
			'Alerta de prueba',
			'report-123',
		);

		expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
			where: { role: Role.MANAGER, isActive: true },
			select: { id: true },
		});
		expect(mockGateway.notifyUser).toHaveBeenCalledTimes(2);
		expect(mockPrisma.notification.create).toHaveBeenCalledWith({
			data: {
				userId: 'manager-1',
				message: 'Alerta de prueba',
				reportId: 'report-123',
			},
			include: { report: true },
		});
		expect(mockPrisma.notification.create).toHaveBeenCalledWith({
			data: {
				userId: 'manager-2',
				message: 'Alerta de prueba',
				reportId: 'report-123',
			},
			include: { report: true },
		});
	});

	it('should exclude specified user IDs when notifying by role', async () => {
		mockPrisma.user.findMany.mockResolvedValue([{ id: 'manager-2' }]);
		mockPrisma.notification.create.mockResolvedValue({ id: 'notif-2' });

		await service.createAndSendToRole(
			Role.MANAGER,
			'Alerta filtrada',
			'report-123',
			['manager-1'],
		);

		expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
			where: {
				role: Role.MANAGER,
				isActive: true,
				id: { notIn: ['manager-1'] },
			},
			select: { id: true },
		});
		expect(mockGateway.notifyUser).toHaveBeenCalledTimes(1);
	});

	it('should notify only active department heads for the target department excluding actor', async () => {
		mockPrisma.user.findMany.mockResolvedValue([{ id: 'head-1' }]);
		mockPrisma.notification.create.mockResolvedValue({ id: 'notif-3' });

		await service.createAndSendToDepartmentHead(
			'dept-1',
			'Nueva falla pendiente',
			'report-456',
			['creator-1'],
		);

		expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
			where: {
				role: Role.DEPARTMENT_HEAD,
				isActive: true,
				headedDepartments: { some: { id: 'dept-1' } },
				id: { notIn: ['creator-1'] },
			},
			select: { id: true },
		});
		expect(mockPrisma.notification.create).toHaveBeenCalledWith({
			data: {
				userId: 'head-1',
				message: 'Nueva falla pendiente',
				reportId: 'report-456',
			},
			include: { report: true },
		});
	});

	it('should reject non-HTTPS and private Web Push endpoints on subscribe', async () => {
		const baseKeys = { p256dh: 'p256dh-key', auth: 'auth-key' };

		await expect(
			service.subscribe('user-1', {
				endpoint: 'http://push.example.com/insecure',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://localhost:3000/push',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://192.168.1.10/push',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://127.0.0.2/push',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://[::1]/push',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://[::ffff:127.0.0.1]/push',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://[::ffff:169.254.169.254]/push',
				keys: baseKeys,
			}),
		).rejects.toThrow(BadRequestException);

		expect(mockPrisma.pushSubscription.upsert).not.toHaveBeenCalled();
	});

	it('should block disallowed Web Push endpoints before calling webPush.sendNotification', async () => {
		(service as any).vapidConfigured = true;
		mockPrisma.pushSubscription.findMany.mockResolvedValue([
			{
				id: 'sub-ssrf',
				endpoint: 'https://127.0.0.1/internal',
				p256dh: 'k',
				auth: 'a',
			},
		]);

		await service.sendPushToUser('user-1', { title: 'Test', body: 'Msg' });

		expect(webPush.sendNotification).not.toHaveBeenCalled();
	});

	it('should reject cross-user subscription endpoint collision with ConflictException', async () => {
		mockPrisma.pushSubscription.findUnique.mockResolvedValue({
			userId: 'other-user',
		});

		await expect(
			service.subscribe('user-1', {
				endpoint: 'https://push.example.com/shared',
				keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
			}),
		).rejects.toThrow(ConflictException);

		expect(mockPrisma.pushSubscription.upsert).not.toHaveBeenCalled();
	});

	it('should block sendPushToUser when DNS resolves to a private IP and pin agent for public IP', async () => {
		(service as any).vapidConfigured = true;
		mockPrisma.pushSubscription.findMany.mockResolvedValue([
			{
				id: 'sub-rebind',
				endpoint: 'https://rebind.example.com/push',
				p256dh: 'k',
				auth: 'a',
			},
		]);
		(dns.lookup as jest.Mock).mockResolvedValueOnce([
			{ address: '127.0.0.1', family: 4 },
		]);

		await service.sendPushToUser('user-1', { title: 'Test', body: 'Msg' });
		expect(webPush.sendNotification).not.toHaveBeenCalled();

		(dns.lookup as jest.Mock).mockResolvedValueOnce([
			{ address: '142.250.190.78', family: 4 },
		]);
		(webPush.sendNotification as jest.Mock).mockResolvedValueOnce({});
		mockPrisma.pushSubscription.update.mockResolvedValueOnce({});

		await service.sendPushToUser('user-1', { title: 'Test', body: 'Msg' });
		expect(webPush.sendNotification).toHaveBeenCalledWith(
			expect.any(Object),
			expect.any(String),
			expect.objectContaining({
				agent: expect.any(https.Agent),
			}),
		);
	});
});
