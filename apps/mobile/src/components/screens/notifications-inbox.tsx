import { Button } from '@/components/common/button';
import { ErrorState } from '@/components/common/error-state';
import { Pagination } from '@/components/common/pagination';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StyledText from '@/components/common/styled-text';
import NotificationCard, {
	NotificationCardListSkeleton,
} from '@/components/notifications/notification-card';
import { DotBackground } from '@/components/ui/dot-background';
import TopAppBar from '@/components/ui/top-app-bar';
import { brand, fontSizes, spacing } from '@/constants/theme';
import { useCustomAlert } from '@/context/alert-context';
import {
	useClearAllNotifications,
	useDeleteNotification,
	useMarkAllNotificationsAsRead,
	useMarkNotificationAsRead,
	useNotifications,
	useUnreadNotificationsCount,
} from '@/hooks/use-notifications';
import { useStyles } from '@/hooks/use-theme';
import { useAuthStore } from '@/stores/use-auth-store';
import {
	getNotificationsEmptyHomeRoute,
	hasUnreadNotifications,
} from '@/utils/notifications';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NotificationsInboxScreen() {
	const insets = useSafeAreaInsets();
	const styles = useStyles(createStyles);
	const router = useRouter();
	const { showAlert } = useCustomAlert();
	const role = useAuthStore((state) => state.user?.role);

	const [page, setPage] = useState(1);

	const {
		data,
		isLoading: isNotificationsLoading,
		isError: isNotificationsError,
		refetch: refetchNotifications,
		isRefetching: isNotificationsRefetching,
	} = useNotifications({ page, limit: 10 });

	const { data: unreadData, refetch: refetchUnreadCount } =
		useUnreadNotificationsCount();

	const markAsReadMutation = useMarkNotificationAsRead();
	const markAllAsReadMutation = useMarkAllNotificationsAsRead();
	const deleteMutation = useDeleteNotification();
	const clearAllMutation = useClearAllNotifications();

	const notifications = data?.data ?? [];
	const meta = data?.meta;
	const unreadCount = unreadData?.count ?? 0;
	const canMarkAll = hasUnreadNotifications(unreadCount, notifications);
	const isMutating =
		markAsReadMutation.isPending ||
		markAllAsReadMutation.isPending ||
		deleteMutation.isPending ||
		clearAllMutation.isPending;

	const emptyHomeRoute = getNotificationsEmptyHomeRoute(role) as Href;

	const handleRefresh = async () => {
		await Promise.allSettled([
			refetchNotifications(),
			refetchUnreadCount(),
		]);
	};

	const notifyMutationError = (fallback: string) => {
		showAlert('No se pudo completar la acción', {
			message: fallback,
		});
	};

	const handleMarkAsRead = (id: string) => {
		markAsReadMutation.mutate(id, {
			onError: () =>
				notifyMutationError(
					'No se pudo marcar la notificación como leída.',
				),
		});
	};

	const handleMarkAllAsRead = () => {
		markAllAsReadMutation.mutate(undefined, {
			onError: () =>
				notifyMutationError(
					'No se pudieron marcar las notificaciones como leídas.',
				),
		});
	};

	const handleDeleteOne = (id: string) => {
		deleteMutation.mutate(id, {
			onError: () =>
				notifyMutationError('No se pudo eliminar la notificación.'),
		});
	};

	const handleClearAll = () => {
		showAlert('Vaciar notificaciones', {
			message:
				'Se eliminarán todas tus notificaciones. Esta acción no se puede deshacer.',
			confirmText: 'Vaciar',
			cancelText: 'Cancelar',
			destructive: true,
			onConfirm: () => {
				clearAllMutation.mutate(undefined, {
					onSuccess: () => setPage(1),
					onError: () =>
						notifyMutationError(
							'No se pudieron eliminar las notificaciones.',
						),
				});
			},
		});
	};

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
							{unreadCount > 0
								? `${unreadCount} sin leer · Avisos y novedades sobre tus reportes`
								: 'Avisos y novedades sobre tus reportes'}
						</StyledText>
					</View>

					{/* Acciones masivas */}
					{!isNotificationsError &&
					(notifications.length > 0 || unreadCount > 0) ? (
						<View style={styles.bulkActions}>
							<Button
								variant="secondary"
								disabled={!canMarkAll || isMutating}
								onPress={handleMarkAllAsRead}
							>
								<Button.Text className="uppercase">
									Marcar todas
								</Button.Text>
							</Button>

							<Button
								variant="danger"
								disabled={
									notifications.length === 0 || isMutating
								}
								onPress={handleClearAll}
							>
								<Button.Text className="uppercase">
									Vaciar
								</Button.Text>
							</Button>
						</View>
					) : null}

					{/* Contenido (Loading, Error, Vacío o Lista) */}
					{isNotificationsLoading ? (
						<NotificationCardListSkeleton count={4} />
					) : isNotificationsError ? (
						<ErrorState
							title="No se pudieron cargar las notificaciones"
							description="Ocurrió un problema de conexión con el servidor."
							onRetry={handleRefresh}
						/>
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
										router.replace(emptyHomeRoute)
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
						<View style={{ gap: spacing.sp3 }}>
							{notifications.map((notification) => (
								<NotificationCard
									key={notification.id}
									notification={notification}
									onMarkAsRead={handleMarkAsRead}
									onDelete={handleDeleteOne}
									disabled={isMutating}
								/>
							))}
						</View>
					)}

					{/* Paginación */}
					{!isNotificationsError && meta && meta.lastPage > 1 && (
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
		bulkActions: {
			flexDirection: 'row',
			justifyContent: 'space-between',
			gap: spacing.sp3,
			marginBottom: spacing.sp4,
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
		dangerText: {
			color: brand.danger,
		},
	});
