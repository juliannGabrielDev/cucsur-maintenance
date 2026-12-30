import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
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
} from './entities/auth.entity';

@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly usersService: UsersService,
	) {}

	@Post('login')
	@UseGuards(AuthRateLimitGuard)
	async login(@Body() dto: LoginDto): Promise<AuthResponse> {
		return this.authService.login(dto);
	}

	@Post('refresh')
	@UseGuards(RefreshRateLimitGuard)
	async refresh(@Body() dto: RefreshTokenDto): Promise<RefreshResponse> {
		return this.authService.refresh(dto.refreshToken);
	}

	@Post('logout')
	@UseGuards(RefreshRateLimitGuard)
	async logout(@Body() dto: LogoutDto): Promise<ApiSuccessResponse> {
		return this.authService.logout(dto.refreshToken, dto.logoutAll);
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
