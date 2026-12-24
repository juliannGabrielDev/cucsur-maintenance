import {
	Campus,
	FaultCategory,
	ImpactLevel,
	ReportType,
	ServiceCategory,
} from '@/types/domain.types';
import { z } from 'zod';

export const CreateReportSchema = z
	.object({
		type: z.enum(ReportType, { message: 'Tipo de reporte inválido' }),
		category: z
			.union([z.enum(FaultCategory), z.enum(ServiceCategory)])
			.optional(),
		subject: z.string().min(1, 'Especifica un asunto'),
		sede: z.enum(Campus, { message: 'Selecciona una sede' }),
		location: z.string().min(1, 'Especifica el edificio o aula'),
		description: z.string().optional(),
		evidenceUrls: z.array(z.string()).optional(),
		impact: z
			.enum(ImpactLevel, { message: 'Selecciona el nivel de impacto' })
			.optional(),
		departmentId: z.string().optional(),
	})
	.superRefine((data, ctx) => {
		if (data.type === ReportType.FAULT) {
			if (
				!data.category ||
				!Object.values(FaultCategory).includes(
					data.category as FaultCategory,
				)
			) {
				ctx.addIssue({
					code: 'custom',
					message: 'Selecciona una categoría de falla',
					path: ['category'],
				});
			}
			if (!data.impact) {
				ctx.addIssue({
					code: 'custom',
					message: 'Selecciona el nivel de impacto',
					path: ['impact'],
				});
			}
			if (!data.description?.trim()) {
				ctx.addIssue({
					code: 'custom',
					message: 'Agrega una descripción del problema',
					path: ['description'],
				});
			}
		} else {
			if (
				!data.category ||
				!Object.values(ServiceCategory).includes(
					data.category as ServiceCategory,
				)
			) {
				ctx.addIssue({
					code: 'custom',
					message: 'Selecciona una categoría de servicio',
					path: ['category'],
				});
			}
			if (!data.description?.trim()) {
				ctx.addIssue({
					code: 'custom',
					message: 'Describe el servicio que necesitas.',
					path: ['description'],
				});
			}
		}
	});

export type CreateReportFormValues = z.infer<typeof CreateReportSchema>;
