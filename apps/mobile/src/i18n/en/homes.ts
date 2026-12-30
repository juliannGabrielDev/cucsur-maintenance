import type { homes as esHomes } from '../es-MX/homes';

export const homes: Record<keyof typeof esHomes, string> = {
	// Shared across homes & queues
	'homes.greeting': 'Hi, {name}',
	'homes.defaultUser': 'User',
	'homes.goToProfileA11y': 'Go to my profile',
	'homes.summarySubtitle': 'Here is your summary.',
	'homes.searchPlaceholder': 'Search...',
	'homes.searchUsersPlaceholder': 'Search by name or email...',
	'homes.filterReportsTitle': 'Filter reports',
	'homes.filterSummaryTitle': 'Filter summary',
	'homes.filterFaultsTitle': 'Filter faults',
	'homes.filterServicesTitle': 'Filter services',
	'homes.filterHistoryTitle': 'Filter history',
	'homes.allTab': 'All',
	'homes.allCount': 'All ({count})',
	'homes.departmentFilter': 'Area:',
	'homes.periodFilter': 'Period:',
	'homes.campusFilter': 'Campus:',
	'homes.statusFilter': 'Status:',
	'homes.categoryFilter': 'Category:',
	'homes.serviceFilter': 'Service:',
	'homes.priorityFilter': 'Priority:',
	'homes.impactFilter': 'Impact:',
	'homes.visibilityFilter': 'Visibility:',
	'homes.roleFilter': 'Role:',
	'homes.specialtyFilter': 'Specialty:',
	'homes.statsErrorTitle': 'Could not load statistics',
	'homes.statsErrorDesc':
		'We could not retrieve your current counts. Please try again.',
	'homes.statsErrorDescGeneric':
		'We could not retrieve the current counts. Please try again.',
	'homes.reportsLoadErrorTitle': 'Could not load reports',
	'homes.faultsLoadErrorTitle': 'Could not load faults',
	'homes.servicesLoadErrorTitle': 'Could not load services',
	'homes.departmentsLoadErrorTitle': 'Could not load areas',
	'homes.usersLoadErrorTitle': 'Could not load users',
	'homes.connectionErrorDesc':
		'A connection problem occurred with the server.',
	'homes.noResults': 'No results',
	'homes.noReports': 'No reports',
	'homes.noFaults': 'No faults',
	'homes.noServices': 'No services',
	'homes.noUsers': 'No users',
	'homes.noDepartments': 'No areas',
	'homes.noHistory': 'No history',
	'homes.tryAdjustFilters': 'Try adjusting the filters.',
	'homes.tryAdjustFiltersOrSearch':
		'Try adjusting the filters or search term.',
	'homes.tryAnotherSearch': 'Try a different search term.',
	'homes.emptyMemberReports': 'You have no reports yet.',
	'homes.emptyHeadReports': 'There are no reports yet.',
	'homes.emptyTechReports': 'There are no available reports right now.',
	'homes.emptyFaults': 'There are no faults registered in the system.',
	'homes.emptyServices': 'There are no services registered in the system.',
	'homes.emptyUsers': 'There are no users registered in the system.',
	'homes.emptyDepartments': 'There are no areas registered yet.',
	'homes.emptyTechHistory': 'You have no closed or cancelled reports.',

	// Stat labels
	'homes.stat.total': 'Total',
	'homes.stat.totalCount': 'Total',
	'homes.stat.inAttention': 'In attention',
	'homes.stat.inProgress': 'In progress',
	'homes.stat.pending': 'Pending',
	'homes.stat.resolved': 'Resolved',
	'homes.stat.assigned': 'Assigned',
	'homes.stat.escalated': 'Escalated',
	'homes.stat.toAssign': 'To assign',
	'homes.stat.toVerify': 'To verify',
	'homes.stat.pendingHead': 'Pending head',
	'homes.stat.escalatedSla': 'SLA escalated',
	'homes.stat.resolution': 'Resolution',
	'homes.stat.public': 'Public',
	'homes.stat.private': 'Private',
	'homes.stat.withoutHead': 'No head',
	'homes.stat.heads': 'Heads',
	'homes.stat.technicians': 'Techs',
	'homes.stat.members': 'Members',
	'homes.stat.actives': 'Active',
	'homes.stat.inactives': 'Inactive',

	// Periods
	'homes.period.7d': 'Last 7 days',
	'homes.period.1m': 'Last month',
	'homes.period.6m': 'Last 6 months',
	'homes.period.1y': 'Last year',

	// Head specific
	'homes.head.departmentsErrorTitle': 'Could not load your areas',
	'homes.head.departmentsErrorDesc':
		'We could not retrieve the areas you manage. Please try again.',
	'homes.head.myDeptMultiSubtitle': 'Select an area to manage it.',
	'homes.head.myDeptSingleSubtitle': 'Manage your area.',
	'homes.head.noDeptsTitle': 'No assigned areas',
	'homes.head.noDeptsDesc':
		'You do not have any areas or labs assigned yet.',
	'homes.head.usersMultiSubtitle': 'Manage users in your assigned areas.',
	'homes.head.usersSingleSubtitle': 'Manage users in your area.',

	// Technician specific
	'homes.tech.subtitle':
		'Here are your assigned tasks and specialty previews.',
	'homes.tech.historyFaultsSubtitle': 'Closed or cancelled fault reports',
	'homes.tech.historyServicesSubtitle':
		'Closed or cancelled service requests',
	'homes.tech.historySearchEmpty':
		'Try adjusting the search or status filter.',

	// Manager specific
	'homes.manager.subtitle': 'CUCSur operational overview.',
	'homes.manager.faultsSubtitle': 'Here is what is happening at CUCSur.',
	'homes.manager.servicesSubtitle': 'Here is what users request at CUCSur.',
	'homes.manager.departmentsSubtitle': 'Manage CUCSur locations and areas.',
	'homes.manager.usersSubtitle': 'Manage application users.',
	'homes.manager.hintToAssign': 'Opens approved reports waiting to be assigned',
	'homes.manager.hintInAttention': 'Opens assigned and in-progress reports',
	'homes.manager.hintToVerify': 'Opens resolved reports waiting for verification',
	'homes.manager.hintPendingHead': 'Opens faults waiting for head approval',
	'homes.manager.slaExpiredCaption': '24h deadline passed',
	'homes.manager.inPeriodCaption': 'In this period',
	'homes.manager.last30DaysCaption': 'Last 30 days',
	'homes.manager.attentionTitle': 'Needs your attention',
	'homes.manager.attentionSubtitle': 'To assign or ready to verify (max. 5)',
	'homes.manager.viewQueue': 'View queue',
	'homes.manager.attentionErrorTitle': 'Could not load attention list',
	'homes.manager.attentionErrorDesc':
		'We could not retrieve reports awaiting your action. Please try again.',
	'homes.manager.noPendingTitle': 'None pending',
	'homes.manager.allCaughtUpTitle': 'All caught up',
	'homes.manager.noPendingFilteredDesc':
		'No reports to assign or verify with these filters.',
	'homes.manager.allCaughtUpDesc':
		'You have no reports pending assignment or verification right now.',
	'homes.manager.slaOverdueTag': 'SLA overdue',
};
