import type { ApiResponse } from './common.types';
import type { Role } from './domain.types';

export type ApiAccessCode = {
	id: string;
	code: string;
	role: Role.DEPARTMENT_HEAD | Role.TECHNICIAN;
	maxUses: number;
	currentUses: number;
	departmentId: string | null;
	createdAt: string;
	expiresAt: string;
	department: {
		id: string;
		name: string;
	} | null;
};

export type ApiAccessCodeStats = {
	total: number;
	forDepartmentHeads: number;
	forTechnicians: number;
	expired: number;
};

export type ApiAccessCodeResponse = ApiResponse<ApiAccessCode>;
