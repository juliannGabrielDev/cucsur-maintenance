<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { onClickOutside } from '@vueuse/core';
	import type { ContextMenuItem } from '~/components/ContextMenu.vue';
	import type { NotificationItem, NotificationsMeta } from '~/types/notifications.types';

	const {
		fetchNotifications,
		fetchUnreadCount,
		markAsRead,
		markAllAsRead,
		deleteNotification,
		deleteAllNotifications,
		latestNotification,
		unreadCount,
	} = useNotifications();
	const { showToast } = useToast();

	// Pagination & Loading
	const page = ref(1);
	const limit = ref(10);
	const loading = ref(true);
	const error = ref<string | null>(null);

	// Data
	const notificationsList = ref<NotificationItem[]>([]);
	const meta = ref<NotificationsMeta | null>(null);

	// Actions state
	const markingAll = ref(false);
	const deletingAll = ref(false);
	const mutatingId = ref<string | null>(null);

	// Options menu
	const menuOpen = ref(false);
	const menuRef = ref<HTMLElement | null>(null);
	onClickOutside(menuRef, () => (menuOpen.value = false));

	// Per-card context menu
	const contextMenuRef = ref<{
		open: (event: MouseEvent, items: ContextMenuItem[]) => void;
	} | null>(null);

	// Clear all confirmation
	const confirmClearModalOpen = ref(false);

	async function handleMarkAsRead(id: string) {
		const item = notificationsList.value.find((n) => n.id === id);
		if (!item || item.read) return;
		mutatingId.value = id;
		try {
			await markAsRead(item.id);
			item.read = true;
			fetchUnreadCount().catch(() => {});
		} catch (err: any) {
			console.error('Error marking notification as read:', err);
			showToast('No se pudo marcar la notificación como leída.');
		} finally {
			mutatingId.value = null;
		}
	}

	async function handleDeleteNotification(id: string) {
		const item = notificationsList.value.find((n) => n.id === id);
		if (!item) return;
		mutatingId.value = id;
		try {
			await deleteNotification(item.id);
			notificationsList.value = notificationsList.value.filter((n) => n.id !== item.id);
			if (meta.value && meta.value.total > 0) {
				meta.value.total--;
			}
			fetchUnreadCount().catch(() => {});
		} catch (err: any) {
			console.error('Error deleting notification:', err);
			showToast('No se pudo eliminar la notificación.');
		} finally {
			mutatingId.value = null;
		}
	}

	function openCardMenu(event: MouseEvent, item: NotificationItem) {
		contextMenuRef.value?.open(event, [
			{
				label: 'Marcar como leída',
				icon: 'ion:checkmark',
				disabled: item.read,
				action: () => handleMarkAsRead(item.id),
			},
			{
				label: 'Eliminar',
				icon: 'ion:trash-outline',
				danger: true,
				action: () => handleDeleteNotification(item.id),
			},
		]);
	}

	async function handleMarkAllAsRead() {
		menuOpen.value = false;
		if (markingAll.value || unreadCount.value === 0) return;
		markingAll.value = true;
		try {
			await markAllAsRead();
			notificationsList.value.forEach((n) => {
				n.read = true;
			});
		} catch (err: any) {
			console.error('Error marking all as read:', err);
			showToast('No se pudieron marcar las notificaciones como leídas.');
		} finally {
			markingAll.value = false;
		}
	}

	function openClearModal() {
		menuOpen.value = false;
		confirmClearModalOpen.value = true;
	}

	async function handleClearAll() {
		deletingAll.value = true;
		try {
			await deleteAllNotifications();
			notificationsList.value = [];
			page.value = 1;
			if (meta.value) {
				meta.value.total = 0;
				meta.value.lastPage = 1;
				meta.value.hasNextPage = false;
				meta.value.hasPreviousPage = false;
			}
			confirmClearModalOpen.value = false;
		} catch (err: any) {
			console.error('Error clearing notifications:', err);
			showToast('No se pudieron eliminar las notificaciones.');
		} finally {
			deletingAll.value = false;
		}
	}

	async function loadNotifications() {
		loading.value = true;
		error.value = null;
		try {
			const res = await fetchNotifications(page.value, limit.value);
			notificationsList.value = res.data ?? [];
			meta.value = res.meta ?? null;
			fetchUnreadCount().catch(() => {});
		} catch (err: any) {
			error.value =
				err?.data?.message ||
				err?.message ||
				'No se pudieron cargar las notificaciones. Por favor intenta de nuevo.';
		} finally {
			loading.value = false;
		}
	}

	// Live socket notification listener
	watch(latestNotification, (newNotif) => {
		if (!newNotif) return;
		if (page.value === 1) {
			if (!notificationsList.value.some((n) => n.id === newNotif.id)) {
				notificationsList.value.unshift(newNotif);
				if (meta.value) {
					meta.value.total++;
				}
			}
		}
	});

	watch(page, () => {
		loadNotifications();
	});

	onMounted(() => {
		loadNotifications();
	});
</script>

<template>
	<div v-if="!loading && error" class="flex w-full flex-col gap-4">
		<h1 class="text-h1--super text-4xl md:text-5xl lg:text-7xl">Notificaciones</h1>
		<section class="mx-auto w-full max-w-2xl rounded-3xl bg-surface-container p-6 shadow-sm">
			<ErrorState
				title="No se pudieron cargar las notificaciones"
				:message="error"
				@retry="loadNotifications"
			/>
		</section>
	</div>

	<NotificationsEmptyState v-else-if="!loading && notificationsList.length === 0" />

	<div v-else class="flex w-full flex-col gap-4">
		<h1 class="text-h1--super text-4xl md:text-5xl lg:text-7xl">Notificaciones</h1>

		<section class="mx-auto flex w-full max-w-2xl flex-col gap-3">
			<div ref="menuRef" class="relative self-end">
				<button
					type="button"
					class="text-label flex items-center gap-2 rounded-3xl bg-surface-container px-4 py-3 shadow-sm hover:bg-sc-hover"
					:class="{ 'opacity-60': markingAll || deletingAll }"
					:disabled="markingAll || deletingAll"
					aria-haspopup="menu"
					:aria-expanded="menuOpen"
					@click="menuOpen = !menuOpen"
				>
					<Icon
						icon="ion:ellipsis-horizontal"
						class="size-4"
						:class="{ 'animate-pulse': markingAll || deletingAll }"
					/>
					<span class="sr-only">Más opciones</span>
				</button>

				<Transition
					enter-active-class="transition-all duration-150 ease-out"
					enter-from-class="opacity-0 translate-y-1"
					leave-active-class="transition-all duration-100 ease-in"
					leave-to-class="opacity-0 translate-y-1"
				>
					<div v-if="menuOpen" class="settings-menu shadow-low" role="menu">
						<button
							type="button"
							class="settings-menu__item"
							role="menuitem"
							:disabled="unreadCount === 0"
							:class="{ 'cursor-default opacity-50': unreadCount === 0 }"
							@click="handleMarkAllAsRead"
						>
							<Icon icon="ion:checkmark-done" :width="18" :height="18" />
							<span>Marcar todas como leídas</span>
						</button>
						<button
							type="button"
							class="settings-menu__item text-danger"
							role="menuitem"
							@click="openClearModal"
						>
							<Icon icon="ion:trash-bin-outline" :width="18" :height="18" />
							<span>Limpiar todo</span>
						</button>
					</div>
				</Transition>
			</div>

			<template v-if="loading && notificationsList.length === 0">
				<NotificationCardSkeleton v-for="i in limit" :key="i" />
			</template>

			<template v-else>
				<NotificationCard
					v-for="n in notificationsList"
					:key="n.id"
					v-bind="n"
					:createAt="n.createdAt"
					:busy="mutatingId === n.id || markingAll || deletingAll"
					@mark-read="handleMarkAsRead"
					@delete="handleDeleteNotification"
					@contextmenu="openCardMenu($event, n)"
				/>
			</template>
		</section>

		<div v-if="meta && meta.lastPage > 1" class="mx-auto w-full max-w-2xl">
			<Pagination
				v-model="page"
				:has-next-page="meta.hasNextPage"
				:has-previous-page="meta.hasPreviousPage"
				:last-page="meta.lastPage"
				:pending="loading"
			/>
		</div>
	</div>

	<Modal v-model="confirmClearModalOpen" size="md" title="¿Limpiar todas las notificaciones?">
		<p class="text-body text-on-surface-variant">
			Esta acción eliminará de forma permanente todas tus notificaciones. No podrás
			recuperarlas.
		</p>

		<template #footer>
			<button
				type="button"
				class="btn btn--nothing btn--conpact"
				:disabled="deletingAll"
				@click="confirmClearModalOpen = false"
			>
				Cancelar
			</button>
			<button
				type="button"
				class="btn btn--danger btn--compact"
				:class="{ 'btn--disabled': deletingAll }"
				:disabled="deletingAll"
				@click="handleClearAll"
			>
				<span>{{ deletingAll ? 'Limpiando...' : 'Sí, limpiar todo' }}</span>
			</button>
		</template>
	</Modal>

	<ContextMenu ref="contextMenuRef" />
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.settings-menu {
		@apply absolute top-[130%] right-0 z-50 flex w-max min-w-52 flex-col overflow-hidden rounded-xl bg-surface-container-high py-1;
	}
	.settings-menu__item {
		@apply flex cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm font-medium whitespace-nowrap text-on-surface transition-colors duration-100 hover:bg-sc-hover;
	}
</style>
