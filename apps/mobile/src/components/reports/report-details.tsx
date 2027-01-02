import { brand, rounded, spacing, ThemeColors } from '@/constants/theme';
import { useHaptics } from '@/hooks/use-haptics';
import {
	useAddWorkLog,
	useAssignReport,
	useReportTransition,
	useUpdateReportPriority,
} from '@/hooks/use-reports';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { formatReportDate } from '@/lib/utils';
import { evidenceImageSource } from '@/services/api';
import { useAuthStore } from '@/stores/use-auth-store';
import { commonStyles, createSharedStyles } from '@/styles/common';
import { ReportStatus, ReportType, Role } from '@/types/domain.types';
import { ApiReport } from '@/types/reports.types';
import {
	IMPACT_CONFIG,
	STATUS_CONFIG,
	getCampusLabel,
	getImpactLabel,
	getLocalizedCategoryConfig,
	getPriorityLabel,
	getStatusLabel,
} from '@/utils/labels';
import { getLatestRejectionReason } from '@/utils/rejection-reason';
import { getLatestReopenReason } from '@/utils/reopen-reason';
import { getReportActionPermissions } from '@/utils/report-actions';
import {
	getReportGuidance,
	type ReportGuidanceTone,
} from '@/utils/report-guidance';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Avatar from '../common/avatar';
import { Box } from '../common/box';
import { Button } from '../common/button';
import { EmptyState } from '../common/empty-state';
import { IconButton } from '../common/icon-button';
import SectionTitle from '../common/section-title';
import Skeleton from '../common/skeleton';
import StyledText from '../common/styled-text';
import { TabSwitcher } from '../common/tab-switcher';
import { Tag } from '../common/tag';
import AddWorkLogSheet from './add-work-log-sheet';
import AssignTechnicianSheet from './assign-technician-sheet';
import { EvidencePreviewModal } from './evidence-preview';
import PrioritySheet from './priority-sheet';
import TransitionSheet, {
	ReportTransitionAction,
} from './report-transition-sheet';

interface ReportDetailsProps {
	report: ApiReport;
}

type ReportDetailsTab = 'history' | 'worklogs';

interface ManagerLinkProps {
	label: string;
	href: Href;
	isManager: boolean;
	variant?: 'labelBold' | 'captionBold';
}

function ManagerLink({
	label,
	href,
	isManager,
	variant = 'labelBold',
}: ManagerLinkProps) {
	const router = useRouter();
	const haptics = useHaptics();
	const styles = useStyles((c) => createStyles(c));

	if (!isManager) {
		return (
			<StyledText variant={variant} truncate>
				{label}
			</StyledText>
		);
	}

	return (
		<Pressable
			onPress={() => {
				haptics.light();
				router.push(href);
			}}
			hitSlop={8}
		>
			<StyledText variant={variant} truncate style={styles.managerLink}>
				{label}
			</StyledText>
		</Pressable>
	);
}

interface EvidenceImagesProps {
	urls: string[];
}

function EvidenceImages({ urls }: EvidenceImagesProps) {
	const styles = useStyles((c) => createStyles(c));
	const { colors } = useThemeColors();
	const { t } = useT();
	const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	const token = useAuthStore((state) => state.token);
	const imageSources = useMemo(
		() =>
			new Map(urls.map((url) => [url, evidenceImageSource(url, token)])),
		[urls, token],
	);

	const hasImageError = (url: string) => Boolean(imageErrors[url]);
	const setImageError = (url: string) =>
		setImageErrors((prev) => ({ ...prev, [url]: true }));

	const renderImageCard = (url: string, index: number, total: number) => {
		const source = imageSources.get(url);
		const isError = !source || hasImageError(url);
		return (
			<Pressable
				key={url}
				disabled={isError}
				onPress={() => setPreviewUrl(url)}
				style={[
					styles.evidenceCard,
					total >= 2
						? index === 0
							? styles.evidenceCardFirst
							: styles.evidenceCardSecond
						: styles.evidenceCardSingle,
				]}
			>
				{isError ? (
					<View style={styles.evidenceCardErrorContent}>
						<Ionicons
							name="images-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText
							variant="captionSemiBold"
							muted
							style={{ textAlign: 'center' }}
						>
							{t('reports.evidence.loadError')}
						</StyledText>
					</View>
				) : (
					<Image
						source={source}
						cachePolicy="none"
						style={styles.evidenceImage}
						contentFit="cover"
						transition={150}
						onError={() => setImageError(url)}
					/>
				)}
			</Pressable>
		);
	};

	return (
		<>
			<View style={styles.evidenceContainer}>
				{urls.length === 0 ? (
					<View style={[styles.evidenceCard, styles.evidenceEmpty]}>
						<Ionicons
							name="images-outline"
							size={24}
							color={colors.onSurfaceVariant}
						/>
						<StyledText
							variant="captionSemiBold"
							muted
							style={{ textAlign: 'center' }}
						>
							{t('reports.evidence.empty')}
						</StyledText>
					</View>
				) : urls.length >= 2 ? (
					<View style={styles.evidenceStack}>
						{renderImageCard(urls[0], 0, urls.length)}
						{renderImageCard(urls[1], 1, urls.length)}
					</View>
				) : (
					<View style={styles.evidenceSingle}>
						{renderImageCard(urls[0], 0, 1)}
					</View>
				)}
			</View>

			<EvidencePreviewModal
				source={previewUrl ? imageSources.get(previewUrl) : undefined}
				onClose={() => setPreviewUrl(null)}
			/>
		</>
	);
}

export default function ReportDetails({ report }: ReportDetailsProps) {
	// ==========================================
	// styles
	// ==========================================
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const { colors, isDark } = useThemeColors();
	const { t, locale } = useT();
	const rejectionAccentColor = isDark ? brand.danger : '#b91c1c';
	const reopenAccentColor = isDark ? brand.secondary : '#b45309';

	// ==========================================
	// config
	// ==========================================
	const router = useRouter();
	const { user } = useAuthStore();
	const [activeTab, setActiveTab] = useState<ReportDetailsTab>('history');

	const transitionMutation = useReportTransition(report.id);
	const assignMutation = useAssignReport(report.id);
	const workLogMutation = useAddWorkLog(report.id);
	const priorityMutation = useUpdateReportPriority(report.id);

	// conditional buttons
	const {
		canApprove,
		canReject,
		canStart,
		canResolve,
		canClose,
		canReopen,
		canCancel,
		canAssign,
		canReassign,
		canAddWorkLog,
		canEditPriority,
	} = getReportActionPermissions(report, user);

	const [transitionAction, setTransitionAction] =
		useState<ReportTransitionAction | null>(null);
	const [isAssignSheetOpen, setIsAssignSheetOpen] = useState(false);
	const [isWorkLogSheetOpen, setIsWorkLogSheetOpen] = useState(false);
	const [isPrioritySheetOpen, setIsPrioritySheetOpen] = useState(false);

	const handleConfirmTransition = (comment?: string) => {
		if (!transitionAction) return;
		transitionMutation.mutate(
			{ status: transitionAction, comment },
			{
				onSuccess: () => setTransitionAction(null),
			},
		);
	};

	const handleConfirmAssign = (assignedToId: string, comment?: string) => {
		const isReassign = Boolean(report.assignedToId);
		assignMutation.mutate(
			{ assignedToId, comment, isReassign },
			{
				onSuccess: () => setIsAssignSheetOpen(false),
			},
		);
	};

	const handleConfirmWorkLog = (payload: {
		comment: string;
		requiresManagerAttention: boolean;
	}) => {
		workLogMutation.mutate(payload, {
			onSuccess: () => setIsWorkLogSheetOpen(false),
		});
	};

	const handleConfirmPriority = (priority: typeof report.priority) => {
		priorityMutation.mutate(priority, {
			onSuccess: () => setIsPrioritySheetOpen(false),
		});
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	const rejectionReason = useMemo(
		() => getLatestRejectionReason(report.status, report.statusHistory),
		[report.status, report.statusHistory],
	);
	const reopenReason = useMemo(
		() => getLatestReopenReason(report.status, report.statusHistory),
		[report.status, report.statusHistory],
	);
	const guidance = useMemo(
		() => getReportGuidance(report, user?.role, user?.id),
		[report, user?.role, user?.id],
	);
	const guidanceBadgeStyle: Record<
		ReportGuidanceTone,
		{ bg: string; fg: string; icon: 'time-outline' | 'compass-outline' | 'checkmark-circle-outline' | 'alert-circle-outline' }
	> = {
		warning: {
			bg: brand.brutalistYellow,
			fg: '#18181b',
			icon: 'time-outline',
		},
		info: {
			bg: brand.primary,
			fg: '#ffffff',
			icon: 'compass-outline',
		},
		success: {
			bg: brand.brutalistGreen,
			fg: '#18181b',
			icon: 'checkmark-circle-outline',
		},
		danger: {
			bg: brand.danger,
			fg: '#ffffff',
			icon: 'alert-circle-outline',
		},
		neutral: {
			bg: brand.cancel,
			fg: '#ffffff',
			icon: 'compass-outline',
		},
	};
	const activeGuidanceBadge = guidanceBadgeStyle[guidance.tone];

	return (
		<View style={styles.container}>
			{!report.queuePreview &&
				(report.type === ReportType.FAULT ||
					report.evidenceUrls.length > 0) && (
					<EvidenceImages
						key={`${report.id}/${user?.id}`}
						urls={report.evidenceUrls}
					/>
				)}

			<Box contentStyle={styles.header}>
				<View style={[commonStyles.rowBetween, { gap: spacing.sp3 }]}>
					<StyledText
						variant="captionBold"
						uppercase
						style={styles.badge}
					>
						{t('reports.detail.numberLabel')}
					</StyledText>
					<StyledText variant="labelBold" truncate>
						#{report.id}
					</StyledText>
				</View>

				<StyledText variant="h1" style={{ textAlign: 'center' }}>
					{report.subject}
				</StyledText>

				<Tag
					label={getStatusLabel(report.status, locale)}
					backgroundColor={STATUS_CONFIG[report.status].color}
					textColor={STATUS_CONFIG[report.status].textColor}
					style={{
						alignSelf: 'center',
					}}
				/>

				<View style={sharedStyles.divider} />

				{/* Acciones */}
				{canStart ||
				canResolve ||
				canClose ||
				canReopen ||
				canCancel ||
				canApprove ||
				canReject ? (
					<View style={styles.actionsContainer}>
						{canStart && (
							<Button
								onPress={() =>
									setTransitionAction('IN_PROGRESS')
								}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.startWork')}
								</Button.Text>
							</Button>
						)}

						{canResolve && (
							<Button
								onPress={() => setTransitionAction('RESOLVED')}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.resolve')}
								</Button.Text>
							</Button>
						)}

						{canClose && (
							<Button
								onPress={() => setTransitionAction('CLOSED')}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.closeReport')}
								</Button.Text>
							</Button>
						)}

						{canReopen && (
							<Button
								variant="danger"
								onPress={() => setTransitionAction('REOPENED')}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.reopen')}
								</Button.Text>
							</Button>
						)}

						{canApprove && (
							<Button
								onPress={() => setTransitionAction('APPROVED')}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.approve')}
								</Button.Text>
							</Button>
						)}

						{canReject && (
							<Button
								variant="danger"
								onPress={() => setTransitionAction('REJECTED')}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.reject')}
								</Button.Text>
							</Button>
						)}

						{canCancel && (
							<Button
								variant="nothing"
								onPress={() => setTransitionAction('CANCELLED')}
								disabled={transitionMutation.isPending}
							>
								<Button.Text className="uppercase">
									{t('reports.detail.cancelReport')}
								</Button.Text>
							</Button>
						)}
					</View>
				) : null}

				<View style={sharedStyles.divider} />

				<StyledText variant="label" style={{ textAlign: 'right' }}>
					<StyledText variant="labelBold">
						{t('reports.detail.lastUpdated')}
					</StyledText>{' '}
					{formatReportDate(report.updatedAt, locale)}
				</StyledText>

				<View
					style={[
						styles.bottomDecoration,
						{ backgroundColor: STATUS_CONFIG[report.status].color },
					]}
				/>
			</Box>

			{/* Propietario actual / Siguiente acción (soft card + brutalist icon badge) */}
			<View
				className="shadow-sm"
				style={[sharedStyles.card, styles.guidanceCard]}
				accessibilityLabel={t('reports.detail.guidanceA11y', {
					owner: guidance.owner,
					nextAction: guidance.nextAction,
				})}
			>
				<View style={styles.guidanceRow}>
					<View
						style={[
							styles.guidanceBadge,
							{ backgroundColor: activeGuidanceBadge.bg },
						]}
					>
						<Ionicons
							name={activeGuidanceBadge.icon}
							size={20}
							color={activeGuidanceBadge.fg}
						/>
					</View>
					<View style={styles.guidanceContent}>
						<StyledText variant="captionBold" uppercase muted>
							{t('reports.detail.currentOwner')}
						</StyledText>
						<StyledText variant="labelBold">
							{guidance.owner}
						</StyledText>
						<StyledText variant="label" muted>
							<StyledText variant="labelBold">
								{t('reports.detail.nextAction')}
							</StyledText>{' '}
							{guidance.nextAction}
						</StyledText>
					</View>
				</View>
				{guidance.recoveryCta ? (
					<View style={{ alignSelf: 'flex-start' }}>
						<Button
							onPress={() =>
								router.push(guidance.recoveryCta!.href as Href)
							}
						>
							<Button.Icon>
								<Ionicons
									name="add-circle-outline"
									size={18}
									color="#ffffff"
								/>
							</Button.Icon>
							<Button.Text className="uppercase">
								{guidance.recoveryCta.label}
							</Button.Text>
						</Button>
					</View>
				) : null}
			</View>

			<SectionTitle
				title={t('reports.detail.detailsTitle')}
				indicatorStyle={{
					backgroundColor: STATUS_CONFIG[report.status].color,
				}}
			/>

			<View
				className="border-outline-variant border-2 border-dashed shadow-sm"
				style={[sharedStyles.card, { gap: spacing.sp2 }]}
			>
				<View style={commonStyles.rowBetween}>
					<StyledText variant="bodyBold">
						{t('reports.detail.typeLabel')}
					</StyledText>
					<StyledText>
						{report.type === ReportType.FAULT
							? t('reports.detail.typeFault')
							: t('reports.detail.typeService')}
					</StyledText>
				</View>

				<View style={sharedStyles.divider} />

				<View style={commonStyles.rowBetween}>
					<StyledText variant="bodyBold">
						{t('reports.detail.categoryLabel')}
					</StyledText>
					{(() => {
						const categoryConfig = getLocalizedCategoryConfig(
							report.category,
							locale,
						);
						if (!categoryConfig) return null;
						return (
							<Tag
								label={categoryConfig.label}
								backgroundColor={categoryConfig.color}
								textColor={categoryConfig.textColor}
								icon={categoryConfig.icon}
							/>
						);
					})()}
				</View>

				<View style={sharedStyles.divider} />

				<View
					style={[
						commonStyles.rowBetween,
						{ flex: 1, gap: spacing.sp2 },
					]}
				>
					<StyledText variant="bodyBold">
						{t('reports.detail.campusLabel')}
					</StyledText>
					<StyledText truncate>
						{getCampusLabel(report.sede, locale)}
					</StyledText>
				</View>

				<View style={sharedStyles.divider} />

				<View
					style={[
						commonStyles.rowBetween,
						{ flexWrap: 'wrap', gap: spacing.sp2 },
					]}
				>
					<StyledText variant="bodyBold">
						{t('reports.detail.whereLabel')}
					</StyledText>
					<StyledText>{report.location}</StyledText>
				</View>

				{report.type === ReportType.FAULT && (
					<>
						<View style={sharedStyles.divider} />

						<View style={commonStyles.rowBetween}>
							<StyledText variant="bodyBold">
								{t('reports.detail.impactLabel')}
							</StyledText>
							<Tag
								label={getImpactLabel(report.impact, locale)}
								backgroundColor={
									IMPACT_CONFIG[report.impact].color
								}
								textColor={
									IMPACT_CONFIG[report.impact].textColor
								}
							/>
						</View>
					</>
				)}

				<View style={sharedStyles.divider} />

				<View style={commonStyles.rowBetween}>
					<StyledText variant="bodyBold">
						{t('reports.detail.priorityLabel')}
					</StyledText>
					<View style={[commonStyles.rowCenter, { gap: spacing.sp2 }]}>
						<StyledText>
							{getPriorityLabel(report.priority, locale)}
						</StyledText>
						{canEditPriority && (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={t(
									'reports.detail.changePriorityA11y',
								)}
								hitSlop={8}
								disabled={priorityMutation.isPending}
								onPress={() => setIsPrioritySheetOpen(true)}
							>
								<StyledText
									variant="captionBold"
									style={styles.managerLink}
								>
									{t('reports.detail.change')}
								</StyledText>
							</Pressable>
						)}
					</View>
				</View>

				<View style={sharedStyles.divider} />

				<View style={[commonStyles.rowBetween, { gap: spacing.sp2 }]}>
					<StyledText variant="bodyBold">
						{t('reports.detail.createdAtLabel')}
					</StyledText>
					<StyledText>
						{formatReportDate(report.createdAt, locale)}
					</StyledText>
				</View>

				{report.slaDeadline && (
					<>
						<View style={sharedStyles.divider} />

						<View
							style={[
								commonStyles.rowBetween,
								{ gap: spacing.sp2 },
							]}
						>
							<StyledText variant="bodyBold">
								{t('reports.detail.slaDeadlineLabel')}
							</StyledText>
							<StyledText
								variant="labelBold"
								style={{ color: rejectionAccentColor }}
							>
								{formatReportDate(report.slaDeadline, locale)}
							</StyledText>
						</View>
					</>
				)}
			</View>

			{reopenReason && (
				<View
					style={styles.reopenCallout}
					accessibilityRole="text"
					accessibilityLabel={
						reopenReason.changedBy?.name
							? t('reports.detail.reopenReasonByA11y', {
									comment: reopenReason.comment ?? '',
									name: reopenReason.changedBy.name,
								})
							: t('reports.detail.reopenReasonA11y', {
									comment: reopenReason.comment ?? '',
								})
					}
				>
					<View style={styles.rejectionHeader}>
						<Ionicons
							name="refresh-circle-outline"
							size={18}
							color={reopenAccentColor}
						/>
						<StyledText
							variant="captionBold"
							uppercase
							style={{ color: reopenAccentColor }}
						>
							{t('reports.detail.reopenReasonTitle')}
						</StyledText>
					</View>
					<StyledText variant="body">
						{reopenReason.comment}
					</StyledText>
					{reopenReason.changedBy?.name ? (
						<StyledText variant="caption" muted>
							{t('reports.detail.reopenedBy', {
								name: reopenReason.changedBy.name,
							})}
						</StyledText>
					) : null}
				</View>
			)}

			{rejectionReason && (
				<View
					style={styles.rejectionCallout}
					accessibilityRole="text"
					accessibilityLabel={
						rejectionReason.changedBy?.name
							? t('reports.detail.rejectionReasonByA11y', {
									comment: rejectionReason.comment ?? '',
									name: rejectionReason.changedBy.name,
								})
							: t('reports.detail.rejectionReasonA11y', {
									comment: rejectionReason.comment ?? '',
								})
					}
				>
					<View style={styles.rejectionHeader}>
						<Ionicons
							name="close-circle-outline"
							size={18}
							color={rejectionAccentColor}
						/>
						<StyledText
							variant="captionBold"
							uppercase
							style={{ color: rejectionAccentColor }}
						>
							{t('reports.detail.rejectionReasonTitle')}
						</StyledText>
					</View>
					<StyledText variant="body">
						{rejectionReason.comment}
					</StyledText>
					{rejectionReason.changedBy?.name ? (
						<StyledText variant="caption" muted>
							{t('reports.detail.rejectedBy', {
								name: rejectionReason.changedBy.name,
							})}
						</StyledText>
					) : null}
				</View>
			)}

			{report.queuePreview ? (
				<StyledText variant="body" muted>
					{t('reports.detail.specialtyPreviewNotice')}
				</StyledText>
			) : (
				<>
					<SectionTitle
						title={t('reports.detail.descriptionTitle')}
						indicatorStyle={{
							backgroundColor: STATUS_CONFIG[report.status].color,
						}}
					/>

					<View className="shadow-sm" style={sharedStyles.card}>
						<StyledText variant="body">
							{report.description}
						</StyledText>
					</View>
				</>
			)}

			{report.createdBy && (
				<>
					<SectionTitle
						title={t('reports.detail.createdByTitle')}
						indicatorStyle={{
							backgroundColor: STATUS_CONFIG[report.status].color,
						}}
					/>

					<View
						className="shadow-sm"
						style={[
							sharedStyles.card,
							{
								flexDirection: 'row',
								gap: spacing.sp3,
								alignItems: 'center',
							},
						]}
					>
						<Avatar
							config={report.createdBy.avatar}
							photoUrl={report.createdBy.avatarPhotoUrl}
							size="md"
							shape="circle"
						/>
						<View style={{ gap: spacing.sp0_5, flex: 1 }}>
							<ManagerLink
								label={report.createdBy.name}
								href={`/users/${report.createdBy.id}`}
								isManager={user?.role === Role.MANAGER}
							/>
							<StyledText variant="label" truncate>
								{report.createdBy.email}
							</StyledText>
						</View>
					</View>
				</>
			)}

			<SectionTitle
				title={t('reports.detail.assignedToTitle')}
				indicatorStyle={{
					backgroundColor: STATUS_CONFIG[report.status].color,
				}}
			/>

			{report.assignedTo ? (
				<View
					className="shadow-sm"
					style={[
						sharedStyles.card,
						{
							flexDirection: 'row',
							gap: spacing.sp3,
							alignItems: 'center',
						},
					]}
				>
					<Avatar
						config={report.assignedTo.avatar}
						photoUrl={report.assignedTo.avatarPhotoUrl}
						size="md"
						shape="circle"
					/>
					<View style={{ gap: spacing.sp0_5, flex: 1 }}>
						<ManagerLink
							label={report.assignedTo.name}
							href={`/users/${report.assignedTo.id}`}
							isManager={user?.role === Role.MANAGER}
						/>
						<StyledText variant="label" truncate>
							{report.assignedTo.email}
						</StyledText>
					</View>

					{canReassign && (
						<IconButton
							style={{ marginLeft: 'auto' }}
							onPress={() => setIsAssignSheetOpen(true)}
						>
							<IconButton.Icon name="swap-horizontal" />
						</IconButton>
					)}
				</View>
			) : (
				<View
					className="border-outline-variant border-2 border-dashed shadow-sm"
					style={[sharedStyles.card, { gap: spacing.sp4 }]}
				>
					<View
						style={{
							flexDirection: 'row',
							gap: spacing.sp2,
							alignItems: 'center',
						}}
					>
						<Ionicons
							name="person-outline"
							color={colors.onSurfaceVariant}
							size={24}
						/>
						<StyledText variant="label" muted>
							{t('reports.detail.noAssignee')}
						</StyledText>
					</View>
					{canAssign && (
						<View style={{ alignSelf: 'flex-start' }}>
							<Button onPress={() => setIsAssignSheetOpen(true)}>
								<Button.Text className="uppercase">
									{t('reports.detail.assignTech')}
								</Button.Text>
							</Button>
						</View>
					)}
				</View>
			)}

			<SectionTitle
				title={t('reports.detail.fromTitle')}
				indicatorStyle={{
					backgroundColor: STATUS_CONFIG[report.status].color,
				}}
			/>

			{report.departmentId ? (
				<View
					className="shadow-sm"
					style={[
						sharedStyles.card,
						{
							flexDirection: 'row',
							gap: spacing.sp2,
							alignItems: 'center',
						},
					]}
				>
					<Ionicons
						name="business-outline"
						color={colors.onSurfaceVariant}
						size={24}
					/>
					<ManagerLink
						label={report.department?.name ?? ''}
						href={`/departments/${report.department?.id}`}
						isManager={user?.role === Role.MANAGER}
					/>
				</View>
			) : (
				<View
					className="border-outline-variant border-2 border-dashed shadow-sm"
					style={sharedStyles.card}
				>
					<View
						style={{
							flexDirection: 'row',
							gap: spacing.sp2,
							alignItems: 'center',
						}}
					>
						<Ionicons
							name="business-outline"
							color={colors.onSurfaceVariant}
							size={24}
						/>
						<StyledText variant="label" muted>
							{t('reports.detail.noDepartment')}
						</StyledText>
					</View>
				</View>
			)}

			{report.queuePreview ? null : user?.role === Role.MANAGER ||
			  user?.role === Role.TECHNICIAN ? (
				<TabSwitcher
					value={activeTab}
					onValueChange={setActiveTab}
					style={{ marginInline: 'auto', marginTop: spacing.sp4 }}
				>
					<TabSwitcher.Tab
						value="history"
						label={t('reports.detail.tabHistory')}
						icon="git-branch-outline"
					/>
					<TabSwitcher.Tab
						value="worklogs"
						label={t('reports.detail.tabWorkLogs')}
						icon="journal-outline"
					/>
				</TabSwitcher>
			) : (
				<SectionTitle
					title={
						activeTab === 'history'
							? t('reports.detail.tabHistory')
							: t('reports.detail.tabWorkLogs')
					}
					indicatorStyle={{
						backgroundColor: STATUS_CONFIG[report.status].color,
					}}
				/>
			)}

			{!report.queuePreview &&
				activeTab !== 'history' &&
				canAddWorkLog && (
					<Button
						style={{
							alignSelf: 'flex-end',
							marginTop: spacing.sp6,
						}}
						onPress={() => setIsWorkLogSheetOpen(true)}
						variant="secondary"
					>
						<Button.Text className="uppercase">
							{t('reports.detail.addComment')}
						</Button.Text>
					</Button>
				)}

			{report.queuePreview ? null : activeTab === 'history' ? (
				report.statusHistory && report.statusHistory.length > 0 ? (
					report.statusHistory.map((historyItem) => (
						<Box
							shadowOffset={0.5}
							borderRadius={12}
							key={historyItem.id}
							contentStyle={styles.historyItemCard}
						>
							<View
								style={[
									commonStyles.rowCenter,
									{ gap: spacing.sp2 },
								]}
							>
								<Tag
									label={getStatusLabel(
										historyItem.status,
										locale,
									)}
									backgroundColor={
										STATUS_CONFIG[historyItem.status].color
									}
									textColor={
										STATUS_CONFIG[historyItem.status]
											.textColor
									}
								/>
								<StyledText variant="captionBold" muted>
									{formatReportDate(
										historyItem.createdAt,
										locale,
									)}
								</StyledText>
							</View>

							<StyledText>{historyItem.comment}</StyledText>

							<View
								style={[
									commonStyles.rowCenter,
									{ gap: spacing.sp1 },
								]}
							>
								<StyledText variant="captionSemiBold">
									{t('reports.detail.changedBy')}
								</StyledText>
								{historyItem.changedBy ? (
									<>
										<Avatar
											photoUrl={
												historyItem.changedBy
													.avatarPhotoUrl
											}
											config={
												historyItem.changedBy.avatar
											}
											shape="circle"
											size="sm"
											borderWidth={0}
											showShadow={false}
										/>
										<ManagerLink
											label={historyItem.changedBy.name}
											href={`/users/${historyItem.changedBy.id}`}
											isManager={
												user?.role === Role.MANAGER
											}
											variant="captionBold"
										/>
									</>
								) : (
									<View
										style={[
											commonStyles.rowCenter,
											{ gap: spacing.sp1 },
										]}
									>
										<Ionicons
											name="time-outline"
											size={14}
											color={colors.onSurfaceVariant}
										/>
										<StyledText variant="captionBold">
											{t(
												'reports.detail.systemEscalation',
											)}
										</StyledText>
									</View>
								)}
							</View>
						</Box>
					))
				) : (
					<EmptyState
						icon="git-branch-outline"
						title={t('reports.detail.emptyHistoryTitle')}
						description={t('reports.detail.emptyHistoryDesc')}
					/>
				)
			) : report.workLogs && report.workLogs.length > 0 ? (
				report.workLogs.map((workLog) => (
					<Box
						shadowOffset={0.5}
						borderRadius={12}
						key={workLog.id}
						contentStyle={styles.historyItemCard}
					>
						<View
							style={[
								commonStyles.rowCenter,
								{ flexWrap: 'wrap', gap: spacing.sp2 },
							]}
						>
							{workLog.requiresManagerAttention ? (
								<Tag
									label={t(
										'reports.detail.priorityAttentionTag',
									)}
									backgroundColor={brand.secondary}
									textColor="#18181b"
									icon="alert-circle-outline"
								/>
							) : null}
							<StyledText variant="captionBold" muted>
								{formatReportDate(workLog.createdAt, locale)}
							</StyledText>
						</View>

						<StyledText>{workLog.comment}</StyledText>

						<View
							style={[
								commonStyles.rowCenter,
								{ gap: spacing.sp1 },
							]}
						>
							<StyledText variant="captionSemiBold">
								{t('reports.detail.commentBy')}
							</StyledText>
							<Avatar
								photoUrl={workLog.technician.avatarPhotoUrl}
								config={
									typeof workLog.technician.avatar ===
									'object'
										? workLog.technician.avatar
										: null
								}
								shape="circle"
								size="sm"
								borderWidth={0}
								showShadow={false}
							/>
							<ManagerLink
								label={workLog.technician.name}
								href={`/users/${workLog.technician.id}`}
								isManager={user?.role === Role.MANAGER}
								variant="captionBold"
							/>
						</View>
					</Box>
				))
			) : (
				<>
					<EmptyState
						icon="journal-outline"
						title={t('reports.detail.emptyWorkLogsTitle')}
						description={t('reports.detail.emptyWorkLogsDesc')}
					/>
				</>
			)}

			<TransitionSheet
				isOpen={transitionAction !== null}
				action={transitionAction ?? 'CANCELLED'}
				isPending={transitionMutation.isPending}
				onClose={() => setTransitionAction(null)}
				onConfirm={handleConfirmTransition}
			/>

			{user?.role === Role.MANAGER && (
				<AssignTechnicianSheet
					isOpen={isAssignSheetOpen}
					isPending={assignMutation.isPending}
					reportId={report.id}
					currentAssigneeId={report.assignedToId}
					isReassign={Boolean(report.assignedToId)}
					onClose={() => setIsAssignSheetOpen(false)}
					onConfirm={handleConfirmAssign}
				/>
			)}

			{!report.queuePreview && canAddWorkLog && (
				<AddWorkLogSheet
					isOpen={isWorkLogSheetOpen}
					isPending={workLogMutation.isPending}
					onClose={() => setIsWorkLogSheetOpen(false)}
					onConfirm={handleConfirmWorkLog}
				/>
			)}

			{canEditPriority && (
				<PrioritySheet
					isOpen={isPrioritySheetOpen}
					currentPriority={report.priority}
					isPending={priorityMutation.isPending}
					onClose={() => setIsPrioritySheetOpen(false)}
					onConfirm={handleConfirmPriority}
				/>
			)}
		</View>
	);
}

export function ReportDetailsSkeleton() {
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	return (
		<View style={styles.container}>
			{/* Evidence images */}
			<View style={styles.skeletonEvidence}>
				<View
					style={[
						styles.evidenceCard,
						styles.evidenceCardSingle,
						styles.skeletonEvidenceCard,
					]}
				>
					<Skeleton width="100%" height={128} borderRadius={10} />
				</View>
				<View
					style={[
						styles.evidenceCard,
						styles.evidenceCardSecond,
						styles.skeletonEvidenceCard,
					]}
				>
					<Skeleton width="100%" height={128} borderRadius={10} />
				</View>
			</View>

			{/* Header card */}
			<View
				className="shadow-sm"
				style={[sharedStyles.card, styles.skeletonHeader]}
			>
				<View style={commonStyles.rowBetween}>
					<Skeleton width={90} height={20} borderRadius={6} />
					<Skeleton width={70} height={20} borderRadius={6} />
				</View>
				<Skeleton width={200} height={28} borderRadius={6} />
				<Skeleton width={110} height={26} borderRadius={6} />
				<View style={sharedStyles.divider} />
				<Skeleton width={80} height={16} borderRadius={4} />
				<View style={styles.actionsContainer}>
					<Skeleton width={120} height={44} borderRadius={12} />
					<Skeleton width={120} height={44} borderRadius={12} />
				</View>
				<View style={sharedStyles.divider} />
				<Skeleton width={180} height={16} borderRadius={4} />
			</View>

			{/* Section title */}
			<SkeletonSectionTitle />

			{/* Details card */}
			<View
				className="border-outline-variant border-2 border-dashed shadow-sm"
				style={[sharedStyles.card, styles.skeletonDetailsCard]}
			>
				<View style={commonStyles.rowBetween}>
					<Skeleton width={50} height={20} borderRadius={4} />
					<Skeleton width={100} height={20} borderRadius={4} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={commonStyles.rowBetween}>
					<Skeleton width={80} height={20} borderRadius={4} />
					<Skeleton width={130} height={26} borderRadius={6} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={commonStyles.rowBetween}>
					<Skeleton width={50} height={20} borderRadius={4} />
					<Skeleton width={90} height={20} borderRadius={4} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={commonStyles.rowBetween}>
					<Skeleton width={60} height={20} borderRadius={4} />
					<Skeleton width={140} height={20} borderRadius={4} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={commonStyles.rowBetween}>
					<Skeleton width={70} height={20} borderRadius={4} />
					<Skeleton width={110} height={26} borderRadius={6} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={commonStyles.rowBetween}>
					<Skeleton width={70} height={20} borderRadius={4} />
					<Skeleton width={90} height={20} borderRadius={4} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={commonStyles.rowBetween}>
					<Skeleton width={80} height={20} borderRadius={4} />
					<Skeleton width={120} height={20} borderRadius={4} />
				</View>
			</View>

			{/* Description */}
			<SkeletonSectionTitle />
			<View className="shadow-sm" style={sharedStyles.card}>
				<Skeleton width="100%" height={16} borderRadius={4} />
				<Skeleton width="85%" height={16} borderRadius={4} />
				<Skeleton width="70%" height={16} borderRadius={4} />
			</View>

			{/* Creado por */}
			<SkeletonSectionTitle />
			<View
				className="shadow-sm"
				style={[sharedStyles.card, styles.skeletonPersonCard]}
			>
				<Skeleton width={48} height={48} borderRadius={24} />
				<View style={{ gap: spacing.sp0_5, flex: 1 }}>
					<Skeleton width={140} height={18} borderRadius={4} />
					<Skeleton width={180} height={14} borderRadius={4} />
				</View>
			</View>

			{/* Asignado a */}
			<SkeletonSectionTitle />
			<View
				className="shadow-sm"
				style={[sharedStyles.card, styles.skeletonPersonCard]}
			>
				<Skeleton width={48} height={48} borderRadius={24} />
				<View style={{ gap: spacing.sp0_5, flex: 1 }}>
					<Skeleton width={140} height={18} borderRadius={4} />
					<Skeleton width={180} height={14} borderRadius={4} />
				</View>
			</View>

			{/* Desde */}
			<SkeletonSectionTitle />
			<View
				className="shadow-sm"
				style={[sharedStyles.card, styles.skeletonDepartmentCard]}
			>
				<Skeleton width={24} height={24} borderRadius={12} />
				<Skeleton width={160} height={18} borderRadius={4} />
			</View>

			{/* TabSwitcher */}
			<View style={styles.skeletonTabSwitcher}>
				<Skeleton width={150} height={40} borderRadius={24} />
			</View>

			{/* History / worklog items */}
			<View style={styles.skeletonHistoryItemCard}>
				<Skeleton width="100%" height={16} borderRadius={4} />
				<Skeleton width="80%" height={16} borderRadius={4} />
			</View>
			<View style={styles.skeletonHistoryItemCard}>
				<Skeleton width="100%" height={16} borderRadius={4} />
				<Skeleton width="90%" height={16} borderRadius={4} />
			</View>
		</View>
	);
}

function SkeletonSectionTitle() {
	const styles = useStyles((c) => createStyles(c));

	return (
		<View style={styles.skeletonSectionTitle}>
			<Skeleton width={6} height={32} borderRadius={999} />
			<View
				style={{
					flex: 1,
					gap: spacing.sp0_5,
					justifyContent: 'center',
				}}
			>
				<Skeleton width={120} height={18} borderRadius={4} />
			</View>
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			gap: spacing.sp4,
		},

		// evidence
		evidenceContainer: {
			alignItems: 'center',
		},
		evidenceStack: {
			position: 'relative',
			width: 180,
			height: 128,
		},
		evidenceSingle: {
			position: 'relative',
			width: 128,
			height: 128,
		},
		evidenceCard: {
			position: 'absolute',
			top: 0,
			width: 128,
			height: 128,
			borderRadius: 12,
			borderWidth: 2,
			borderStyle: 'solid',
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainerHigh,
			overflow: 'hidden',
			shadowColor: colors.shadow,
			shadowOffset: { width: 2, height: 2 },
			shadowOpacity: 1,
			shadowRadius: 0,
			elevation: 3,
		},
		evidenceCardFirst: {
			left: 0,
			zIndex: 10,
			transform: [{ rotate: '-5deg' }],
		},
		evidenceCardSecond: {
			right: 0,
			transform: [{ rotate: '15deg' }],
		},
		evidenceCardSingle: {
			left: 0,
			right: 0,
			transform: [{ rotate: '0deg' }],
		},
		evidenceCardErrorContent: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp1,
			padding: spacing.sp2,
			borderStyle: 'dashed',
			borderColor: colors.outline,
			borderWidth: 2,
		},
		evidenceImage: {
			width: '100%',
			height: '100%',
		},
		evidenceEmpty: {
			position: 'relative',
			width: 'auto',
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: spacing.sp2,
			padding: spacing.sp4,
			borderStyle: 'dashed',
			borderColor: colors.outlineVariant,
			borderWidth: 2,
		},

		// header
		header: {
			paddingInline: spacing.sp6,
			paddingBlock: spacing.sp4,
			gap: spacing.sp4,
			backgroundColor: colors.surfaceContainerHigh,
		},
		badge: {
			color: colors.inverseOnSurface,
			backgroundColor: colors.inverseSurfaceContainer,
			padding: spacing.sp1,
			borderRadius: rounded.md,
		},
		actionsContainer: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'center',
			alignItems: 'center',
			gap: spacing.sp3,
		},
		bottomDecoration: {
			position: 'absolute',
			right: 0,
			bottom: 0,
			left: 0,
			height: 4,
		},

		// history
		historyItemCard: {
			gap: spacing.sp3,
			backgroundColor: colors.surfaceContainerHigh,
		},
		managerLink: {
			color: colors.onSurface,
			textDecorationLine: 'underline',
		},

		// skeleton
		skeletonHeader: {
			gap: spacing.sp4,
			alignItems: 'center',
			backgroundColor: colors.surfaceContainerHigh,
		},
		skeletonDetailsCard: {
			gap: spacing.sp2,
		},
		skeletonPersonCard: {
			flexDirection: 'row',
			gap: spacing.sp3,
			alignItems: 'center',
		},
		skeletonDepartmentCard: {
			flexDirection: 'row',
			gap: spacing.sp2,
			alignItems: 'center',
		},
		skeletonTabSwitcher: {
			alignItems: 'center',
		},
		skeletonHistoryItemCard: {
			gap: spacing.sp2,
			borderRadius: 12,
			borderWidth: 2,
			borderColor: colors.outline,
			backgroundColor: colors.surfaceContainerHigh,
			padding: spacing.sp3,
			marginBottom: spacing.sp3,
		},
		skeletonSectionTitle: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
		},
		skeletonEvidence: {
			position: 'relative',
			alignSelf: 'center',
			width: 180,
			height: 128,
		},
		skeletonEvidenceCard: {
			borderStyle: 'dashed',
			borderColor: colors.outlineVariant,
		},
		rejectionCallout: {
			gap: spacing.sp1,
			padding: spacing.sp4,
			borderRadius: rounded.lg,
			borderWidth: 2,
			borderColor: brand.danger,
			backgroundColor: 'rgba(255, 107, 107, 0.12)',
		},
		reopenCallout: {
			gap: spacing.sp1,
			padding: spacing.sp4,
			borderRadius: rounded.lg,
			borderWidth: 2,
			borderColor: brand.secondary,
			backgroundColor: 'rgba(255, 159, 28, 0.12)',
		},
		rejectionHeader: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1,
		},
		guidanceCard: {
			gap: spacing.sp3,
		},
		guidanceRow: {
			flexDirection: 'row',
			alignItems: 'flex-start',
			gap: spacing.sp3,
		},
		guidanceBadge: {
			width: 40,
			height: 40,
			borderRadius: rounded.lg,
			borderWidth: 2,
			borderColor: colors.outline,
			alignItems: 'center',
			justifyContent: 'center',
			shadowColor: colors.shadow,
			shadowOffset: { width: 2, height: 2 },
			shadowOpacity: 1,
			shadowRadius: 0,
			elevation: 2,
		},
		guidanceContent: {
			flex: 1,
			gap: spacing.sp1,
		},
	});
