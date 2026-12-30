import {
	IsNotEmpty,
	IsString,
	Matches,
	MinLength,
	ValidateBy,
} from 'class-validator';

const BCRYPT_MAX_UTF8_BYTES = 72;

export class ResetPasswordDto {
	@IsString()
	@IsNotEmpty({ message: 'El token de recuperación es obligatorio.' })
	token!: string;

	@IsString()
	@IsNotEmpty({ message: 'La nueva contraseña es obligatoria.' })
	@Matches(/\S/, {
		message: 'La contraseña no puede contener solo espacios.',
	})
	@MinLength(8, {
		message: 'La contraseña debe tener al menos 8 caracteres.',
	})
	@ValidateBy({
		name: 'maxUtf8Bytes',
		constraints: [BCRYPT_MAX_UTF8_BYTES],
		validator: {
			validate: (value: unknown) =>
				typeof value === 'string' &&
				Buffer.byteLength(value, 'utf8') <= BCRYPT_MAX_UTF8_BYTES,
			defaultMessage: () =>
				'La contraseña no puede superar los 72 bytes.',
		},
	})
	newPassword!: string;
}
