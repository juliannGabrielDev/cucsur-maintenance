import type { TechnicianSpecialty } from '../types/domain.types';

export type RegistrationMethod = 'public' | 'private' | 'staff';

export function registrationAffiliation(
	method: RegistrationMethod,
	departmentId: string,
	code: string,
	technician: boolean,
	specialties: TechnicianSpecialty[],
) {
	switch (method) {
		case 'public':
			return departmentId ? { departmentId } : {};
		case 'private':
			return { enrollmentCode: code.trim() };
		case 'staff':
			return technician
				? { accessCode: code.trim(), specialties }
				: { accessCode: code.trim() };
	}
}

export function registrationSteps(method: RegistrationMethod) {
	return method === 'staff'
		? (['affiliation', 'identity', 'password'] as const)
		: (['identity', 'affiliation', 'password'] as const);
}
