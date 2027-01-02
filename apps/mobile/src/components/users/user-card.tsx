import { Box } from '@/components/common/box';
import Skeleton from '@/components/common/skeleton';
import { Tag } from '@/components/common/tag';
import { AvatarConfig } from '@/constants/avatar-config';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles } from '@/hooks/use-theme';
import { commonStyles, createSharedStyles } from '@/styles/common';
import { Role, TechnicianSpecialty } from '@/types/domain.types';
import {
	ROLE_CONFIG,
	TECHNICIAN_SPECIALTY_CONFIG,
	getRoleShortLabel,
	getUserStatusLabel,
} from '@/utils/labels';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Avatar from '../common/avatar';
import StyledText from '../common/styled-text';

interface UserCardProps {
	id: string;
	name: string;
	email: string;
	role: Role;
	department: {
		id: string;
		name: string;
	} | null;
	isActive: boolean;
	avatarConfig: Partial<AvatarConfig> | null;
	avatarPhotoUrl?: string | null;
	specialties: TechnicianSpecialty[];
}

export default function UserCard({
	id,
	name,
	email,
	role,
	department,
	isActive,
	avatarConfig,
	avatarPhotoUrl,
	specialties,
}: UserCardProps) {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);
	const { t, locale } = useT();

	const router = useRouter();

	function handlePress() {
		router.push(`/users/${id}`);
	}

	return (
		<Box
			shadowOffset={0.5}
			borderRadius={16}
			contentStyle={styles.card}
			onPress={handlePress}
		>
			<View style={styles.header}>
				<View style={styles.personalInfo}>
					<Avatar
						config={avatarConfig}
						photoUrl={avatarPhotoUrl}
						size="md"
						showShadow={false}
					/>
					<View style={styles.nameContainer}>
						<StyledText variant="labelBold" truncate>
							{name}
						</StyledText>
						<StyledText variant="caption" muted truncate>
							{email}
						</StyledText>
					</View>
				</View>
				<View style={styles.statusContainer}>
					<View
						style={[
							styles.statusBadge,
							{
								backgroundColor: isActive
									? brand.brutalistGreen
									: brand.brutalistRed,
							},
						]}
					></View>
					<StyledText variant="captionBold">
						{getUserStatusLabel(isActive, locale)}
					</StyledText>
				</View>
			</View>

			<View style={sharedStyles.divider} />

			<View style={[commonStyles.rowBetween, { gap: spacing.sp3 }]}>
				<Tag
					label={getRoleShortLabel(role, locale)}
					icon={ROLE_CONFIG[role].icon}
					backgroundColor={ROLE_CONFIG[role].color}
					textColor={ROLE_CONFIG[role].textColor}
				/>

				<View
					style={{
						flexDirection: 'row',
						gap: spacing.sp1,
						flexWrap: 'wrap',
					}}
				>
					{specialties.map((specialty) => (
						<Tag
							key={specialty}
							icon={
								TECHNICIAN_SPECIALTY_CONFIG[
									specialty as TechnicianSpecialty
								].icon
							}
							backgroundColor={
								TECHNICIAN_SPECIALTY_CONFIG[
									specialty as TechnicianSpecialty
								].color
							}
							textColor={
								TECHNICIAN_SPECIALTY_CONFIG[
									specialty as TechnicianSpecialty
								].textColor
							}
						/>
					))}
				</View>
			</View>

			<View style={sharedStyles.divider} />

			<View className="flex-row items-center gap-1">
				<StyledText variant="captionBold" uppercase>
					{t('users.card.areaLabel')}
				</StyledText>
				<StyledText
					variant="caption"
					truncate
					muted
					className={department?.name ? '' : 'font-sans-italic'}
				>
					{department?.name || t('users.card.noArea')}
				</StyledText>
			</View>
		</Box>
	);
}

export function UserCardSkeleton() {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);
	const { t, locale } = useT();

	return (
		<Box shadowOffset={0.5} borderRadius={12} contentStyle={styles.card}>
			<View style={styles.header}>
				<View style={styles.personalInfo}>
					<Skeleton width={48} height={48} borderRadius={24} />
					<View style={styles.nameContainer}>
						<Skeleton width={140} height={18} borderRadius={4} />
						<Skeleton width={180} height={14} borderRadius={4} />
					</View>
				</View>
				<View style={styles.statusContainer}>
					<Skeleton width={52} height={14} borderRadius={4} />
				</View>
			</View>

			<View style={sharedStyles.divider} />

			<View style={commonStyles.rowBetween}>
				<Skeleton width={80} height={24} borderRadius={6} />
				<Skeleton width={90} height={24} borderRadius={6} />
			</View>

			<View style={sharedStyles.divider} />

			<View className="flex-row items-center gap-1">
				<Skeleton width={120} height={14} borderRadius={4} />
			</View>
		</Box>
	);
}

export function UserCardListSkeleton({ count = 4 }: { count?: number }) {
	return (
		<View style={{ gap: spacing.sp3 }}>
			{Array.from({ length: count }).map((_, index) => (
				<UserCardSkeleton key={index} />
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
		personalInfo: {
			flex: 1,
			flexShrink: 1,
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp3,
		},
		nameContainer: {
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
	});
