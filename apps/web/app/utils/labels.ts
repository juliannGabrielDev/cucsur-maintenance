import {
	Campus,
	FaultCategory,
	ImpactLevel,
	Priority,
	type ReportCategory,
	ReportStatus,
	Role,
	ServiceCategory,
	TechnicianSpecialty,
} from '~/types/domain.types';

export const ROLE_LABELS: Record<Role, string> = {
	[Role.MANAGER]: 'Manager',
	[Role.MEMBER]: 'Miembro',
	[Role.DEPARTMENT_HEAD]: 'Jefe de Área',
	[Role.TECHNICIAN]: 'Técnico',
};

export const ROLE_ROUTE_MAP: Record<Role, string> = {
	[Role.MEMBER]: 'member',
	[Role.DEPARTMENT_HEAD]: 'head',
	[Role.TECHNICIAN]: 'technician',
	[Role.MANAGER]: 'manager',
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
	[ReportStatus.PENDING_APPROVAL]: 'Pendiente',
	[ReportStatus.APPROVED]: 'Aprobado',
	[ReportStatus.REJECTED]: 'Rechazado',
	[ReportStatus.ASSIGNED]: 'Asignado',
	[ReportStatus.IN_PROGRESS]: 'En Progreso',
	[ReportStatus.RESOLVED]: 'Resuelto',
	[ReportStatus.CLOSED]: 'Cerrado',
	[ReportStatus.CANCELLED]: 'Cancelado',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
	[Priority.LOW]: 'Baja',
	[Priority.NORMAL]: 'Normal',
	[Priority.HIGH]: 'Alta',
	[Priority.URGENT]: 'Urgente',
};

export const IMPACT_LABELS: Record<ImpactLevel, string> = {
	[ImpactLevel.LOW]: 'No Afecta',
	[ImpactLevel.MEDIUM]: 'Afecta Parcialmente',
	[ImpactLevel.HIGH]: 'Detiene la operación',
};

export const IMPACT_CONFIG: Record<
	ImpactLevel,
	{ label: string; bgColor: string; textColor: string }
> = {
	[ImpactLevel.LOW]: {
		label: IMPACT_LABELS[ImpactLevel.LOW],
		bgColor: 'bg-brutalist-green',
		textColor: 'text-zinc-900',
	},
	[ImpactLevel.MEDIUM]: {
		label: IMPACT_LABELS[ImpactLevel.MEDIUM],
		bgColor: 'bg-brutalist-yellow',
		textColor: 'text-zinc-900',
	},
	[ImpactLevel.HIGH]: {
		label: IMPACT_LABELS[ImpactLevel.HIGH],
		bgColor: 'bg-danger',
		textColor: 'text-white',
	},
};

export const CAMPUS_LABELS: Record<Campus, string> = {
	[Campus.CUCSUR_AUTLAN]: 'Sede Principal',
	[Campus.CUCSUR_ANONAS]: 'Las Anonas',
	[Campus.CUCSUR_EL_GRULLO]: 'Edificio de Lic. en Artes',
	[Campus.CUCSUR_POSGRADOS]: 'Posgrados',
	[Campus.CASA_UNIVERSITARIA_AUTLAN]: 'Casa Universitaria',
	[Campus.CAMPO_TORTUGUERO]: 'Campo Tortuguero',
	[Campus.LAS_URRACAS]: 'Las Urracas',
	[Campus.CUCSUR_ZONAS_COSTERAS]: 'Zonas Costeras',
};

export type CategoryConfigItem = {
	label: string;
	icon: string;
	color: string;
	textColor: string;
};

export const FAULT_CATEGORY_CONFIG: Record<FaultCategory, CategoryConfigItem> = {
	[FaultCategory.ELECTRICAL]: {
		label: 'Eléctrica',
		icon: 'ion:flash-outline',
		color: 'var(--color-brutalist-yellow)',
		textColor: '#18181b',
	},
	[FaultCategory.PLUMBING]: {
		label: 'Plomería',
		icon: 'ion:water-outline',
		color: 'var(--color-brutalist-cyan)',
		textColor: '#18181b',
	},
	[FaultCategory.AC]: {
		label: 'Climatización',
		icon: 'ion:snow-outline',
		color: 'var(--color-brutalist-purple)',
		textColor: '#ffffff',
	},
	[FaultCategory.COMPUTER]: {
		label: 'Cómputo',
		icon: 'ion:desktop-outline',
		color: 'var(--color-brutalist-green)',
		textColor: '#18181b',
	},
	[FaultCategory.FURNITURE]: {
		label: 'Mobiliario',
		icon: 'ion:cube-outline',
		color: 'var(--color-brutalist-orange)',
		textColor: '#18181b',
	},
	[FaultCategory.OTHER]: {
		label: 'Otro',
		icon: 'ion:ellipsis-horizontal-circle-outline',
		color: 'var(--color-brutalist-yellow)',
		textColor: '#18181b',
	},
};

export const SERVICE_CATEGORY_CONFIG: Record<ServiceCategory, CategoryConfigItem> = {
	[ServiceCategory.WATER]: {
		label: 'Agua',
		icon: 'ion:water-outline',
		color: 'var(--color-brutalist-cyan)',
		textColor: '#18181b',
	},
	[ServiceCategory.CLEANING]: {
		label: 'Limpieza',
		icon: 'ion:color-wand-outline',
		color: 'var(--color-brutalist-green)',
		textColor: '#18181b',
	},
	[ServiceCategory.SUPPLIES]: {
		label: 'Materiales',
		icon: 'ion:cube-outline',
		color: 'var(--color-brutalist-orange)',
		textColor: '#18181b',
	},
	[ServiceCategory.FURNITURE_LOAN]: {
		label: 'Mobiliario',
		icon: 'ion:bed-outline',
		color: 'var(--color-brutalist-purple)',
		textColor: '#ffffff',
	},
};

export const REPORT_CATEGORY_CONFIG: Record<ReportCategory, CategoryConfigItem> = {
	...FAULT_CATEGORY_CONFIG,
	...SERVICE_CATEGORY_CONFIG,
};

export function getCategoryConfig(category?: string | null): CategoryConfigItem | null {
	if (!category) return null;
	return REPORT_CATEGORY_CONFIG[category as ReportCategory] ?? null;
}

export function getCategoryLabel(category?: string | null): string {
	return getCategoryConfig(category)?.label ?? category ?? '—';
}

export const SPECIALTY_LABELS: Record<TechnicianSpecialty, string> = {
	[TechnicianSpecialty.ELECTRICAL]: 'Electricista',
	[TechnicianSpecialty.PLUMBING]: 'Fontanero',
	[TechnicianSpecialty.HVAC]: 'Climatización',
	[TechnicianSpecialty.COMPUTER]: 'Soporte Técnico',
	[TechnicianSpecialty.CLEANING]: 'Intendencia',
	[TechnicianSpecialty.GARDENING]: 'Jardinería',
	[TechnicianSpecialty.GENERAL]: 'Mantenimiento General',
};

export const STATUS_CONFIG: Record<ReportStatus, { label: string; class: string }> = {
	[ReportStatus.PENDING_APPROVAL]: {
		label: STATUS_LABELS[ReportStatus.PENDING_APPROVAL],
		class: 'report-status-badge--pending-approval',
	},
	[ReportStatus.APPROVED]: {
		label: STATUS_LABELS[ReportStatus.APPROVED],
		class: 'report-status-badge--approved',
	},
	[ReportStatus.REJECTED]: {
		label: STATUS_LABELS[ReportStatus.REJECTED],
		class: 'report-status-badge--rejected',
	},
	[ReportStatus.ASSIGNED]: {
		label: STATUS_LABELS[ReportStatus.ASSIGNED],
		class: 'report-status-badge--assigned',
	},
	[ReportStatus.IN_PROGRESS]: {
		label: STATUS_LABELS[ReportStatus.IN_PROGRESS],
		class: 'report-status-badge--in-progress',
	},
	[ReportStatus.RESOLVED]: {
		label: STATUS_LABELS[ReportStatus.RESOLVED],
		class: 'report-status-badge--resolved',
	},
	[ReportStatus.CLOSED]: {
		label: STATUS_LABELS[ReportStatus.CLOSED],
		class: 'report-status-badge--closed',
	},
	[ReportStatus.CANCELLED]: {
		label: STATUS_LABELS[ReportStatus.CANCELLED],
		class: 'report-status-badge--cancelled',
	},
};

export const TECHNICIAN_SPECIALTY_CONFIG: Record<
	TechnicianSpecialty,
	{ label: string; icon: string; color: string; textColor: string }
> = {
	[TechnicianSpecialty.ELECTRICAL]: {
		label: 'Electricista',
		icon: 'ion:flash-outline',
		color: 'var(--color-brutalist-yellow)',
		textColor: '#18181b',
	},
	[TechnicianSpecialty.PLUMBING]: {
		label: 'Fontanero',
		icon: 'ion:water-outline',
		color: 'var(--color-brutalist-cyan)',
		textColor: '#18181b',
	},
	[TechnicianSpecialty.HVAC]: {
		label: 'Climatización',
		icon: 'ion:snow-outline',
		color: 'var(--color-brutalist-purple)',
		textColor: '#ffffff',
	},
	[TechnicianSpecialty.COMPUTER]: {
		label: 'Soporte Técnico',
		icon: 'ion:desktop-outline',
		color: 'var(--color-brutalist-green)',
		textColor: '#18181b',
	},
	[TechnicianSpecialty.CLEANING]: {
		label: 'Intendencia',
		icon: 'ion:color-wand-outline',
		color: 'var(--color-brutalist-cyan)',
		textColor: '#18181b',
	},
	[TechnicianSpecialty.GARDENING]: {
		label: 'Jardinería',
		icon: 'ion:cut-outline',
		color: 'var(--color-brutalist-green)',
		textColor: '#18181b',
	},
	[TechnicianSpecialty.GENERAL]: {
		label: 'Mantenimiento General',
		icon: 'ion:build-outline',
		color: 'var(--color-brutalist-orange)',
		textColor: '#18181b',
	},
};

export const ROLE_CONFIG: Record<
	Role,
	{ label: string; icon: string; color: string; textColor: string }
> = {
	[Role.MANAGER]: {
		label: 'Admin',
		icon: 'ph:crown-bold',
		color: 'var(--color-brutalist-pink)',
		textColor: '#ffffff',
	},
	[Role.DEPARTMENT_HEAD]: {
		label: 'Jefe',
		icon: 'ion:briefcase',
		color: 'var(--color-brutalist-purple)',
		textColor: '#ffffff',
	},
	[Role.TECHNICIAN]: {
		label: 'Técnico',
		icon: 'ion:build',
		color: 'var(--color-brutalist-orange)',
		textColor: '#18181b',
	},
	[Role.MEMBER]: {
		label: 'Miembro',
		icon: 'ion:person',
		color: 'var(--color-brutalist-cyan)',
		textColor: '#18181b',
	},
};

export const DEPARTMENT_VISIBILITY_CONFIG: Record<
	'true' | 'false',
	{ label: string; icon: string; color: string; textColor: string }
> = {
	true: {
		label: 'Público',
		icon: 'ion:earth',
		color: 'var(--color-brutalist-green)',
		textColor: '#18181b',
	},
	false: {
		label: 'Privado',
		icon: 'ion:lock-closed',
		color: 'var(--color-brutalist-purple)',
		textColor: '#ffffff',
	},
};

export const USER_STATUS_CONFIG: Record<
	'true' | 'false',
	{ label: string; icon: string; color: string; textColor: string }
> = {
	true: {
		label: 'Activo',
		icon: 'ion:checkmark-circle',
		color: 'var(--color-brutalist-green)',
		textColor: '#18181b',
	},
	false: {
		label: 'Inactivo',
		icon: 'ion:close-circle',
		color: 'var(--color-brutalist-red)',
		textColor: '#ffffff',
	},
};
