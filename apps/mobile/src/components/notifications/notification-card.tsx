import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { brand, spacing, ThemeColors } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { formatReportDate } from '@/lib/utils';
import type { NotificationReportSummary } from '@/types/notification.types';
import { getCategoryConfig } from '@/utils/labels';
import {
	getNotificationReportBannerColors,
	getNotificationTarget,
} from '@/utils/notifications';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

export interface NotificationCardItem {
	id: string;
	message: string;
	createdAt: string;
	read?: boolean;
	reportId?: string | null;
	report?: NotificationReportSummary | null;
}

interface NotificationCardProps {
	notification: NotificationCardItem;
	onMarkAsRead?: (id: string) => void;
	onDelete?: (id: string) => void;
	disabled?: boolean;
}

export default function NotificationCard({
	notification,
	onMarkAsRead,
	onDelete,
	disabled = false,
}: NotificationCardProps) {
	const styles = useStyles(createStyles);
	const { colors, isDark } = useThemeColors();
	const { t, locale } = useT();
	const router = useRouter();

	const target = getNotificationTarget(
		notification.reportId ?? notification.report?.id,
	);
	const categoryConfig = getCategoryConfig(notification.report?.category);
	const showReportSummary = Boolean(categoryConfig || notification.report);

	function handlePress() {
		if (!notification.read && onMarkAsRead) {
			onMarkAsRead(notification.id);
		}
		if (target.kind === 'report') {
			router.push(target.href as Href);
		}
	}

	return (
		<Pressable
			accessibilityRole="button"
			onPress={handlePress}
			style={({ pressed }) => [
				styles.card,
				pressed && styles.cardPressed,
			]}
		>
			<View style={styles.content}>
				<StyledText variant="caption" muted style={styles.date}>
					{formatReportDate(notification.createdAt, locale)}
				</StyledText>

				<StyledText variant="bodyBold" style={styles.message}>
					{notification.message}
				</StyledText>

				{showReportSummary ? (
					<View
						style={[
							styles.reportBanner,
							getNotificationReportBannerColors(isDark),
						]}
					>
						{categoryConfig ? (
							<Tag
								icon={categoryConfig.icon}
								backgroundColor={categoryConfig.color}
								textColor={categoryConfig.textColor}
							/>
						) : null}
						{notification.report?.subject ? (
							<StyledText
								variant="label"
								numberOfLines={2}
								style={styles.reportSubject}
							>
								{notification.report.subject}
							</StyledText>
						) : null}
					</View>
				) : null}

				<View style={styles.footer}>
					{target.kind === 'report' ? (
						<StyledText variant="label" style={styles.detailsLink}>
							{t('notifications.viewDetails')}
						</StyledText>
					) : (
						<StyledText variant="caption" muted>
							{t('notifications.systemNotice')}
						</StyledText>
					)}

					<View style={styles.actions}>
						{!notification.read && onMarkAsRead ? (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={t(
									'notifications.markAsReadA11y',
								)}
								disabled={disabled}
								hitSlop={8}
								onPress={() => onMarkAsRead(notification.id)}
								style={[
									styles.actionButton,
									disabled && styles.actionDisabled,
								]}
							>
								<Ionicons
									name="checkmark-done-outline"
									size={16}
									color={colors.onSurfaceVariant}
								/>
								<StyledText variant="captionBold" muted>
									{t('notifications.readShort')}
								</StyledText>
							</Pressable>
						) : null}

						{onDelete ? (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={t(
									'notifications.deleteA11y',
								)}
								disabled={disabled}
								hitSlop={8}
								onPress={() => onDelete(notification.id)}
								style={[
									styles.actionButton,
									disabled && styles.actionDisabled,
								]}
							>
								<Ionicons
									name="trash-outline"
									size={16}
									color={brand.danger}
								/>
								<StyledText
									variant="captionBold"
									style={styles.deleteText}
								>
									{t('common.delete')}
								</StyledText>
							</Pressable>
						) : null}
					</View>
				</View>
			</View>

			<View style={styles.indicatorColumn}>
				<View
					accessibilityLabel={
						notification.read
							? t('notifications.readShort')
							: t('notifications.unreadA11y')
					}
					style={[
						styles.unreadDot,
						!notification.read && styles.unreadDotActive,
					]}
				/>
			</View>
		</Pressable>
	);
}

export function NotificationCardSkeleton() {
	const styles = useStyles(createStyles);

	return (
		<View style={styles.card}>
			<View style={styles.content}>
				<Skeleton
					width={110}
					height={12}
					borderRadius={4}
					style={styles.date}
				/>
				<View style={styles.skeletonMessage}>
					<Skeleton width={'95%'} height={16} borderRadius={4} />
					<Skeleton width={'70%'} height={16} borderRadius={4} />
				</View>
				<Skeleton
					width={'100%'}
					height={40}
					borderRadius={12}
					style={styles.skeletonBanner}
				/>
				<Skeleton width={88} height={14} borderRadius={4} />
			</View>
			<View style={styles.indicatorColumn}>
				<Skeleton width={8} height={8} borderRadius={99} />
			</View>
		</View>
	);
}

export function NotificationCardListSkeleton({
	count = 4,
}: {
	count?: number;
}) {
	return (
		<View style={{ gap: spacing.sp3 }}>
			{Array.from({ length: count }).map((_, index) => (
				<NotificationCardSkeleton key={index} />
			))}
		</View>
	);
}

// ==========================================
// ESTILOS (alineado con apps/web NotificationCard.vue)
// ==========================================

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		card: {
			flexDirection: 'row',
			gap: spacing.sp3,
			borderRadius: 24,
			backgroundColor: colors.surfaceContainer,
			padding: spacing.sp5,
			shadowColor: '#000',
			shadowOffset: { width: 0, height: 1 },
			shadowOpacity: 0.08,
			shadowRadius: 3,
			elevation: 2,
		},
		cardPressed: {
			backgroundColor: colors.scHover,
		},
		content: {
			flex: 1,
			alignItems: 'flex-start',
		},
		date: {
			marginBottom: spacing.sp2,
		},
		message: {
			marginBottom: spacing.sp2,
			color: colors.onSurface,
		},
		reportBanner: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp2,
			borderRadius: 12,
			padding: spacing.sp2,
			marginBottom: spacing.sp3,
			alignSelf: 'stretch',
		},
		reportSubject: {
			flex: 1,
			color: colors.onSurface,
		},
		footer: {
			alignSelf: 'stretch',
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			flexWrap: 'wrap',
			gap: spacing.sp2,
		},
		detailsLink: {
			color: colors.onSurfaceVariant,
			textDecorationLine: 'underline',
		},
		actions: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp3,
		},
		actionButton: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1,
		},
		actionDisabled: {
			opacity: 0.5,
		},
		deleteText: {
			color: brand.danger,
		},
		indicatorColumn: {
			paddingTop: 2,
		},
		unreadDot: {
			width: 8,
			height: 8,
			borderRadius: 99,
			backgroundColor: 'transparent',
		},
		unreadDotActive: {
			backgroundColor: brand.primary,
		},
		skeletonMessage: {
			alignSelf: 'stretch',
			gap: spacing.sp1,
			marginBottom: spacing.sp3,
		},
		skeletonBanner: {
			marginBottom: spacing.sp3,
		},
	});
