import { z } from 'zod';

export const myProfileSchema = z
	.object({
		name: z.string().min(1, 'El nombre es requerido'),
		email: z.email('El correo electrónico es inválido'),
		password: z
			.string()
			.min(8, 'La contraseña debe tener al menos 8 caracteres')
			.optional()
			.or(z.literal('')),
		confirmPassword: z.string().optional().or(z.literal('')),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Las contraseñas no coinciden',
		path: ['confirmPassword'],
	});

export type MyProfileFormValues = z.infer<typeof myProfileSchema>;

export const userAccountSchema = z
	.object({
		name: z.string().min(1, 'El nombre es requerido'),
		email: z.email('El correo electrónico es inválido'),
		isActive: z.boolean(),
		password: z
			.string()
			.min(6, 'La contraseña debe tener al menos 6 caracteres')
			.optional()
			.or(z.literal('')),
		confirmPassword: z.string().optional().or(z.literal('')),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Las contraseñas no coinciden',
		path: ['confirmPassword'],
	});

export type UserAccountFormValues = z.infer<typeof userAccountSchema>;
