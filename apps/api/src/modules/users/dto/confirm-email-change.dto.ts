import { IsNotEmpty, IsString } from 'class-validator';

export class ConfirmEmailChangeDto {
	@IsString({ message: 'El token debe ser una cadena de texto.' })
	@IsNotEmpty({ message: 'El token es obligatorio.' })
	token!: string;
}
