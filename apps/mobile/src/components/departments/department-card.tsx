import { AvatarConfig } from '@/constants/avatar-config';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { commonStyles, createSharedStyles } from '@/styles/common';
import { getDepartmentVisibilityLabel } from '@/utils/labels';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Avatar from '../common/avatar';
import { Box } from '../common/box';
import Skeleton from '../common/skeleton';
import StyledText from '../common/styled-text';
import { Tag } from '../common/tag';

interface DepartmentCardProps {
	id: string;
	name: string;
	isPublic: boolean;
	head?: {
		name: string;
		email: string;
		avatarConfig: Partial<AvatarConfig> | null;
		avatarPhotoUrl?: string | null;
	};
	count: {
		members: number;
		reports: number;
		pendingReports?: number;
	};
	onPress?: () => void;
}

export default function DepartmentCard({
	id,
	name,
	isPublic,
	head,
	count,
	onPress,
}: DepartmentCardProps) {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);
	const { colors } = useThemeColors();
	const { t, locale } = useT();

	const router = useRouter();

	function handlePress() {
		if (onPress) {
			onPress();
			return;
		}
		router.push(`/departments/${id}`);
	}

	const tagColor = isPublic ? brand.brutalistGreen : brand.brutalistPurple;
	const tagTextColor = isPublic ? 'black' : 'white';

	return (
		<Box
			shadowOffset={0.5}
			borderRadius={16}
			contentStyle={styles.card}
			onPress={handlePress}
		>
			{/* header */}
			<View style={styles.header}>
				<StyledText variant="labelBold">{name}</StyledText>
				<Tag
					label={getDepartmentVisibilityLabel(isPublic, locale)}
					icon={isPublic ? 'earth' : 'lock-closed'}
					backgroundColor={tagColor}
					textColor={tagTextColor}
				/>
			</View>
			<View style={sharedStyles.divider} />

			{/* head */}
			<View style={styles.headSection}>
				<StyledText variant="captionSemiBold" uppercase>
					{t('departments.card.assignedHead')}
				</StyledText>
				<View style={styles.headRow}>
					<Avatar
						config={head?.avatarConfig}
						photoUrl={head?.avatarPhotoUrl}
						size="md"
						showShadow={false}
					/>
					{head?.name ? (
						<View style={styles.headInfo}>
							<StyledText variant="labelBold">
								{head.name}
							</StyledText>
							<StyledText variant="caption" muted>
								{head.email}
							</StyledText>
						</View>
					) : (
						<StyledText
							variant="label"
							className="font-sans-italic"
							muted
						>
							{t('departments.card.unassigned')}
						</StyledText>
					)}
				</View>
			</View>
			<View style={sharedStyles.divider} />

			{/* counts */}
			<View style={styles.counts}>
				<View style={commonStyles.rowCenter}>
					<Ionicons name="people-outline" color={colors.onSurface} />
					<StyledText variant="caption">
						{t('departments.card.membersCount', {
							count: count.members,
						})}
					</StyledText>
				</View>
				<View style={commonStyles.rowCenter}>
					<Ionicons
						name="document-text-outline"
						color={colors.onSurface}
					/>
					<StyledText variant="caption">
						{t('departments.card.reportsCount', {
							count: count.reports,
						})}
					</StyledText>
				</View>
				{(count.pendingReports ?? 0) > 0 && (
					<Tag
						label={t('departments.card.pendingCount', {
							count: count.pendingReports ?? 0,
						})}
						icon="hourglass-outline"
						backgroundColor={brand.brutalistYellow}
						textColor="black"
					/>
				)}
			</View>
		</Box>
	);
}

export function DepartmentCardSkeleton() {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);

	return (
		<Box shadowOffset={0.5} borderRadius={12} contentStyle={styles.card}>
			<View style={styles.header}>
				<Skeleton width={120} height={18} borderRadius={4} />
				<Skeleton width={76} height={24} borderRadius={6} />
			</View>
			<View style={sharedStyles.divider} />

			<View style={styles.headSection}>
				<Skeleton width={100} height={14} borderRadius={4} />
				<View style={styles.headRow}>
					<Skeleton width={48} height={48} borderRadius={24} />
					<View style={styles.headInfo}>
						<Skeleton width={140} height={16} borderRadius={4} />
						<Skeleton width={180} height={14} borderRadius={4} />
					</View>
				</View>
			</View>
			<View style={sharedStyles.divider} />

			<View style={styles.counts}>
				<View style={commonStyles.rowCenter}>
					<Skeleton width={20} height={20} borderRadius={10} />
					<Skeleton width={80} height={14} borderRadius={4} />
				</View>
				<View style={commonStyles.rowCenter}>
					<Skeleton width={20} height={20} borderRadius={10} />
					<Skeleton width={80} height={14} borderRadius={4} />
				</View>
			</View>
		</Box>
	);
}

export function DepartmentCardListSkeleton({ count = 4 }: { count?: number }) {
	return (
		<View style={{ gap: spacing.sp3 }}>
			{Array.from({ length: count }).map((_, index) => (
				<DepartmentCardSkeleton key={index} />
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
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: spacing.sp2,
		},
		headSection: {
			gap: spacing.sp2,
		},
		headRow: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp3,
		},
		headInfo: {
			flexDirection: 'column',
			gap: spacing.sp1,
		},
		counts: {
			flexDirection: 'row',
			gap: spacing.sp4,
		},
	});
