import type { AvatarConfig } from '~/constants/avatarConfig';
import type { PaginationMeta } from './pagination.types';

// ==========================================
// get
// ==========================================
export type ApiDepartmentSummary = {
	id: string;
	name: string;
};

export type ApiDepartment = {
	id: string;
	name: string;
	isPublic: boolean;
	enrollmentCode: string | null;
	bannerId: string | null;
	requiresApproval: boolean;
	createdAt: string;
	head: {
		id: string;
		name: string;
		email: string;
		role: string;
		avatar?: AvatarConfig | string | null;
		avatarPhotoUrl?: string | null;
	} | null;
	_count: {
		members: number;
		reports: number;
		pendingReports?: number;
	};
};

export type ApiDepartmentsListResponse = {
	data: ApiDepartment[];
	meta: PaginationMeta;
};

// ==========================================
// update
// ==========================================
export type ApiUpdateDepartmentRequest = {
	name?: string;
	isPublic?: boolean;
	enrollmentCode?: string;
	headUserId?: string | null;
	requiresApproval?: boolean;
};

// ==========================================
// create
// ==========================================
export type ApiCreateDepartmentResponse = {
	success: true;
	id: string;
};
