import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
	@IsString()
	@IsNotEmpty({ message: 'El token de actualización es obligatorio.' })
	refreshToken!: string;
}
