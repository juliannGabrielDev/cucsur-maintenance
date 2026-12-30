jest.mock('jose', () => ({
	SignJWT: jest.fn(),
	jwtVerify: jest.fn(),
}));

jest.mock('@nestjs/schedule', () => ({
	Cron: () => () => {},
}));

import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import type { UsersService } from '@/modules/users/users.service';
import type { ActiveUser } from '@/interface/active-user.interface';
import type { Request } from 'express';
import { Role } from '@prisma/client';

describe('AuthController.listSessions (CUCSUR-MOB-052)', () => {
	const user: ActiveUser = {
		id: 'u-1',
		email: 'alumno@cucsur.udg.mx',
		role: Role.MEMBER,
		departmentId: null,
		fullName: 'Alumno',
	};

	it('forwards x-refresh-token header when no cookie is present', async () => {
		const listSessions = jest.fn().mockResolvedValue({ sessions: [] });
		const controller = new AuthController(
			{ listSessions } as unknown as AuthService,
			{} as UsersService,
		);
		const req = {
			headers: { 'x-refresh-token': 'mobile-raw-token' },
		} as unknown as Request;

		await controller.listSessions(user, req);

		expect(listSessions).toHaveBeenCalledWith('u-1', 'mobile-raw-token');
	});

	it('ignores non-string x-refresh-token values and falls back to cookie', async () => {
		const listSessions = jest.fn().mockResolvedValue({ sessions: [] });
		const controller = new AuthController(
			{ listSessions } as unknown as AuthService,
			{} as UsersService,
		);
		const req = {
			headers: {
				'x-refresh-token': ['invalid-array'],
				cookie: 'refreshToken=web-cookie-token',
			},
		} as unknown as Request;

		await controller.listSessions(user, req);

		expect(listSessions).toHaveBeenCalledWith('u-1', 'web-cookie-token');
	});
});
