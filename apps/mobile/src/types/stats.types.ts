// ==========================================
// departments
// ==========================================
export type ApiDepartmentsStats = {
	total: number;
	public: number;
	private: number;
	withoutHead: number;
};

// ==========================================
// reports
// ==========================================
export type ApiReportsStats =
	| ApiManagerReportsStats
	| ApiMemberReportsStats
	| ApiHeadReportsStats
	| ApiTechnicianReportsStats;

export type ApiManagerReportsStats = {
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

export type ApiMemberReportsStats = {
	total: number;
	pending: number;
	inProgress: number;
	resolved: number;
};

export type ApiHeadReportsStats = {
	total: number;
	pending: number;
	inProgress: number;
	resolved: number;
};

export type ApiTechnicianReportsStats = {
	total: number;
	assigned: number;
	inProgress: number;
	resolved: number;
};

// ==========================================
// users
// ==========================================
export type ApiUsersStats = ApiManagerUserStats | ApiHeadUsersStats;

export type ApiManagerUserStats = {
	total: number;
	departmentHeads: number;
	technicians: number;
	members: number;
	actives: number;
	inactives: number;
};

export type ApiHeadUsersStats = {
	total: number;
	actives: number;
	inactives: number;
};
