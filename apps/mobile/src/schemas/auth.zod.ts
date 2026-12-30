import { z } from 'zod';

export const loginSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, 'El correo electrónico es obligatorio.')
		.toLowerCase()
		.pipe(z.email('Ingresa un correo electrónico válido.'))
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

export const identitySchema = z.object({
	name: z.string().trim().min(1, 'Escribe tu nombre completo.'),
	email: loginSchema.shape.email,
});

export const credentialsSchema = z
	.object({
		password: z.string().min(6, 'Usa al menos 6 caracteres.'),
		confirmPassword: z.string().min(1, 'Confirma tu contraseña.'),
	})
	.refine(({ password, confirmPassword }) => password === confirmPassword, {
		path: ['confirmPassword'],
		message: 'Las contraseñas no coinciden.',
	});

export const forgotPasswordSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, 'El correo electrónico es obligatorio.')
		.toLowerCase()
		.pipe(z.email('Ingresa un correo electrónico válido.')),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
