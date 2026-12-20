import { FaultCategory, ServiceCategory } from '@/types/domain.types';

export const FAULT_SUBJECTS: Record<FaultCategory, string[]> = {
	[FaultCategory.ELECTRICAL]: [
		'Apagón parcial',
		'Corto circuito',
		'Contacto dañado',
		'Lámpara quemada',
	],
	[FaultCategory.PLUMBING]: [
		'Fuga de agua',
		'Drenaje tapado',
		'Llave rota',
		'Baño sin agua',
	],
	[FaultCategory.AC]: [
		'No enfría',
		'Hace ruido',
		'No enciende',
		'Fuga de refrigerante',
	],
	[FaultCategory.COMPUTER]: [
		'Equipo no enciende',
		'Monitor dañado',
		'Teclado/mouse roto',
		'Red sin conexión',
	],
	[FaultCategory.FURNITURE]: [
		'Silla rota',
		'Mesa dañada',
		'Puerta/ventana',
		'Cancelería',
	],
	[FaultCategory.OTHER]: ['Otro'],
};

export const SERVICE_SUBJECTS: Record<ServiceCategory, string[]> = {
	[ServiceCategory.WATER]: ['Garrafón vacío'],
	[ServiceCategory.CLEANING]: [
		'Limpieza de área',
		'Recolección de basura',
		'Limpieza de baños',
	],
	[ServiceCategory.SUPPLIES]: [
		'Papel',
		'Plumas/lápices',
		'Folders',
		'Otros materiales',
	],
	[ServiceCategory.FURNITURE_LOAN]: ['Sillas', 'Mesas', 'Pizarrón', 'Proyector'],
};
