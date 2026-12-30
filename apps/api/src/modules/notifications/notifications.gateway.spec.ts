import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { jwtVerify } from 'jose';
import { NotificationsGateway } from './notifications.gateway';
import { PrismaService } from '@/prisma/prisma.service';

jest.mock('jose', () => ({
	jwtVerify: jest.fn(),
}));

interface Deferred<T> {
	promise: Promise<T>;
	resolve: (value: T | PromiseLike<T>) => void;
	reject: (reason?: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
	let resolve!: (value: T | PromiseLike<T>) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

interface MockSocket {
	id: string;
	handshake: {
		auth: { token?: string };
		headers: { authorization?: string };
	};
	data: Record<string, any>;
	rooms: Set<string>;
	join: jest.Mock<Promise<void>, [string]>;
	leave: jest.Mock<Promise<void>, [string]>;
	emit: jest.Mock<void, [string, unknown]>;
	disconnect: jest.Mock<void, [boolean?]>;
}

function createMockSocket(
	id: string,
	options?: {
		token?: string;
		data?: Record<string, any>;
	},
): MockSocket {
	const rooms = new Set<string>();
	return {
		id,
		handshake: {
			auth: options?.token ? { token: options.token } : {},
			headers: {},
		},
		data: options?.data ? { ...options.data } : {},
		rooms,
		join: jest.fn(async (room: string) => {
			rooms.add(room);
		}),
		leave: jest.fn(async (room: string) => {
			rooms.delete(room);
		}),
		emit: jest.fn(),
		disconnect: jest.fn(),
	};
}

function createAccountRow(overrides: {
	id: string;
	role?: Role;
	departmentId?: string | null;
	isActive?: boolean;
}) {
	return {
		id: overrides.id,
		email: `${overrides.id}@cucsur.udg.mx`,
		name: `User ${overrides.id}`,
		role: overrides.role ?? Role.TECHNICIAN,
		isActive: overrides.isActive ?? true,
		departmentId: overrides.departmentId ?? 'dept-1',
		headedDepartments: [],
	};
}

describe('NotificationsGateway (CUCSUR-SEC-002 A05 timing regressions)', () => {
	const T0 = 1_700_000_000_000;
	const originalJwtSecret = process.env.JWT_SECRET;
	const mockedJwtVerify = jwtVerify as jest.Mock;

	let gateway: NotificationsGateway;
	let prisma: {
		user: {
			findUnique: jest.Mock;
			findMany: jest.Mock;
		};
	};
	let sockets: MockSocket[];
	let dateNowSpy: jest.SpyInstance<number, []>;

	beforeEach(async () => {
		process.env.JWT_SECRET = 'test-jwt-secret-cucsur';
		sockets = [];
		dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(T0);

		prisma = {
			user: {
				findUnique: jest.fn(),
				findMany: jest.fn(),
			},
		};

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				NotificationsGateway,
				{
					provide: PrismaService,
					useValue: prisma,
				},
			],
		}).compile();

		gateway = module.get<NotificationsGateway>(NotificationsGateway);
		gateway.server = {
			fetchSockets: jest.fn(async () => sockets),
		} as any;

		jest.clearAllMocks();
	});

	afterEach(() => {
		dateNowSpy.mockRestore();
		if (originalJwtSecret === undefined) {
			delete process.env.JWT_SECRET;
		} else {
			process.env.JWT_SECRET = originalJwtSecret;
		}
	});

	it('P1: disconnects a socket that expires during delivery in progress without emitting, while delivering to a valid control socket', async () => {
		const expiringSocket = createMockSocket('sock-expiring', {
			data: {
				authState: 'authenticated',
				expiresAtMs: T0 + 1_000,
				tokenVersion: 0,
				user: { id: 'user-expiring' },
			},
		});
		const controlSocket = createMockSocket('sock-control', {
			data: {
				authState: 'authenticated',
				expiresAtMs: T0 + 60_000,
				tokenVersion: 0,
				user: { id: 'user-control' },
			},
		});
		sockets.push(expiringSocket, controlSocket);

		const findManyDeferred = createDeferred<ReturnType<typeof createAccountRow>[]>();
		prisma.user.findMany.mockReturnValueOnce(findManyDeferred.promise);

		const deliveryPromise = gateway.notifyRole(
			Role.TECHNICIAN,
			'report:updated',
			{ id: 'report-1' },
		);

		// Advance controlled clock past the expiring socket's expiresAtMs while DB lookup is paused.
		await Promise.resolve();
		dateNowSpy.mockReturnValue(T0 + 1_500);

		findManyDeferred.resolve([
			createAccountRow({ id: 'user-expiring', role: Role.TECHNICIAN }),
			createAccountRow({ id: 'user-control', role: Role.TECHNICIAN }),
		]);

		await deliveryPromise;

		expect(expiringSocket.disconnect).toHaveBeenCalledWith(true);
		expect(expiringSocket.emit).not.toHaveBeenCalled();

		expect(controlSocket.disconnect).not.toHaveBeenCalled();
		expect(controlSocket.emit).toHaveBeenCalledWith('report:updated', {
			id: 'report-1',
		});
	});

	it('P2: skips pending sockets during concurrent delivery without disconnecting them, then delivers once authentication completes', async () => {
		const pendingSocket = createMockSocket('sock-pending', {
			token: 'valid-jwt',
		});
		sockets.push(pendingSocket);

		mockedJwtVerify.mockResolvedValueOnce({
			payload: {
				id: 'user-pending',
				exp: Math.floor((T0 + 60_000) / 1000),
			},
		});

		const findUniqueDeferred = createDeferred<ReturnType<typeof createAccountRow> | null>();
		prisma.user.findUnique.mockReturnValueOnce(findUniqueDeferred.promise);

		const connectionPromise = gateway.handleConnection(pendingSocket as any);

		// Wait for jwtVerify microtask to complete so handleConnection is paused inside loadCurrentAccount.
		await Promise.resolve();
		await Promise.resolve();

		expect(pendingSocket.data.authState).toBe('pending');

		// Trigger concurrent delivery while handleConnection is still paused.
		await gateway.notifyRole(Role.TECHNICIAN, 'report:created', {
			id: 'report-during-pending',
		});

		expect(pendingSocket.emit).not.toHaveBeenCalled();
		expect(pendingSocket.disconnect).not.toHaveBeenCalled();
		expect(prisma.user.findMany).not.toHaveBeenCalled();

		// Resume handleConnection.
		findUniqueDeferred.resolve(
			createAccountRow({ id: 'user-pending', role: Role.TECHNICIAN }),
		);
		await connectionPromise;

		expect(pendingSocket.data.authState).toBe('authenticated');
		expect(pendingSocket.disconnect).not.toHaveBeenCalled();

		// Subsequent eligible delivery should reach the newly authenticated socket.
		prisma.user.findMany.mockResolvedValueOnce([
			createAccountRow({ id: 'user-pending', role: Role.TECHNICIAN }),
		]);

		await gateway.notifyRole(Role.TECHNICIAN, 'report:created', {
			id: 'report-after-auth',
		});

		expect(pendingSocket.disconnect).not.toHaveBeenCalled();
		expect(pendingSocket.emit).toHaveBeenCalledWith('report:created', {
			id: 'report-after-auth',
		});
	});

	it('fail-closed: disconnects and emits nothing to a socket missing authState and expiresAtMs', async () => {
		const malformedSocket = createMockSocket('sock-malformed', {
			data: {},
		});
		sockets.push(malformedSocket);

		await gateway.broadcast('system:notice', { message: 'test' });

		expect(malformedSocket.disconnect).toHaveBeenCalledWith(true);
		expect(malformedSocket.emit).not.toHaveBeenCalled();
		expect(prisma.user.findMany).not.toHaveBeenCalled();
	});

	it('CUCSUR-AUTH-045: disconnects authenticated sockets whose tokenVersion was revoked by a password reset', async () => {
		const staleSocket = createMockSocket('sock-stale-tv', {
			data: {
				authState: 'authenticated',
				expiresAtMs: T0 + 60_000,
				tokenVersion: 0,
				user: { id: 'user-reset' },
			},
		});
		const freshSocket = createMockSocket('sock-fresh-tv', {
			data: {
				authState: 'authenticated',
				expiresAtMs: T0 + 60_000,
				tokenVersion: 1,
				user: { id: 'user-reset' },
			},
		});
		sockets.push(staleSocket, freshSocket);

		prisma.user.findMany.mockResolvedValueOnce([
			{
				...createAccountRow({ id: 'user-reset', role: Role.MEMBER }),
				tokenVersion: 1,
			},
		]);

		await gateway.notifyUser('user-reset', { message: 'after reset' });

		expect(staleSocket.disconnect).toHaveBeenCalledWith(true);
		expect(staleSocket.emit).not.toHaveBeenCalled();
		expect(freshSocket.disconnect).not.toHaveBeenCalled();
		expect(freshSocket.emit).toHaveBeenCalledWith('notification', {
			message: 'after reset',
		});
	});

	it('CUCSUR-AUTH-045 fail-closed: disconnects authenticated socket missing tokenVersion without emitting', async () => {
		const missingTvSocket = createMockSocket('sock-missing-tv', {
			data: {
				authState: 'authenticated',
				expiresAtMs: T0 + 60_000,
				user: { id: 'user-missing-tv' },
			},
		});
		sockets.push(missingTvSocket);

		prisma.user.findMany.mockResolvedValueOnce([
			{
				...createAccountRow({ id: 'user-missing-tv', role: Role.MEMBER }),
				tokenVersion: 0,
			},
		]);

		await gateway.notifyUser('user-missing-tv', { message: 'secret' });

		expect(missingTvSocket.disconnect).toHaveBeenCalledWith(true);
		expect(missingTvSocket.emit).not.toHaveBeenCalled();
	});
});
