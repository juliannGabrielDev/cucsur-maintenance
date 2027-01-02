import { AvatarConfig } from '@/constants/avatar-config';
import { ApiResponse } from './common.types';
import { ApiDepartmentSummary } from './departments.types';
import {
	Campus,
	ImpactLevel,
	Priority,
	ReportCategory,
	ReportStatus,
	ReportType,
} from './domain.types';
import { ApiUserSummary } from './users.types';

// ==========================================
// create
// ==========================================
export type ApiCreateReportRequest = {
	type: ReportType;
	category: ReportCategory;
	subject: string;
	sede: string;
	location: string;
	description: string;
	evidenceIds?: string[];
	impact?: ImpactLevel;
	departmentId?: string;
};

export type ApiCreateReportResponse = {
	success: boolean;
	id: string;
};

// ==========================================
// get
// ==========================================
export type ApiStatusHistoryItem = {
	id: string;
	status: ReportStatus;
	comment: string | null;
	createdAt: string;
	changedBy: ApiUserSummary | null;
};

export type ApiWorkLogItem = {
	id: string;
	comment: string;
	createdAt: string;
	requiresManagerAttention?: boolean;
	technician: {
		id: string;
		name: string;
		avatar: AvatarConfig | string | null;
		avatarPhotoUrl?: string | null;
	};
};

// ==========================================
// work logs (create)
// ==========================================
export type ApiCreateWorkLogRequest = {
	comment: string;
	requiresManagerAttention?: boolean;
};

export type ApiCreateWorkLogResponse = {
	success: boolean;
	id: string;
};

export type ApiReport = {
	id: string;
	type: ReportType;
	category: ReportCategory;
	subject: string;
	sede: Campus;
	location: string;
	description: string;
	evidenceUrls: string[];
	status: ReportStatus;
	priority: Priority;
	impact: ImpactLevel;
	createdAt: string;
	updatedAt: string;
	slaDeadline: string | null;
	createdById: string | null;
	departmentId: string | null;
	assignedToId: string | null;
	createdBy: ApiUserSummary | null;
	queuePreview?: boolean;
	department: ApiDepartmentSummary | null;
	assignedTo: {
		id: string;
		name: string;
		email: string;
		avatar?: AvatarConfig | null;
		avatarPhotoUrl?: string | null;
	} | null;
	statusHistory?: ApiStatusHistoryItem[];
	workLogs?: ApiWorkLogItem[];
};

export type ApiReportsResponse = ApiResponse<ApiReport>;
