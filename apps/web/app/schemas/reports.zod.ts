import { z } from 'zod';
import { Campus, FaultCategory, ImpactLevel, ServiceCategory } from '~/types/domain.types';

export const CreateFaultSchema = z.object({
	type: z.literal('FAULT'),
	category: z.nativeEnum(FaultCategory, { message: 'Selecciona una categoría de falla' }),
	subject: z.string().min(1, 'Especifica un asunto'),
	sede: z.nativeEnum(Campus, { message: 'Selecciona una sede' }),
	location: z.string().min(1, 'Especifica el edificio o aula donde ocurre la falla'),
	description: z.string().min(1, 'Agrega una descripción del problema'),
	evidenceUrls: z.array(z.string()).optional(),
	impact: z.nativeEnum(ImpactLevel, { message: 'Selecciona el nivel de impacto' }),
	departmentId: z.string().optional(),
});

export const CreateServiceSchema = z.object({
	type: z.literal('SERVICE_REQUEST'),
	category: z.nativeEnum(ServiceCategory, {
		message: 'Selecciona una categoría de servicio',
	}),
	subject: z.string().min(1, 'Especifica un asunto'),
	sede: z.nativeEnum(Campus, { message: 'Selecciona una sede' }),
	location: z.string().min(1, 'Especifica el área o aula del servicio'),
	description: z
		.string({ required_error: 'Describe el servicio que necesitas.' })
		.trim()
		.min(1, 'Describe el servicio que necesitas.'),
	departmentId: z.string().optional(),
});
