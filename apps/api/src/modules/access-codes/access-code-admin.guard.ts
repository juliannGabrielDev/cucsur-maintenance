import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ActiveUser } from '@/interface/active-user.interface';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class AccessCodeAdminGuard implements CanActivate {
	constructor(private readonly prisma: PrismaService) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const { user } = context
			.switchToHttp()
			.getRequest<{ user?: ActiveUser }>();
		if (user?.role === Role.MANAGER && user.id) {
			const account = await this.prisma.user.findUnique({
				where: { id: user.id },
				select: { role: true, isActive: true },
			});

			if (account?.role === Role.MANAGER && account.isActive) {
				return true;
			}
		}

		throw new ForbiddenException(
			'Solo un encargado activo puede administrar las claves de acceso.',
		);
	}
}
