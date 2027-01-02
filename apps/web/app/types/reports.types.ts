import type { AvatarConfig } from '~/constants/avatarConfig';
import type { ApiResponse } from './common.types';
import type { ApiDepartmentSummary } from './departments.types';
import type {
	Campus,
	ImpactLevel,
	Priority,
	ReportCategory,
	ReportStatus,
	ReportType,
} from './domain.types';
import type { ApiUserSummary } from './users.types';

// ==========================================
// create
// ==========================================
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
	isReopened?: boolean;
	department: ApiDepartmentSummary | null;
	assignedTo: {
		id: string;
		name: string;
		email: string;
		avatar?: AvatarConfig | string | null;
		avatarPhotoUrl?: string | null;
	} | null;
	statusHistory?: ApiStatusHistoryItem[];
	workLogs?: ApiWorkLogItem[];
};

export type ApiReportsResponse = ApiResponse<ApiReport>;

// ==========================================
// stats
// ==========================================
export type ApiManagerReportStats = {
	total: number;
	pendingApproval: number;
	inAttention: number;
	escalated: number;
	resolved: number;
	byStatus: Record<string, number>;
	byPriority: Record<string, number>;
	bySede: Record<string, number>;
	avgResolutionTime: number;
};

export type ApiMemberReportStats = {
	total: number;
	pending: number;
	inProgress: number;
	resolved: number;
};

export type ApiHeadReportStats = {
	total: number;
	pending: number;
	inProgress: number;
	resolved: number;
};

export type ApiTechnicianReportStats = {
	total: number;
	assigned: number;
	inProgress: number;
	resolved: number;
};
