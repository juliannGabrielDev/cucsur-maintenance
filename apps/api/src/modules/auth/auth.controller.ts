import {
	Controller,
	Get,
	Post,
	Delete,
	Param,
	Body,
	UseGuards,
	Req,
	Res,
	UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthGuard } from '@/common/guards/auth.guard';
import { GetUser } from '@/common/decorators/get-user.decorator';
import type { ActiveUser } from '@/interface/active-user.interface';
import {
	REFRESH_TOKEN_COOKIE_NAME,
	getClearRefreshTokenCookieOptions,
	getRefreshTokenCookieOptions,
	resolveRefreshToken,
} from './refresh-cookie.util';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ValidateCodeDto } from './dto/validate-code.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { LogoutDto } from './dto/logout.dto';
import { ConfirmEmailChangeDto } from '@/modules/users/dto/confirm-email-change.dto';
import { UsersService } from '@/modules/users/users.service';
import {
	AuthRateLimitGuard,
	RefreshRateLimitGuard,
} from '@/common/guards/auth-rate-limit.guard';

import {
	AuthResponse,
	RefreshResponse,
	ApiSuccessResponse,
	ActiveSessionsResponse,
} from './entities/auth.entity';

@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly usersService: UsersService,
	) {}

	@Post('login')
	@UseGuards(AuthRateLimitGuard)
	async login(
		@Body() dto: LoginDto,
		@Res({ passthrough: true }) res: Response,
	): Promise<AuthResponse> {
		const result = await this.authService.login(dto);
		res.cookie(
			REFRESH_TOKEN_COOKIE_NAME,
			result.refreshToken,
			getRefreshTokenCookieOptions(),
		);
		return result;
	}

	@Post('refresh')
	@UseGuards(RefreshRateLimitGuard)
	async refresh(
		@Body() dto: RefreshTokenDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	): Promise<RefreshResponse> {
		const rawToken = resolveRefreshToken(
			dto?.refreshToken,
			req.headers?.cookie,
		);
		if (!rawToken) {
			res.clearCookie(
				REFRESH_TOKEN_COOKIE_NAME,
				getClearRefreshTokenCookieOptions(),
			);
			throw new UnauthorizedException(
				'La sesión no es válida o ha expirado. Inicia sesión de nuevo.',
			);
		}
		try {
			const result = await this.authService.refresh(rawToken);
			res.cookie(
				REFRESH_TOKEN_COOKIE_NAME,
				result.refreshToken,
				getRefreshTokenCookieOptions(),
			);
			return result;
		} catch (error) {
			res.clearCookie(
				REFRESH_TOKEN_COOKIE_NAME,
				getClearRefreshTokenCookieOptions(),
			);
			throw error;
		}
	}

	@Post('logout')
	@UseGuards(RefreshRateLimitGuard)
	async logout(
		@Body() dto: LogoutDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	): Promise<ApiSuccessResponse> {
		const rawToken = resolveRefreshToken(
			dto?.refreshToken,
			req.headers?.cookie,
		);
		res.clearCookie(
			REFRESH_TOKEN_COOKIE_NAME,
			getClearRefreshTokenCookieOptions(),
		);
		if (!rawToken) {
			return { success: true };
		}
		return this.authService.logout(rawToken, dto?.logoutAll);
	}

	@Get('sessions')
	@UseGuards(AuthGuard)
	async listSessions(
		@GetUser() user: ActiveUser,
		@Req() req: Request,
	): Promise<ActiveSessionsResponse> {
		const headerToken =
			typeof req.headers?.['x-refresh-token'] === 'string'
				? req.headers['x-refresh-token']
				: undefined;
		const rawToken = resolveRefreshToken(headerToken, req.headers?.cookie);
		return this.authService.listSessions(user.id, rawToken);
	}

	@Delete('sessions/:familyId')
	@UseGuards(AuthGuard)
	async revokeSession(
		@GetUser() user: ActiveUser,
		@Param('familyId') familyId: string,
	): Promise<ApiSuccessResponse> {
		return this.authService.revokeSession(user.id, familyId);
	}

	@Post('register')
	@UseGuards(AuthRateLimitGuard)
	async register(@Body() dto: RegisterDto): Promise<ApiSuccessResponse> {
		return this.authService.register(dto);
	}

	@Post('verify-email')
	@UseGuards(AuthRateLimitGuard)
	async verifyEmail(
		@Body() dto: VerifyEmailDto,
	): Promise<ApiSuccessResponse> {
		return this.authService.verifyEmail(dto.token);
	}

	@Post('confirm-email-change')
	@UseGuards(AuthRateLimitGuard)
	async confirmEmailChange(@Body() dto: ConfirmEmailChangeDto) {
		return this.usersService.confirmEmailChange(dto.token);
	}

	@Post('resend-verification')
	@UseGuards(AuthRateLimitGuard)
	async resendVerification(
		@Body() dto: ResendVerificationDto,
	): Promise<ApiSuccessResponse> {
		return this.authService.resendVerification(dto.email);
	}

	@Post('forgot-password')
	@UseGuards(AuthRateLimitGuard)
	async forgotPassword(
		@Body() dto: ForgotPasswordDto,
	): Promise<ApiSuccessResponse> {
		return this.authService.forgotPassword(dto.email);
	}

	@Post('reset-password')
	@UseGuards(AuthRateLimitGuard)
	async resetPassword(
		@Body() dto: ResetPasswordDto,
	): Promise<ApiSuccessResponse> {
		return this.authService.resetPassword(dto.token, dto.newPassword);
	}

	@Post('validate-code')
	@UseGuards(AuthRateLimitGuard)
	async validateCode(@Body() dto: ValidateCodeDto) {
		return this.authService.validateAccessCode(dto.code);
	}
}
