import {
	WebSocketGateway,
	WebSocketServer,
	OnGatewayConnection,
	OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Role } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { jwtVerify } from 'jose';
import { PrismaService } from '@/prisma/prisma.service';
import {
	INSECURE_JWT_SECRET_FALLBACK,
	buildCorsOriginCallback,
	parseAllowedOrigins,
} from '@/common/config/runtime-config';

export interface JwtSocketPayload {
	id: string;
	email: string;
	role: string;
	departmentId: string | null;
	fullName: string;
}

interface CurrentSocketAccount {
	id: string;
	email: string;
	name: string;
	role: Role;
	isActive: boolean;
	departmentId: string | null;
	tokenVersion: number;
	allowedDeptIds: Set<string>;
}

@WebSocketGateway({
	cors: {
		origin: buildCorsOriginCallback(parseAllowedOrigins()),
		credentials: true,
	},
})
export class NotificationsGateway
	implements OnGatewayConnection, OnGatewayDisconnect
{
	@WebSocketServer()
	server: Server;

	private readonly secret: Uint8Array;

	constructor(private readonly prisma: PrismaService) {
		const secret = process.env.JWT_SECRET?.trim();
		if (!secret) {
			throw new Error(
				'Error de configuración: JWT_SECRET no está definido en el archivo .env',
			);
		}
		if (
			process.env.NODE_ENV === 'production' &&
			secret === INSECURE_JWT_SECRET_FALLBACK
		) {
			throw new Error(
				'Error de configuración: JWT_SECRET no puede usar el valor por defecto en producción.',
			);
		}
		this.secret = new TextEncoder().encode(secret);
	}

	async handleConnection(client: Socket) {
		client.data.authState = 'pending';
		try {
			const authHeader = client.handshake.headers?.authorization;
			const token =
				client.handshake.auth?.token ||
				(typeof authHeader === 'string'
					? authHeader.replace(/^Bearer\s+/i, '')
					: undefined);

			if (!token) {
				client.data.authState = 'rejected';
				client.disconnect(true);
				return;
			}

			const { payload } = await jwtVerify(token, this.secret);
			if (
				typeof payload.id !== 'string' ||
				!payload.id ||
				typeof payload.exp !== 'number'
			) {
				client.data.authState = 'rejected';
				client.disconnect(true);
				return;
			}
			const expiresAtMs = payload.exp * 1000;
			if (Date.now() >= expiresAtMs) {
				client.data.authState = 'rejected';
				client.disconnect(true);
				return;
			}

			const claimTokenVersion =
				typeof payload.tokenVersion === 'number'
					? payload.tokenVersion
					: 0;
			const account = await this.loadCurrentAccount(payload.id);
			if (
				!account?.isActive ||
				claimTokenVersion !== account.tokenVersion
			) {
				client.data.authState = 'rejected';
				client.disconnect(true);
				return;
			}

			if (Date.now() >= expiresAtMs) {
				client.data.authState = 'rejected';
				client.disconnect(true);
				return;
			}

			client.data.expiresAtMs = expiresAtMs;
			client.data.tokenVersion = claimTokenVersion;
			await this.syncSocketMembership(client, account);
			client.data.authState = 'authenticated';
		} catch {
			client.data.authState = 'rejected';
			client.disconnect(true);
		}
	}

	handleDisconnect(_client: Socket) {
		// Socket.io cleans up automatically the user rooms
	}

	isUserOnline(userId: string): boolean {
		return (
			(this.server?.sockets?.adapter?.rooms?.get(`user:${userId}`)?.size ??
				0) > 0
		);
	}

	async notifyUser(userId: string, notification: unknown): Promise<void> {
		await this.emitToAuthorizedSockets(
			'notification',
			notification,
			(account) => account.id === userId,
		);
	}

	async notifyDepartment(
		departmentId: string,
		event: string,
		data: unknown,
	): Promise<void> {
		await this.emitToAuthorizedSockets(
			event,
			data,
			(account) => account.allowedDeptIds.has(departmentId),
		);
	}

	async notifyRole(role: string, event: string, data: unknown): Promise<void> {
		await this.emitToAuthorizedSockets(
			event,
			data,
			(account) => account.role === role,
		);
	}

	async broadcast(event: string, data: unknown): Promise<void> {
		await this.emitToAuthorizedSockets(event, data, () => true);
	}

	private toCurrentAccount(row: {
		id: string;
		email: string;
		name: string;
		role: Role;
		isActive: boolean;
		departmentId: string | null;
		tokenVersion?: number;
		headedDepartments: { id: string }[];
	}): CurrentSocketAccount {
		const allowedDeptIds = new Set<string>();
		if (row.departmentId) {
			allowedDeptIds.add(row.departmentId);
		}
		if (row.role === Role.DEPARTMENT_HEAD) {
			for (const dept of row.headedDepartments) {
				allowedDeptIds.add(dept.id);
			}
		}
		return {
			id: row.id,
			email: row.email,
			name: row.name,
			role: row.role,
			isActive: row.isActive,
			departmentId: row.departmentId,
			tokenVersion: row.tokenVersion ?? 0,
			allowedDeptIds,
		};
	}

	private async loadCurrentAccount(
		userId: string,
	): Promise<CurrentSocketAccount | null> {
		const row = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				name: true,
				role: true,
				isActive: true,
				departmentId: true,
				tokenVersion: true,
				headedDepartments: {
					select: { id: true },
				},
			},
		});
		return row ? this.toCurrentAccount(row) : null;
	}

	private async loadCurrentAccounts(
		userIds: string[],
	): Promise<Map<string, CurrentSocketAccount>> {
		if (userIds.length === 0) {
			return new Map();
		}
		const rows = await this.prisma.user.findMany({
			where: { id: { in: userIds } },
			select: {
				id: true,
				email: true,
				name: true,
				role: true,
				isActive: true,
				departmentId: true,
				tokenVersion: true,
				headedDepartments: {
					select: { id: true },
				},
			},
		});
		return new Map(
			rows.map((row) => [row.id, this.toCurrentAccount(row)]),
		);
	}

	private async syncSocketMembership(
		socket: {
			data: Record<string, any>;
			rooms: Set<string>;
			join: (room: string) => unknown;
			leave: (room: string) => unknown;
		},
		account: CurrentSocketAccount,
	): Promise<void> {
		const user: JwtSocketPayload = {
			id: account.id,
			email: account.email,
			role: account.role,
			departmentId: account.departmentId,
			fullName: account.name,
		};
		socket.data.user = user;

		const roleRoom = `role:${account.role}`;
		for (const room of [...socket.rooms]) {
			if (room.startsWith('role:') && room !== roleRoom) {
				await socket.leave(room);
			} else if (
				room.startsWith('dept:') &&
				!account.allowedDeptIds.has(room.slice('dept:'.length))
			) {
				await socket.leave(room);
			} else if (
				room.startsWith('user:') &&
				room !== `user:${account.id}`
			) {
				await socket.leave(room);
			}
		}

		await socket.join(`user:${account.id}`);
		await socket.join(roleRoom);
		for (const deptId of account.allowedDeptIds) {
			await socket.join(`dept:${deptId}`);
		}
	}

	private async emitToAuthorizedSockets(
		event: string,
		data: unknown,
		predicate: (account: CurrentSocketAccount) => boolean,
	): Promise<void> {
		if (!this.server) return;

		// Fetch all connected sockets so sockets whose role or department just
		// changed are re-synchronized before checking delivery eligibility.
		const sockets = await this.server.fetchSockets();
		if (sockets.length === 0) return;

		const now = Date.now();
		const unexpiredSockets: typeof sockets = [];
		for (const socket of sockets) {
			if (socket.data?.authState === 'pending') {
				continue;
			}
			const expiresAtMs = socket.data?.expiresAtMs;
			if (typeof expiresAtMs !== 'number' || now >= expiresAtMs) {
				socket.disconnect(true);
				continue;
			}
			unexpiredSockets.push(socket);
		}
		if (unexpiredSockets.length === 0) return;

		const userIds = Array.from(
			new Set(
				unexpiredSockets
					.map((socket) => socket.data?.user?.id)
					.filter(
						(id): id is string =>
							typeof id === 'string' && id.length > 0,
					),
			),
		);
		const accounts = await this.loadCurrentAccounts(userIds);

		for (const socket of unexpiredSockets) {
			const userId = socket.data?.user?.id;
			const account =
				typeof userId === 'string' ? accounts.get(userId) : undefined;
			if (!account?.isActive) {
				socket.disconnect(true);
				continue;
			}
			const socketTokenVersion = socket.data?.tokenVersion;
			if (
				typeof socketTokenVersion !== 'number' ||
				socketTokenVersion !== account.tokenVersion
			) {
				socket.disconnect(true);
				continue;
			}
			await this.syncSocketMembership(socket, account);
			const expiresAtMs = socket.data?.expiresAtMs;
			if (typeof expiresAtMs !== 'number' || Date.now() >= expiresAtMs) {
				socket.disconnect(true);
				continue;
			}
			if (predicate(account)) {
				socket.emit(event, data);
			}
		}
	}
}
