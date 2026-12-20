import { Button } from '@/components/common/button';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StyledText from '@/components/common/styled-text';
import NotificationCard, {
	NotificationCardListSkeleton,
} from '@/components/notifications/notification-card';
import { DotBackground } from '@/components/ui/dot-background';
import TopAppBar from '@/components/ui/top-app-bar';
import { fontSizes, spacing } from '@/constants/theme';
import { useNotifications } from '@/hooks/use-notifications';
import { useStyles } from '@/hooks/use-theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NotificationsScreen() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const styles = useStyles((c) => createStyles());
	const [page, setPage] = useState(1);
	const router = useRouter();

	// ==========================================
	// fetch set up
	// ==========================================

	const {
		data,
		isLoading: isNotificationsLoading,
		refetch: refetchNotifications,
		isRefetching: isNotificationsRefetching,
	} = useNotifications({ page, limit: 10 });

	const notifications = data?.data ?? [];
	const meta = data?.meta;

	const handleRefresh = async () => {
		await refetchNotifications();
	};

	// ==========================================
	// RENDER
	// ==========================================
	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<TopAppBar />

			<PullToRefresh
				refreshing={isNotificationsRefetching}
				onRefresh={handleRefresh}
			>
				<ScrollView
					contentContainerStyle={{
						paddingTop: insets.top + 72,
						paddingBottom: insets.bottom + 20,
					}}
					className="grow px-5"
					showsVerticalScrollIndicator={false}
				>
					{/* Header */}
					<View className="mb-5">
						<StyledText style={styles.title} variant="super">
							Notificaciones
						</StyledText>
						<StyledText
							style={styles.greeting}
							variant="labelBold"
							muted
						>
							Avisos y novedades sobre tus reportes
						</StyledText>
					</View>

					{/* Contenido (Loading, Vacío o Lista) */}
					{isNotificationsLoading ? (
						<NotificationCardListSkeleton count={4} />
					) : notifications.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Image
								source={require('@/assets/images/emojis/parachute_3d.webp')}
								style={styles.emptyImage}
								resizeMode="contain"
							/>

							<StyledText
								variant="super"
								style={styles.emptyTitle}
							>
								Todo bajo control.
							</StyledText>

							<StyledText
								variant="labelBold"
								muted
								style={styles.emptySubtitle}
							>
								No tienes notificaciones pendientes por ahora.
								{'\n'}
								Te avisaremos en cuanto ocurra algo importante.
							</StyledText>

							<View style={styles.buttonContainer}>
								<Button
									onPress={() =>
										router.push('/(technician)/(tabs)')
									}
								>
									<Button.Icon>
										<Ionicons
											name="home"
											size={19}
											color="white"
										/>
									</Button.Icon>
									<Button.Text>IR AL INICIO</Button.Text>
								</Button>
							</View>
						</View>
					) : (
						// Lista de notificaciones
						<View style={{ gap: spacing.sp3 }}>
							{notifications.map((notification) => (
								<NotificationCard
									key={notification.id}
									notification={notification}
								/>
							))}
						</View>
					)}
					{/* Paginación */}
					{meta && meta.lastPage > 1 && (
						<Pagination
							page={page}
							lastPage={meta.lastPage}
							hasNextPage={meta.hasNextPage}
							hasPreviousPage={meta.hasPreviousPage}
							isPending={isNotificationsLoading}
							onPageChange={setPage}
						/>
					)}
				</ScrollView>
			</PullToRefresh>
		</View>
	);
}

const createStyles = () =>
	StyleSheet.create({
		greeting: {
			marginBottom: spacing.sp1,
			textAlign: 'center',
		},

		title: {
			width: '100%',
			textAlign: 'center',
			fontSize: fontSizes.fz5xl.size,
			lineHeight: fontSizes.fz5xl.lineHeight,
		},

		emptyContainer: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			paddingHorizontal: spacing.sp4,
			marginTop: spacing.sp8,
		},

		emptyImage: {
			width: 180,
			height: 180,
			marginBottom: spacing.sp6,
		},

		emptyTitle: {
			textAlign: 'center',
			marginBottom: spacing.sp2,
			fontSize: fontSizes.fz4xl.size,
		},

		emptySubtitle: {
			textAlign: 'center',
			marginBottom: spacing.sp9,
			lineHeight: 23,
		},

		buttonContainer: {
			alignItems: 'center',
			justifyContent: 'center',
		},
	});
