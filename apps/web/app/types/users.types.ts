import type { AvatarConfig } from '~/constants/avatarConfig';
import type { Role, TechnicianSpecialty } from './domain.types';

export type ApiUserSummary = {
	id: string;
	name: string;
	email: string;
	role: Role;
	avatar?: AvatarConfig | string | null;
	avatarPhotoUrl?: string | null;
};

export type ApiUser = {
	id: string;
	name: string;
	email: string;
	pendingEmail?: string | null;
	role: Role;
	isActive: boolean;
	avatar?: AvatarConfig | string | null;
	avatarPhotoUrl?: string | null;
	departmentId?: string | null;
	specialties: TechnicianSpecialty[];
	department: {
		id: string;
		name: string;
	} | null;
	headedDepartments?: {
		id: string;
		name: string;
	}[];
	createdAt: string;
};

export type ApiUsersStats = {
	total: number;
	departmentHeads?: number;
	technicians?: number;
	members?: number;
	actives: number;
	inactives: number;
};

// ==========================================
// create
// ==========================================
export type ApiCreateUserResponse = {
	success: true;
	id: string;
};
