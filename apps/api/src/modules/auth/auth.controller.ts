import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ValidateCodeDto } from './dto/validate-code.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { AuthRateLimitGuard } from '@/common/guards/auth-rate-limit.guard';

import { AuthResponse, ApiSuccessResponse } from './entities/auth.entity';

@Controller('auth')
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@Post('login')
	@UseGuards(AuthRateLimitGuard)
	async login(@Body() dto: LoginDto): Promise<AuthResponse> {
		return this.authService.login(dto);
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

	@Post('resend-verification')
	@UseGuards(AuthRateLimitGuard)
	async resendVerification(
		@Body() dto: ResendVerificationDto,
	): Promise<ApiSuccessResponse> {
		return this.authService.resendVerification(dto.email);
	}

	@Post('validate-code')
	@UseGuards(AuthRateLimitGuard)
	async validateCode(@Body() dto: ValidateCodeDto) {
		return this.authService.validateAccessCode(dto.code);
	}
}
