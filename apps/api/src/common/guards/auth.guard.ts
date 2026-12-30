import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
	InternalServerErrorException,
} from '@nestjs/common';
import { Request } from 'express';
import { jwtVerify } from 'jose';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PrismaService } from '@/prisma/prisma.service';

import { ActiveUser } from '@/interface/active-user.interface';

/**
 * Interface extendida para incluir al usuario tipado en el Request
 */
interface RequestWithUser extends Request {
	user?: ActiveUser;
}

/**
 * AUTH GUARD
 * Verifica el Access Token enviado en el header Authorization.
 */
@Injectable()
export class AuthGuard implements CanActivate {
	private jwtSecret: Uint8Array;

	constructor(
		private reflector: Reflector,
		private prisma: PrismaService,
	) {
		const secret = process.env.JWT_SECRET;

		if (!secret) {
			throw new InternalServerErrorException(
				'Error de configuración: JWT_SECRET no está definido en el archivo .env',
			);
		}

		this.jwtSecret = new TextEncoder().encode(secret);
	}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const isPublic = this.reflector.getAllAndOverride<boolean>(
			IS_PUBLIC_KEY,
			[context.getHandler(), context.getClass()],
		);

		if (isPublic) {
			return true;
		}

		const request = context.switchToHttp().getRequest<RequestWithUser>();

		// 1. Extraer el token (Authorization: Bearer <token>)
		const token = this.extractTokenFromHeader(request);

		if (!token) {
			throw new UnauthorizedException(
				'No tienes permiso para acceder a este recurso.',
			);
		}

		let userId: string;
		let claimTokenVersion = 0;
		try {
			// 2. Verificación real con 'jose' usando el secreto
			const { payload } = await jwtVerify(token, this.jwtSecret);
			if (typeof payload.id !== 'string' || !payload.id) {
				throw new Error('Invalid subject');
			}
			userId = payload.id;
			claimTokenVersion =
				typeof payload.tokenVersion === 'number'
					? payload.tokenVersion
					: 0;
		} catch {
			throw new UnauthorizedException(
				'El token ha expirado o es inválido. Por favor, inicia sesión de nuevo.',
			);
		}

		// 3. Revalidar cuenta, rol, versión de token y departamento actuales en base de datos
		const account = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				name: true,
				role: true,
				isActive: true,
				departmentId: true,
				tokenVersion: true,
			},
		});

		if (!account) {
			throw new UnauthorizedException(
				'El token ha expirado o es inválido. Por favor, inicia sesión de nuevo.',
			);
		}

		if (!account.isActive) {
			throw new ForbiddenException(
				'Su cuenta está inactiva. Por favor, contacte al administrador.',
			);
		}

		if (claimTokenVersion !== (account.tokenVersion ?? 0)) {
			throw new UnauthorizedException(
				'Tu sesión ha expirado. Por favor, inicia sesión de nuevo.',
			);
		}

		request.user = {
			id: account.id,
			email: account.email,
			role: account.role,
			departmentId: account.departmentId,
			fullName: account.name,
		};

		return true;
	}

	/**
	 * Busca el token en el header Authorization
	 */
	private extractTokenFromHeader(request: Request): string | undefined {
		const [type, token] = request.headers.authorization?.split(' ') ?? [];
		return type === 'Bearer' ? token : undefined;
	}
}
