import type { reports as esReports } from '../es-MX/reports';

export const reports: Record<keyof typeof esReports, string> = {
	// Report card
	'reports.card.dateLabel': 'Date',
	'reports.card.specialtyPreview': 'Specialty preview',

	// Evidence preview
	'reports.evidence.closePreviewA11y': 'Close preview',
	'reports.evidence.enlargedA11y': 'Enlarged evidence',
	'reports.evidence.loadError': 'Could not load image.',
	'reports.evidence.empty': 'No images were attached.',

	// New report form
	'reports.new.faultHeader': 'Report a Fault',
	'reports.new.serviceHeader': 'Request a Service',
	'reports.new.whatHappened': 'What happened?',
	'reports.new.whatNeeded': 'What do you need?',
	'reports.new.faultType': 'Fault type',
	'reports.new.serviceType': 'Service type',
	'reports.new.categoryLabel': 'Category',
	'reports.new.subjectLabel': 'Subject',
	'reports.new.departmentLabel': 'Area',
	'reports.new.campusLabel': 'Campus',
	'reports.new.locationFaultLabel': 'Where did it happen?',
	'reports.new.locationServiceLabel': 'Where is it needed?',
	'reports.new.locationFaultPlaceholder': 'E.g. Building C, Room 4',
	'reports.new.locationServicePlaceholder': 'E.g. North hallway, ground floor',
	'reports.new.specifyFault': 'Specify the fault',
	'reports.new.specifyService': 'Specify the supply / service',
	'reports.new.otherFaultPlaceholder': 'Briefly describe the fault subject...',
	'reports.new.otherServicePlaceholder':
		'Describe what supply or service you need...',
	'reports.new.otherFaultError': 'Briefly describe the fault subject.',
	'reports.new.otherServiceError':
		'Describe what supply or service you need.',
	'reports.new.detailsLabel': 'Details',
	'reports.new.detailsFaultPlaceholder': 'Describe the problem...',
	'reports.new.detailsServicePlaceholder':
		'Describe what you need in more detail...',
	'reports.new.whereTitle': 'Where?',
	'reports.new.departmentsErrorTitle': 'Could not load your areas',
	'reports.new.departmentsErrorDesc': 'Retry to select a department.',
	'reports.new.departmentPlaceholder': 'Select an area...',
	'reports.new.campusPlaceholder': 'Select a campus...',
	'reports.new.evidenceTitle': 'Evidence (Optional)',
	'reports.new.evidenceSubtitle': 'Attach up to 2 photos of the issue.',
	'reports.new.processingPhoto': 'Processing photo...',
	'reports.new.limitReached': 'Limit reached',
	'reports.new.addPhotos': 'Add photos',
	'reports.new.maxTwo': 'max. 2',
	'reports.new.selectEvidenceTitle': 'Select Evidence',
	'reports.new.takePhoto': 'Take photo',
	'reports.new.chooseGallery': 'Choose from gallery',
	'reports.new.enlargeEvidenceA11y': 'Enlarge evidence {index}',
	'reports.new.removeEvidenceA11y': 'Remove evidence {index}',
	'reports.new.impactSectionTitle': 'Impact Assessment',
	'reports.new.impactSectionSubtitle':
		'Does this fault prevent normal activities?',
	'reports.new.impactLabel': 'Impact',
	'reports.new.impactLowDesc':
		'Cosmetic issue or minor noise; activities continue normally.',
	'reports.new.impactMediumDesc':
		'Alternatives are available, but work is partially limited.',
	'reports.new.impactHighDesc':
		'Activities cannot continue until this is resolved.',
	'reports.new.missingFieldsTitle': 'Missing fields',
	'reports.new.submit': 'Submit & Finish',
	'reports.new.unsavedTitle': 'You have unsaved changes',
	'reports.new.unsavedMessage':
		'Are you sure you want to leave? Entered data will be lost.',
	'reports.new.keepEditing': 'Keep editing',
	'reports.new.discardChanges': 'Leave without saving',

	// Report details screen & component
	'reports.detail.notFound': 'Report not found',
	'reports.detail.numberLabel': 'Report No.',
	'reports.detail.startWork': 'Start Work',
	'reports.detail.resolve': 'Resolve',
	'reports.detail.closeReport': 'Close Report',
	'reports.detail.reopen': 'Reopen',
	'reports.detail.approve': 'Approve',
	'reports.detail.reject': 'Reject',
	'reports.detail.cancelReport': 'Cancel',
	'reports.detail.lastUpdated': 'Last updated:',
	'reports.detail.currentOwner': 'Current owner',
	'reports.detail.nextAction': 'Next action:',
	'reports.detail.guidanceA11y':
		'Current owner: {owner}. Next action: {nextAction}',
	'reports.detail.detailsTitle': 'Details',
	'reports.detail.typeLabel': 'Type',
	'reports.detail.typeFault': 'Fault',
	'reports.detail.typeService': 'Service',
	'reports.detail.categoryLabel': 'Category',
	'reports.detail.campusLabel': 'Campus',
	'reports.detail.whereLabel': 'Where?',
	'reports.detail.impactLabel': 'Impact',
	'reports.detail.priorityLabel': 'Priority',
	'reports.detail.changePriorityA11y': 'Change priority',
	'reports.detail.change': 'Change',
	'reports.detail.createdAtLabel': 'Created at',
	'reports.detail.slaDeadlineLabel': 'SLA Deadline',
	'reports.detail.reopenReasonTitle': 'Reopen reason',
	'reports.detail.reopenedBy': 'Reopened by {name}',
	'reports.detail.reopenReasonA11y': 'Reopen reason: {comment}',
	'reports.detail.reopenReasonByA11y':
		'Reopen reason: {comment}. Reopened by {name}',
	'reports.detail.rejectionReasonTitle': 'Rejection reason',
	'reports.detail.rejectedBy': 'Rejected by {name}',
	'reports.detail.rejectionReasonA11y': 'Rejection reason: {comment}',
	'reports.detail.rejectionReasonByA11y':
		'Rejection reason: {comment}. Rejected by {name}',
	'reports.detail.specialtyPreviewNotice':
		'Preview of a fault available by specialty.',
	'reports.detail.descriptionTitle': 'Description',
	'reports.detail.createdByTitle': 'Created by',
	'reports.detail.assignedToTitle': 'Assigned to',
	'reports.detail.noAssignee': 'No staff assigned at the moment.',
	'reports.detail.assignTech': 'Assign Technician',
	'reports.detail.fromTitle': 'From',
	'reports.detail.noDepartment': 'This report does not belong to any area.',
	'reports.detail.tabHistory': 'History',
	'reports.detail.tabWorkLogs': 'Work log',
	'reports.detail.addComment': 'Add Comment',
	'reports.detail.changedBy': 'Changed by',
	'reports.detail.systemEscalation': 'System / Automatic SLA escalation',
	'reports.detail.emptyHistoryTitle': 'No history',
	'reports.detail.emptyHistoryDesc':
		'No status changes have been recorded for this report yet.',
	'reports.detail.priorityAttentionTag': 'Priority attention',
	'reports.detail.commentBy': 'Comment by',
	'reports.detail.emptyWorkLogsTitle': 'No comments',
	'reports.detail.emptyWorkLogsDesc':
		'No work log comments have been recorded for this report yet.',

	// Assign Technician Sheet
	'reports.assign.title': 'Assign Technician',
	'reports.assign.reassignTitle': 'Reassign Technician',
	'reports.assign.searchPlaceholder': 'Search by name or email...',
	'reports.assign.specialtyFilter': 'Specialty:',
	'reports.assign.loadErrorTitle': 'Could not load technicians',
	'reports.assign.loadErrorDesc':
		'A problem occurred while querying available staff. Please try again.',
	'reports.assign.emptyTitle': 'No technicians',
	'reports.assign.emptyDesc':
		'No active technicians matched the current filters.',
	'reports.assign.currentAssignee': 'Current assignee',
	'reports.assign.commentOptional': 'Comment (optional)',
	'reports.assign.commentPlaceholder':
		'Write a comment (5 to 500 characters)...',
	'reports.assign.back': 'Back',
	'reports.assign.assign': 'Assign',
	'reports.assign.reassign': 'Reassign',

	// Priority Sheet
	'reports.priority.title': 'Change Priority',
	'reports.priority.description':
		'Select the new priority for this report.',
	'reports.priority.saving': 'Saving...',

	// Work Log Sheet
	'reports.workLog.title': 'Add Work Log',
	'reports.workLog.description':
		'Describe progress, work completed, or pending items on this report.',
	'reports.workLog.label': 'Work log',
	'reports.workLog.placeholder':
		'Write progress or completed work (max 500 characters)...',
	'reports.workLog.requiresAttention':
		'Priority attention for General Services',

	// Transition Sheet
	'reports.transition.commentOptional': 'Comment (optional)',
	'reports.transition.commentPlaceholder':
		'Write a comment (5 to 500 characters)...',
	'reports.transition.requiredError': 'A reason is required.',
	'reports.transition.reasonLengthError':
		'The reason must be between 5 and {max} characters.',
	'reports.transition.commentLengthError':
		'The comment must be between 5 and {max} characters.',
	'reports.transition.APPROVED.title': 'Approve Report',
	'reports.transition.APPROVED.desc':
		'The report will move to the General Services queue for assignment.',
	'reports.transition.APPROVED.confirm': 'Approve',
	'reports.transition.REJECTED.title': 'Reject Report',
	'reports.transition.REJECTED.desc':
		'The report will be marked as rejected. Please provide a reason.',
	'reports.transition.REJECTED.confirm': 'Reject',
	'reports.transition.REJECTED.label': 'Rejection reason',
	'reports.transition.REJECTED.placeholder':
		'Describe the reason (minimum 5 characters)...',
	'reports.transition.IN_PROGRESS.title': 'Start Work',
	'reports.transition.IN_PROGRESS.desc':
		'The report status will change to "In Progress" and maintenance work will begin.',
	'reports.transition.IN_PROGRESS.confirm': 'Start',
	'reports.transition.RESOLVED.title': 'Mark as Resolved',
	'reports.transition.RESOLVED.desc':
		'Confirm that the fault or service has been resolved by the technician.',
	'reports.transition.RESOLVED.confirm': 'Resolve',
	'reports.transition.CLOSED.title': 'Close Report',
	'reports.transition.CLOSED.desc':
		'You will verify and close the resolved report. This action is final.',
	'reports.transition.CLOSED.confirm': 'Close',
	'reports.transition.REOPENED.title': 'Reopen Report',
	'reports.transition.REOPENED.desc':
		'The report will return to "In Progress" so the technician can address the notes.',
	'reports.transition.REOPENED.confirm': 'Reopen',
	'reports.transition.REOPENED.label': 'Reopen reason',
	'reports.transition.REOPENED.placeholder':
		'Describe the reason (5 to 500 characters)...',
	'reports.transition.CANCELLED.title': 'Cancel Report',
	'reports.transition.CANCELLED.desc':
		'The report will be marked as cancelled and can no longer be processed.',
	'reports.transition.CANCELLED.confirm': 'Cancel',

	// Manager Report History Screen
	'reports.history.faultsTitle': 'Fault History',
	'reports.history.servicesTitle': 'Service History',
	'reports.history.faultsSubtitle':
		'Complete history of closed, cancelled, or rejected faults.',
	'reports.history.servicesSubtitle':
		'Complete history of closed, cancelled, or rejected service requests.',
	'reports.history.searchPlaceholder': 'Search...',
	'reports.history.filterFaultsTitle': 'Filter fault history',
	'reports.history.filterServicesTitle': 'Filter service history',
	'reports.history.statusFilter': 'Status:',
	'reports.history.categoryFilter': 'Category:',
	'reports.history.campusFilter': 'Campus:',
	'reports.history.priorityFilter': 'Priority:',
	'reports.history.impactFilter': 'Impact:',
	'reports.history.loadErrorTitle': 'Could not load history',
	'reports.history.loadErrorDesc':
		'A connection problem occurred with the server.',
	'reports.history.emptyFilteredTitle': 'No results',
	'reports.history.emptyFilteredDesc':
		'Try adjusting the filters or search term.',
	'reports.history.emptyTitle': 'No archived records',
	'reports.history.emptyFaultsDesc':
		'Closed, cancelled, or rejected faults will appear in this section.',
	'reports.history.emptyServicesDesc':
		'Closed, cancelled, or rejected requests will appear in this section.',
};
