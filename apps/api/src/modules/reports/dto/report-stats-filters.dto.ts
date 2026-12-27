import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { Campus, CAMPUSES } from '@/common/constants/domain.constants';

export const REPORT_STATS_PERIODS = ['7d', '1m', '6m', '1y'] as const;
export type ReportStatsPeriod = (typeof REPORT_STATS_PERIODS)[number];

export class ReportStatsFiltersDto {
	@ApiPropertyOptional({ description: 'Filtrar por ID del departamento' })
	@IsOptional()
	@IsString()
	departmentId?: string;

	@ApiPropertyOptional({ enum: Campus, description: 'Filtrar por sede' })
	@IsOptional()
	@IsIn(CAMPUSES, { message: 'sede debe ser una sede válida.' })
	sede?: string;

	@ApiPropertyOptional({
		description:
			'Periodo predefinido: 7d (última semana), 1m (último mes), 6m (últimos 6 meses), 1y (último año).',
		enum: REPORT_STATS_PERIODS,
	})
	@IsOptional()
	@IsIn(REPORT_STATS_PERIODS, {
		message: 'period debe ser 7d, 1m, 6m o 1y',
	})
	period?: ReportStatsPeriod;
}
