import {
	IsEmail,
	IsOptional,
	IsString,
	Matches,
	MinLength,
} from 'class-validator';

export class UpdateMyProfileDto {
	@IsOptional()
	@IsString({ message: 'El nombre debe ser una cadena de texto' })
	name?: string;

	@IsOptional()
	@IsEmail({}, { message: 'El correo debe tener un formato válido' })
	@Matches(/@(cucsur|alumnos|academicos)\.udg\.mx$/i, {
		message: 'Usa tu correo institucional de la Universidad de Guadalajara.',
	})
	email?: string;

	@IsOptional()
	@IsString()
	@MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
	password?: string;
}
