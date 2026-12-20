import { brand, colors } from '@/constants/theme';
import {
	Campus,
	FaultCategory,
	ImpactLevel,
	Priority,
	type ReportCategory,
	ReportStatus,
	ReportType,
	Role,
	ServiceCategory,
	TechnicianSpecialty,
} from '@/types/domain.types';
import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type CategoryConfigItem = {
	label: string;
	icon: IoniconName;
	color: string;
	textColor: string;
};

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

export const FAULT_CATEGORY_CONFIG: Record<FaultCategory, CategoryConfigItem> = {
	[FaultCategory.ELECTRICAL]: {
		label: 'Eléctrica',
		icon: 'flash-outline',
		color: brand.brutalistYellow,
		textColor: '#18181b',
	},
	[FaultCategory.PLUMBING]: {
		label: 'Plomería',
		icon: 'water-outline',
		color: brand.brutalistCyan,
		textColor: '#18181b',
	},
	[FaultCategory.AC]: {
		label: 'Climatización',
		icon: 'snow-outline',
		color: brand.brutalistPurple,
		textColor: '#ffffff',
	},
	[FaultCategory.COMPUTER]: {
		label: 'Cómputo',
		icon: 'desktop-outline',
		color: brand.brutalistGreen,
		textColor: '#18181b',
	},
	[FaultCategory.FURNITURE]: {
		label: 'Mobiliario',
		icon: 'cube-outline',
		color: brand.brutalistOrange,
		textColor: '#18181b',
	},
	[FaultCategory.OTHER]: {
		label: 'Otro',
		icon: 'ellipsis-horizontal-circle-outline',
		color: brand.brutalistYellow,
		textColor: '#18181b',
	},
};

export const SERVICE_CATEGORY_CONFIG: Record<
	ServiceCategory,
	CategoryConfigItem
> = {
	[ServiceCategory.WATER]: {
		label: 'Agua',
		icon: 'water-outline',
		color: brand.brutalistCyan,
		textColor: '#18181b',
	},
	[ServiceCategory.CLEANING]: {
		label: 'Limpieza',
		icon: 'color-wand-outline',
		color: brand.brutalistGreen,
		textColor: '#18181b',
	},
	[ServiceCategory.SUPPLIES]: {
		label: 'Materiales',
		icon: 'cube-outline',
		color: brand.brutalistOrange,
		textColor: '#18181b',
	},
	[ServiceCategory.FURNITURE_LOAN]: {
		label: 'Mobiliario',
		icon: 'bed-outline',
		color: brand.brutalistPurple,
		textColor: '#ffffff',
	},
};

export const REPORT_CATEGORY_CONFIG: Record<
	ReportCategory,
	CategoryConfigItem
> = {
	...FAULT_CATEGORY_CONFIG,
	...SERVICE_CATEGORY_CONFIG,
};

export function getCategoryConfig(
	category?: string | null,
): CategoryConfigItem | null {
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

export const IMPACT_CONFIG: Record<
	ImpactLevel,
	{ label: string; color: string; textColor: string }
> = {
	[ImpactLevel.LOW]: {
		label: IMPACT_LABELS[ImpactLevel.LOW],
		color: brand.brutalistGreen,
		textColor: colors.light.onSurface,
	},
	[ImpactLevel.MEDIUM]: {
		label: IMPACT_LABELS[ImpactLevel.MEDIUM],
		color: brand.brutalistYellow,
		textColor: colors.light.onSurface,
	},
	[ImpactLevel.HIGH]: {
		label: IMPACT_LABELS[ImpactLevel.HIGH],
		color: brand.brutalistRed,
		textColor: colors.dark.onSurface,
	},
};

export const STATUS_CONFIG: Record<
	ReportStatus,
	{ label: string; color: string; textColor: string }
> = {
	[ReportStatus.PENDING_APPROVAL]: {
		label: STATUS_LABELS[ReportStatus.PENDING_APPROVAL],
		color: brand.brutalistYellow,
		textColor: colors.light.onSurface,
	},
	[ReportStatus.APPROVED]: {
		label: STATUS_LABELS[ReportStatus.APPROVED],
		color: brand.brutalistGreen,
		textColor: colors.light.onSurface,
	},
	[ReportStatus.REJECTED]: {
		label: STATUS_LABELS[ReportStatus.REJECTED],
		color: brand.brutalistRed,
		textColor: colors.dark.onSurface,
	},
	[ReportStatus.ASSIGNED]: {
		label: STATUS_LABELS[ReportStatus.ASSIGNED],
		color: brand.brutalistPurple,
		textColor: colors.dark.onSurface,
	},
	[ReportStatus.IN_PROGRESS]: {
		label: STATUS_LABELS[ReportStatus.IN_PROGRESS],
		color: brand.brutalistBlue,
		textColor: colors.dark.onSurface,
	},
	[ReportStatus.RESOLVED]: {
		label: STATUS_LABELS[ReportStatus.RESOLVED],
		color: brand.brutalistGreen,
		textColor: colors.light.onSurface,
	},
	[ReportStatus.CLOSED]: {
		label: STATUS_LABELS[ReportStatus.CLOSED],
		color: brand.cancel,
		textColor: colors.dark.onSurface,
	},
	[ReportStatus.CANCELLED]: {
		label: STATUS_LABELS[ReportStatus.CANCELLED],
		color: brand.cancel,
		textColor: colors.dark.onSurface,
	},
};

export const TECHNICIAN_SPECIALTY_CONFIG: Record<
	TechnicianSpecialty,
	{ label: string; icon: IoniconName; color: string; textColor: string }
> = {
	[TechnicianSpecialty.ELECTRICAL]: {
		label: 'Electricista',
		icon: 'flash-outline',
		color: brand.brutalistYellow,
		textColor: '#18181b',
	},
	[TechnicianSpecialty.PLUMBING]: {
		label: 'Fontanero',
		icon: 'water-outline',
		color: brand.brutalistCyan,
		textColor: '#18181b',
	},
	[TechnicianSpecialty.HVAC]: {
		label: 'Climatización',
		icon: 'snow-outline',
		color: brand.brutalistPurple,
		textColor: '#ffffff',
	},
	[TechnicianSpecialty.COMPUTER]: {
		label: 'Soporte Técnico',
		icon: 'desktop-outline',
		color: brand.brutalistGreen,
		textColor: '#18181b',
	},
	[TechnicianSpecialty.CLEANING]: {
		label: 'Intendencia',
		icon: 'color-wand-outline',
		color: brand.brutalistCyan,
		textColor: '#18181b',
	},
	[TechnicianSpecialty.GARDENING]: {
		label: 'Jardinería',
		icon: 'cut-outline',
		color: brand.brutalistGreen,
		textColor: '#18181b',
	},
	[TechnicianSpecialty.GENERAL]: {
		label: 'Mantenimiento General',
		icon: 'build-outline',
		color: brand.brutalistOrange,
		textColor: '#18181b',
	},
};

export const ROLE_CONFIG: Record<
	Role,
	{ label: string; icon: IoniconName; color: string; textColor: string }
> = {
	[Role.MANAGER]: {
		label: 'Admin',
		icon: 'sparkles',
		color: brand.brutalistPink,
		textColor: '#ffffff',
	},
	[Role.DEPARTMENT_HEAD]: {
		label: 'Jefe',
		icon: 'briefcase',
		color: brand.brutalistPurple,
		textColor: '#ffffff',
	},
	[Role.TECHNICIAN]: {
		label: 'Técnico',
		icon: 'construct',
		color: brand.brutalistOrange,
		textColor: '#18181b',
	},
	[Role.MEMBER]: {
		label: 'Miembro',
		icon: 'person',
		color: brand.brutalistCyan,
		textColor: '#18181b',
	},
};

export const DEPARTMENT_VISIBILITY_CONFIG: Record<
	'true' | 'false',
	{ label: string; icon: IoniconName; color: string; textColor: string }
> = {
	true: {
		label: 'Público',
		icon: 'earth',
		color: brand.brutalistGreen,
		textColor: colors.light.onSurface,
	},
	false: {
		label: 'Privado',
		icon: 'lock-closed',
		color: brand.brutalistPurple,
		textColor: colors.dark.onSurface,
	},
};

export const USER_STATUS_CONFIG: Record<
	'true' | 'false',
	{ label: string; icon: IoniconName; color: string; textColor: string }
> = {
	true: {
		label: 'Activo',
		icon: 'checkmark-circle',
		color: brand.brutalistGreen,
		textColor: colors.light.onSurface,
	},
	false: {
		label: 'Inactivo',
		icon: 'close-circle',
		color: brand.brutalistRed,
		textColor: colors.dark.onSurface,
	},
};

export const REPORT_TYPE_CONFIG = {
	[ReportType.FAULT]: {
		label: 'FALLAS',
		color: brand.brutalistBlue,
	},
	[ReportType.SERVICE_REQUEST]: {
		label: 'SERVICIOS',
		color: brand.brutalistBlue,
	},
};
