import { z } from 'zod';

export const loginSchema = z.object({
	email: z
		.email('Ingrese un correo electrónico válido.')
		.min(1, 'El correo electrónico es obligatorio.')
		.refine(
			(val) =>
				val.endsWith('@cucsur.udg.mx') ||
				val.endsWith('@alumnos.udg.mx') ||
				val.endsWith('@academicos.udg.mx'),
			{
				message:
					'Debe ingresar un correo institucional válido (red UdeG).',
			},
		),
	password: z.string().min(1, 'La contraseña es obligatoria.'),
});

export type LoginFormData = z.infer<typeof loginSchema>;
