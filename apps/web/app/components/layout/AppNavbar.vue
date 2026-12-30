<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { onClickOutside } from '@vueuse/core';

	const { homeHref, notificationsHref, profileHref } = defineProps<{
		homeHref: string;
		notificationsHref: string;
		profileHref: string;
	}>();

	const colorMode = useColorMode();
	const route = useRoute();
	const { $api } = useNuxtApp();

	const mobileMenuOpen = ref(false);
	const mobileMenuButtonRef = ref<HTMLButtonElement | null>(null);
	const mobileMenuRef = ref<HTMLElement | null>(null);

	function getDrawerFocusableElements(): HTMLElement[] {
		const elements: HTMLElement[] = [];
		if (mobileMenuButtonRef.value) {
			elements.push(mobileMenuButtonRef.value);
		}
		if (mobileMenuRef.value) {
			const nodes = mobileMenuRef.value.querySelectorAll<HTMLElement>(
				'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
			);
			elements.push(...Array.from(nodes));
		}
		return elements;
	}

	function closeMobileMenu(restoreFocus = false) {
		if (!mobileMenuOpen.value) return;
		mobileMenuOpen.value = false;
		if (restoreFocus) {
			nextTick(() => mobileMenuButtonRef.value?.focus());
		}
	}

	function handleDrawerKeydown(event: KeyboardEvent) {
		if (!mobileMenuOpen.value) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeMobileMenu(true);
			return;
		}
		if (event.key === 'Tab') {
			const focusable = getDrawerFocusableElements();
			if (focusable.length === 0) return;
			const first = focusable[0]!;
			const last = focusable[focusable.length - 1]!;
			const active = document.activeElement as HTMLElement | null;

			if (!active || !focusable.includes(active)) {
				event.preventDefault();
				first.focus();
			} else if (event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		}
	}

	watch(mobileMenuOpen, (open) => {
		if (typeof window === 'undefined') return;
		if (open) {
			window.addEventListener('keydown', handleDrawerKeydown);
			nextTick(() => {
				const firstLink = mobileMenuRef.value?.querySelector<HTMLElement>(
					'a[href], button:not([disabled])',
				);
				firstLink?.focus();
			});
		} else {
			window.removeEventListener('keydown', handleDrawerKeydown);
		}
	});

	watch(
		() => route.fullPath,
		() => {
			if (mobileMenuOpen.value) {
				closeMobileMenu(false);
			}
		},
	);

	const settingsOpen = ref(false);
	const settingsRef = ref<HTMLElement | null>(null);
	onClickOutside(settingsRef, () => {
		settingsOpen.value = false;
		confirmingLogout.value = false;
	});

	const authStore = useAuthStore();
	const { isOffline } = useNetworkStatus();
	const { unreadCount, fetchUnreadCount } = useNotifications();

	onMounted(() => {
		if (authStore.token) {
			fetchUnreadCount().catch(() => {});
		}
	});

	watch(
		() => authStore.token,
		(token) => {
			if (token) {
				fetchUnreadCount().catch(() => {});
			} else {
				unreadCount.value = 0;
			}
		},
	);

	const unreadBadgeLabel = computed(() => (unreadCount.value > 99 ? '99+' : String(unreadCount.value)));

	const restored = ref(false);
	const networkMessage = ref<HTMLElement | null>(null);
	const restoredHeight = ref<number>();
	let restoreTimer: ReturnType<typeof setTimeout> | undefined;

	watch(isOffline, (offline) => {
		clearTimeout(restoreTimer);
		// Keep the wrapped message height until the recovery notice fades out.
		restoredHeight.value = offline ? undefined : networkMessage.value?.offsetHeight;
		restored.value = !offline;
		if (!offline) {
			restoreTimer = setTimeout(() => {
				restored.value = false;
			}, 3000);
		}
	});

	onUnmounted(() => {
		clearTimeout(restoreTimer);
		if (typeof window !== 'undefined') {
			window.removeEventListener('keydown', handleDrawerKeydown);
		}
	});

	const confirmingLogout = ref(false);

	function toggleSettings() {
		settingsOpen.value = !settingsOpen.value;
		if (!settingsOpen.value) confirmingLogout.value = false;
	}

	async function handleLogoutClick() {
		if (confirmingLogout.value) {
			confirmingLogout.value = false;
			try {
				await $api('/auth/logout', {
					method: 'POST',
					credentials: 'include',
					body: {},
				});
			} catch {
				// Best-effort revocation; always clear local session.
			}
			authStore.clearSession();
			await navigateTo('/auth/login');
		} else {
			confirmingLogout.value = true;
		}
	}
</script>

<template>
	<header class="sticky top-0 z-200">
		<div role="status" aria-atomic="true">
			<Transition name="network">
				<div v-if="isOffline || restored" class="network-slot">
					<div class="flex min-h-0 justify-center px-2">
						<p
							ref="networkMessage"
							class="network-status shadow-low"
							:style="{ minHeight: restoredHeight ? restoredHeight + 'px' : undefined }"
							:class="isOffline ? 'bg-brutalist-yellow' : 'bg-brutalist-green'"
						>
							<svg
								viewBox="0 0 24 24"
								class="size-5 shrink-0"
								fill="none"
								stroke="currentColor"
								stroke-width="2.2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path
									v-if="isOffline"
									d="M3 3l18 18M2 8l2-1.5M10 4.3Q17 3.5 22 8M5 12l3-2M16 10l3 2M8.5 16q3.5-3 7 0M12 20h.01"
								/>
								<path v-else d="M4 12l5 5L20 6" />
							</svg>
							<span v-if="isOffline">
								<strong>Sin conexión.</strong> Tus cambios podrían no guardarse.
							</span>
							<strong v-else>Conexión restablecida</strong>
						</p>
					</div>
				</div>
			</Transition>
		</div>
		<div class="navbar">
			<div class="navbar__logo-container shadow-low">
				<NuxtLink :to="homeHref">
					<img
						src="~/assets/images/logo.png"
						class="navbar__logo"
						alt="CUCSur"
						width="44px"
						height="44px"
					/>
					<span class="sr-only">CUCSur Sistema de Reportes de Mantenimiento</span>
				</NuxtLink>
				<button
					ref="mobileMenuButtonRef"
					type="button"
					:aria-expanded="mobileMenuOpen"
					aria-controls="mobile-navigation-drawer"
					@click="mobileMenuOpen = !mobileMenuOpen"
					class="navbar__mobile-menu-button"
				>
					<Icon
						v-if="mobileMenuOpen"
						icon="ion:close"
						class="navbar__mobile-menu-button-icon"
					/>
					<svg v-else viewBox="0 0 24 24" class="navbar__mobile-menu-button-icon">
						<path
							fill="currentColor"
							d="M22 13c0 1.11-.89 2-2 2H4a2 2 0 1 1 0-4h9l2.5 2 2.5-2h2a2 2 0 0 1 2 2M12 3C3 3 3 9 3 9h18s0-6-9-6M3 18c0 1.66 1.34 3 3 3h12c1.66 0 3-1.34 3-3v-1H3z"
						/>
					</svg>
					<span class="sr-only">{{ mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú' }}</span>
				</button>
			</div>
			<nav aria-label="Navegación principal" class="navbar__links text-caption shadow-low">
				<ul class="flex gap-2">
					<slot />
				</ul>
			</nav>
			<div class="navbar__buttons-group shadow-low">
				<a :href="notificationsHref" class="btn btn--secondary btn--square relative">
					<Icon icon="ion:notifications" />
					<span
						v-if="unreadCount > 0"
						aria-hidden="true"
						data-testid="unread-notifications-badge"
						class="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full border-2 border-outline bg-danger px-1 text-[10px] leading-4 font-extrabold text-zinc-950"
					>
						{{ unreadBadgeLabel }}
					</span>
					<span class="sr-only">
						{{
							unreadCount > 0
								? `Notificaciones (${unreadCount} sin leer)`
								: 'Notificaciones'
						}}
					</span>
				</a>
				<div ref="settingsRef" class="relative">
					<button class="btn btn--square" @click="toggleSettings">
						<Icon icon="ion:settings-sharp" />
						<span class="sr-only">Configuración</span>
					</button>
					<Transition
						enter-active-class="transition-all duration-150 ease-out"
						enter-from-class="opacity-0 translate-y-1"
						leave-active-class="transition-all duration-100 ease-in"
						leave-to-class="opacity-0 translate-y-1"
					>
						<div v-if="settingsOpen" class="settings-menu shadow-low">
							<a :href="profileHref" class="settings-menu__item">
								<Icon icon="ion:person-circle-outline" :width="18" :height="18" />
								Mi perfil
							</a>
							<div class="settings-menu__divider" />
							<div class="settings-menu__item settings-menu__item--no-hover">
								<Icon icon="ion:contrast-outline" :width="18" :height="18" />
								<select v-model="colorMode.preference" class="select flex-1">
									<option value="light">Claro</option>
									<option value="dark">Oscuro</option>
									<option value="system">Sistema</option>
								</select>
							</div>
							<div class="mt-6 w-full py-2 pr-4 pl-3">
								<button
									class="btn w-full text-sm uppercase"
									:class="
										confirmingLogout
											? 'bg-brutalist-green text-zinc-900'
											: 'btn--danger'
									"
									:title="
										confirmingLogout
											? 'Confirmar cierre de sesión'
											: 'Cerrar sesión'
									"
									@click="handleLogoutClick"
								>
									{{ confirmingLogout ? '¿Seguro?' : 'Cerrar Sesión' }}
								</button>
							</div>
						</div>
					</Transition>
				</div>
			</div>
		</div>
	</header>

	<!-- Menú móvil -->
	<Transition
		enter-active-class="transition-transform duration-300 ease-out motion-reduce:transition-none"
		enter-from-class="-translate-x-full"
		leave-active-class="transition-transform duration-200 ease-in motion-reduce:transition-none"
		leave-to-class="-translate-x-full"
	>
		<div
			v-if="mobileMenuOpen"
			id="mobile-navigation-drawer"
			ref="mobileMenuRef"
			role="dialog"
			aria-modal="true"
			aria-label="Menú de navegación"
			class="mobile-menu"
		>
			<nav aria-label="Menú móvil">
				<ul class="mobile-menu__links" @click="closeMobileMenu(false)">
					<slot />
				</ul>
			</nav>
		</div>
	</Transition>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.navbar {
		@apply relative flex w-full justify-between px-2 pt-2 select-none;
	}
	.navbar__mobile-menu-button {
		@apply block cursor-pointer lg:hidden;
	}
	.navbar__mobile-menu-button-icon {
		@apply size-8 text-on-surface-variant;
	}
	.navbar__logo-container {
		@apply flex w-fit cursor-pointer items-center gap-2 rounded-[20px] bg-surface-container p-2;
	}
	.navbar__logo {
		@apply aspect-square rounded-xl;
	}
	.navbar__links {
		@apply absolute top-2 left-1/2 hidden h-fit -translate-x-1/2 rounded-[20px] bg-surface-container px-2 py-2 lg:block;
	}
	.navbar__buttons-group {
		@apply flex h-fit w-fit gap-2 rounded-[20px] bg-surface-container pt-2 pr-3 pb-3 pl-2;
	}
	.network-slot {
		display: grid;
		grid-template-rows: 1fr;
	}
	.network-enter-active,
	.network-leave-active {
		overflow: clip;
		transition: grid-template-rows 220ms ease-in-out, opacity 180ms ease-out;
	}
	.network-enter-from,
	.network-leave-to {
		grid-template-rows: 0fr;
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.network-enter-active,
		.network-leave-active {
			transition: none;
		}
	}
	.network-status {
		@apply mt-2 flex h-fit items-center gap-2 rounded-2xl max-[28rem]:min-h-14 px-4 py-2 text-sm font-medium text-zinc-950 motion-safe:transition-colors;
	}

	.settings-menu {
		@apply absolute top-[130%] -right-3 mt-2 flex w-52 flex-col overflow-hidden rounded-[20px] bg-surface-container py-1;
	}
	.settings-menu__item {
		@apply flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium text-on-surface transition-colors duration-100 hover:bg-sc-hover;
	}
	.settings-menu__item--no-hover {
		@apply cursor-default hover:bg-transparent;
	}
	.settings-menu__divider {
		@apply my-1 border-t border-outline-variant;
	}

	.mobile-menu {
		@apply fixed inset-0 z-190 flex flex-col items-center justify-center bg-surface-bright lg:hidden;
	}
	.mobile-menu nav {
		@apply w-full max-w-xs px-10;
	}
	.mobile-menu__links {
		@apply flex flex-col gap-6 font-display text-2xl underline;
	}
</style>
