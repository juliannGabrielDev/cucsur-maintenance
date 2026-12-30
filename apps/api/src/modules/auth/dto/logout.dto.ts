import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LogoutDto {
	@IsString()
	@IsNotEmpty({ message: 'El token de actualización es obligatorio.' })
	refreshToken!: string;

	@IsOptional()
	@IsBoolean()
	logoutAll?: boolean;
}
