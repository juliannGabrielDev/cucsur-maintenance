import type { AvatarConfig } from '@/constants/avatar-config';
import { Role, TechnicianSpecialty } from './domain.types';
import { PaginationMeta } from './pagination.types';

// ==========================================
// get
// ==========================================
export type ApiUserSummary = {
	id: string;
	name: string;
	email: string;
	role: Role;
	avatar?: AvatarConfig | null;
	avatarPhotoUrl?: string | null;
};

export type ApiUser = {
	id: string;
	name: string;
	email: string;
	pendingEmail?: string | null;
	role: Role;
	isActive: boolean;
	avatar?: AvatarConfig | null;
	avatarPhotoUrl?: string | null;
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

export type ApiUsersListResponse = {
	data: ApiUser[];
	meta: PaginationMeta;
};

// ==========================================
// update
// ==========================================
export type ApiUpdateProfileRequest = {
	name?: string;
	email?: string;
	password?: string;
};

export type ApiUpdateAvatarRequest = AvatarConfig;

export type ApiUpdateAccountRequest = {
	name?: string;
	email?: string;
	isActive?: boolean;
	password?: string;
};
