import Skeleton from '@/components/common/skeleton';
import { Tag } from '@/components/common/tag';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles } from '@/hooks/use-theme';
import { formatReportDate } from '@/lib/utils';
import { useAuthStore } from '@/stores/use-auth-store';
import { commonStyles, createSharedStyles } from '@/styles/common';
import {
	Campus,
	ImpactLevel,
	ReportCategory,
	ReportStatus,
	ReportType,
} from '@/types/domain.types';
import {
	IMPACT_CONFIG,
	STATUS_CONFIG,
	getCampusLabel,
	getImpactLabel,
	getLocalizedCategoryConfig,
	getStatusLabel,
} from '@/utils/labels';
import { isTechnicianSpecialtyPreview } from '@/utils/queue-meaning';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Box } from '../common/box';
import StyledText from '../common/styled-text';

interface ReportCardProps {
	id: string;
	subject: string;
	sede: Campus;
	location: string;
	departmentName?: string;
	category?: ReportCategory;
	impact: ImpactLevel;
	createdAt: string;
	type: ReportType;
	status: ReportStatus;
	queuePreview?: boolean;
	assignedToId?: string | null;
	createdById?: string | null;
}

export default function ReportCard({
	id,
	subject,
	type,
	sede,
	location,
	departmentName,
	category,
	impact,
	createdAt,
	status,
	queuePreview,
	assignedToId,
	createdById,
}: ReportCardProps) {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);
	const { t, locale } = useT();
	const user = useAuthStore((state) => state.user);

	const router = useRouter();

	function handlePress() {
		router.push(`/reports/${id}`);
	}

	const tagConfig = getLocalizedCategoryConfig(category, locale);

	const statusConfig = STATUS_CONFIG[status];
	const impactConfig = IMPACT_CONFIG[impact];
	const isPreview = isTechnicianSpecialtyPreview(
		{ status, queuePreview, assignedToId, createdById },
		user,
	);

	return (
		<Box
			shadowOffset={0.5}
			borderRadius={16}
			contentStyle={styles.card}
			onPress={handlePress}
		>
			<View style={styles.header}>
				<View style={styles.headerTextContainer}>
					<StyledText variant="labelBold" truncate>
						{subject}
					</StyledText>
					<View style={styles.locationContainer}>
						{departmentName ? (
							<>
								<StyledText variant="caption" muted truncate>
									{departmentName}
								</StyledText>
								<View style={styles.dot}></View>
							</>
						) : null}
						<StyledText variant="caption" muted truncate>
							{getCampusLabel(sede, locale)}
						</StyledText>
						<View style={styles.dot}></View>
						<StyledText variant="caption" muted truncate>
							{location}
						</StyledText>
					</View>
				</View>
				{statusConfig && (
					<View style={styles.statusContainer}>
						<View
							style={[
								styles.statusBadge,
								{
									backgroundColor: statusConfig.color,
								},
							]}
						></View>
						<StyledText variant="captionBold">
							{getStatusLabel(status, locale)}
						</StyledText>
					</View>
				)}
			</View>

			{isPreview && (
				<View style={styles.previewRow}>
					<Tag
						label={t('reports.card.specialtyPreview')}
						icon="eye-outline"
						backgroundColor={brand.brutalistYellow}
						textColor="#18181b"
					/>
				</View>
			)}

			<View style={sharedStyles.divider}></View>

			<View style={commonStyles.rowBetween}>
				{tagConfig && (
					<Tag
						label={tagConfig.label}
						icon={tagConfig.icon}
						backgroundColor={tagConfig.color}
						textColor={tagConfig.textColor}
					/>
				)}

				{impactConfig && type === ReportType.FAULT && (
					<Tag
						label={getImpactLabel(impact, locale)}
						backgroundColor={impactConfig.color}
						textColor={impactConfig.textColor}
					/>
				)}
			</View>

			<View style={sharedStyles.divider}></View>

			<View className="flex-row items-center gap-1">
				<StyledText variant="captionBold" uppercase>
					{t('reports.card.dateLabel')}
				</StyledText>
				<StyledText variant="caption" muted>
					{formatReportDate(createdAt, locale)}
				</StyledText>
			</View>
		</Box>
	);
}

export function ReportCardSkeleton() {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);

	return (
		<Box shadowOffset={0.5} borderRadius={12} contentStyle={styles.card}>
			<View style={styles.header}>
				<View style={styles.headerTextContainer}>
					<Skeleton width={140} height={18} borderRadius={4} />
					<Skeleton width={120} height={14} borderRadius={4} />
				</View>
				<View style={styles.statusContainer}>
					<Skeleton width={64} height={14} borderRadius={4} />
				</View>
			</View>

			<View style={sharedStyles.divider} />

			<View style={commonStyles.rowBetween}>
				<Skeleton width={80} height={24} borderRadius={6} />
				<Skeleton width={100} height={24} borderRadius={6} />
			</View>

			<View style={sharedStyles.divider} />

			<View className="flex-row items-center gap-1">
				<Skeleton width={120} height={14} borderRadius={4} />
			</View>
		</Box>
	);
}

export function ReportCardListSkeleton({ count = 4 }: { count?: number }) {
	return (
		<View style={{ gap: spacing.sp3 }}>
			{Array.from({ length: count }).map((_, index) => (
				<ReportCardSkeleton key={index} />
			))}
		</View>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		card: {
			gap: spacing.sp3,
			backgroundColor: colors.surfaceContainerHigh,
		},
		header: {
			flexDirection: 'row',
			alignItems: 'flex-start',
			gap: spacing.sp3,
			justifyContent: 'space-between',
		},
		headerTextContainer: {
			flex: 1,
			flexShrink: 1,
			gap: spacing.sp0_5,
		},
		statusContainer: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1,
			flexShrink: 0,
		},
		statusBadge: {
			width: spacing.sp2,
			height: spacing.sp2,
			borderRadius: spacing.sp6,
		},
		locationContainer: {
			flexDirection: 'row',
			gap: spacing.sp1,
			alignItems: 'center',
			flexShrink: 1,
		},
		dot: {
			width: spacing.sp1,
			height: spacing.sp1,
			backgroundColor: colors.outlineVariant,
			borderRadius: spacing.sp6,
		},
		previewRow: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			alignItems: 'center',
		},
	});
