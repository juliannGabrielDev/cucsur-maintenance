export type ImpactOption = {
	label: string;
	value: string;
	colorClass: string;
	dotColorClass: string;
	borderColorClass: string;
	description: string;
};

export const impactOptions: ImpactOption[] = [
	{
		label: 'No afecta',
		value: 'LOW',
		colorClass: 'bg-brutalist-teal',
		dotColorClass: 'bg-brutalist-teal',
		borderColorClass: 'border-brutalist-teal',
		description:
			'Problema estético o ruido leve, las actividades continúan normal.',
	},
	{
		label: 'Afecta parcialmente',
		value: 'MEDIUM',
		colorClass: 'bg-brutalist-yellow',
		dotColorClass: 'bg-brutalist-yellow',
		borderColorClass: 'border-brutalist-yellow',
		description:
			'Hay alternativas disponibles, pero el trabajo se ve limitado.',
	},
	{
		label: 'Detiene la operación',
		value: 'HIGH',
		colorClass: 'bg-brutalist-red',
		dotColorClass: 'bg-brutalist-red',
		borderColorClass: 'border-brutalist-red',
		description:
			'Las actividades no pueden continuar hasta que se resuelva.',
	},
];
