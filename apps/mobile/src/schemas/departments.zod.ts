import { z } from 'zod';

export const departmentEditSchema = z
	.object({
		name: z.string().min(1, 'El nombre es requerido'),
		isPublic: z.boolean(),
		enrollmentCode: z.string().optional().or(z.literal('')),
		requiresApproval: z.boolean(),
	})
	.refine(
		(data) =>
			data.isPublic || (data.enrollmentCode?.trim()?.length ?? 0) > 0,
		{
			message:
				'El código de inscripción es obligatorio para departamentos privados',
			path: ['enrollmentCode'],
		},
	);

export type DepartmentEditFormValues = z.infer<typeof departmentEditSchema>;
