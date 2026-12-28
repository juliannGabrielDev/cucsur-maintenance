import { z } from 'zod';

export const loginSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, 'El correo electrónico es obligatorio.')
		.toLowerCase()
		.email('Ingresa un correo electrónico válido.')
		.refine(
			(val) =>
				val.endsWith('@cucsur.udg.mx') ||
				val.endsWith('@alumnos.udg.mx') ||
				val.endsWith('@academicos.udg.mx'),
			{
				message: 'Debe ingresar un correo institucional válido (red UdeG).',
			},
		),
	password: z.string().min(1, 'La contraseña es obligatoria.'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z
	.object({
		name: z.string().min(1, 'El nombre completo es obligatorio.'),
		email: z
			.string()
			.email('El correo electrónico no es válido.')
			.min(1, 'El correo electrónico es obligatorio.')
			.refine(
				(val) =>
					val.endsWith('@cucsur.udg.mx') ||
					val.endsWith('@alumnos.udg.mx') ||
					val.endsWith('@academicos.udg.mx'),
				{ message: 'Debe ingresar un correo institucional válido (red UdeG).' },
			),
		departmentId: z.string().optional(),
		enrollmentCode: z.string().optional(),
		password: z
			.string()
			.min(6, 'La contraseña debe tener al menos 6 caracteres.')
			.min(1, 'La contraseña es obligatoria.'),
		confirmPassword: z.string().min(1, 'La confirmación de contraseña es obligatoria.'),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Las contraseñas no coinciden.',
		path: ['confirmPassword'],
	});
