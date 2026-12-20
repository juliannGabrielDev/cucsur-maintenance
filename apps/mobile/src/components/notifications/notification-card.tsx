import { Box } from '@/components/common/box';
import Skeleton from '@/components/common/skeleton';
import StyledText from '@/components/common/styled-text';
import { Tag } from '@/components/common/tag';
import { spacing, ThemeColors } from '@/constants/theme';
import { useStyles } from '@/hooks/use-theme';
import { formatReportDate } from '@/lib/utils';
import { commonStyles, createSharedStyles } from '@/styles/common';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export interface NotificationItem {
	id: string;
	message: string;
	createdAt: string;
	read?: boolean;
	reportId?: string | null;
}

interface NotificationCardProps {
	notification: NotificationItem;
}

export default function NotificationCard({
	notification,
}: NotificationCardProps) {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);
	const router = useRouter();

	function handlePress() {
		// Si la notificación pertenece a un reporte, redirige a él
		if (notification.reportId) {
			router.push(`/reports/${notification.reportId}`);
		}
	}

	return (
		<Box
			shadowOffset={0.5}
			borderRadius={12}
			contentStyle={styles.card}
			onPress={handlePress}
		>
			{/* Header: Etiqueta y Estado (Leído/No leído) */}
			<View style={styles.header}>
				<View style={commonStyles.rowCenter}>
					<Tag
						label={notification.reportId ? 'REPORTE' : 'SISTEMA'}
						icon={
							notification.reportId
								? 'document-text'
								: 'notifications'
						}
						backgroundColor={
							notification.reportId ? '#E0F2FE' : '#F3F4F6'
						}
						textColor={
							notification.reportId ? '#0369A1' : '#4B5563'
						}
					/>
				</View>

				{/* Indicador de "Nueva" si no está leída */}
				{!notification.read && (
					<View style={styles.statusContainer}>
						<View style={styles.unreadBadge} />
						<StyledText variant="captionBold">Nueva</StyledText>
					</View>
				)}
			</View>

			<View style={sharedStyles.divider} />

			{/* Mensaje principal */}
			<StyledText
				variant="body"
				style={!notification.read && styles.unreadMessage}
				numberOfLines={3}
			>
				{notification.message}
			</StyledText>

			<View style={sharedStyles.divider} />

			{/* Footer: Fecha */}
			<View className="flex-row items-center gap-1">
				<StyledText variant="captionBold" uppercase>
					Fecha
				</StyledText>
				<StyledText variant="caption" muted>
					{formatReportDate(notification.createdAt)}
				</StyledText>
			</View>
		</Box>
	);
}

export function NotificationCardSkeleton() {
	const styles = useStyles(createStyles);
	const sharedStyles = useStyles(createSharedStyles);

	return (
		<Box shadowOffset={0.5} borderRadius={12} contentStyle={styles.card}>
			<View style={styles.header}>
				<Skeleton width={90} height={24} borderRadius={6} />
				<View style={styles.statusContainer}>
					<Skeleton width={50} height={14} borderRadius={4} />
				</View>
			</View>

			<View style={sharedStyles.divider} />

			{/* Simulación del mensaje de 2 líneas */}
			<View style={{ gap: spacing.sp1 }}>
				<Skeleton width={'100%'} height={16} borderRadius={4} />
				<Skeleton width={'80%'} height={16} borderRadius={4} />
			</View>

			<View style={sharedStyles.divider} />

			<View className="flex-row items-center gap-1">
				<Skeleton width={120} height={14} borderRadius={4} />
			</View>
		</Box>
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
// ESTILOS
// ==========================================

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
		},
		statusContainer: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: spacing.sp1,
			flexShrink: 0,
		},
		unreadBadge: {
			width: spacing.sp2,
			height: spacing.sp2,
			borderRadius: spacing.sp6,
			backgroundColor: colors.outline,
		},
		unreadMessage: {
			color: colors.onSurface,
			fontWeight: '600',
		},
	});
