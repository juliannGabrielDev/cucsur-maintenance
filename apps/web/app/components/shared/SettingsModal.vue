<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { useMediaQuery } from '@vueuse/core';
	import { Role } from '~/types/domain.types';
	import { ROLE_CONFIG } from '~/utils/labels';

	type SettingsTab = 'general' | 'notifications' | 'session';

	interface ActiveSessionItem {
		familyId: string;
		deviceLabel: string | null;
		createdAt: string;
		expiresAt: string;
		isCurrent: boolean;
	}

	const isOpen = defineModel<boolean>({ default: false });

	const props = defineProps<{
		profileHref: string;
		notificationsHref: string;
		unreadCount?: number;
	}>();

	const colorMode = useColorMode();
	const authStore = useAuthStore();
	const { $api } = useNuxtApp();
	const { showToast } = useToast();

	const isDesktop = useMediaQuery('(min-width: 768px)');
	const activeTab = ref<SettingsTab>('general');
	const sessions = ref<ActiveSessionItem[]>([]);
	const sessionsLoading = ref(false);
	const sessionsError = ref<string | null>(null);
	const revokingFamilyId = ref<string | null>(null);

	const confirmingLogout = ref(false);
	const confirmingLogoutAll = ref(false);
	const loggingOut = ref(false);

	const tabs: Array<{ id: SettingsTab; label: string; icon: string }> = [
		{ id: 'general', label: 'General', icon: 'ion:options-outline' },
		{
			id: 'notifications',
			label: 'Notificaciones',
			icon: 'ion:notifications-outline',
		},
		{
			id: 'session',
			label: 'Sesión',
			icon: 'ion:shield-checkmark-outline',
		},
	];

	const themeOptions: Array<{
		value: 'light' | 'dark' | 'system';
		label: string;
		description: string;
		icon: string;
	}> = [
		{
			value: 'light',
			label: 'Claro',
			description: 'Fondo luminoso',
			icon: 'ion:sunny-outline',
		},
		{
			value: 'dark',
			label: 'Oscuro',
			description: 'Menor brillo',
			icon: 'ion:moon-outline',
		},
		{
			value: 'system',
			label: 'Sistema',
			description: 'Según tu equipo',
			icon: 'ion:contrast-outline',
		},
	];

	const roleConfig = computed(() => {
		const role = authStore.user?.role as Role | undefined;
		return role ? ROLE_CONFIG[role] : undefined;
	});

	function formatSessionDate(iso: string): string {
		try {
			return new Intl.DateTimeFormat('es-MX', {
				dateStyle: 'medium',
				timeStyle: 'short',
			}).format(new Date(iso));
		} catch {
			return iso;
		}
	}

	function getSessionIcon(deviceLabel: string | null): string {
		if (deviceLabel && /mobile|android|ios|iphone|ipad/i.test(deviceLabel)) {
			return 'ion:phone-portrait-outline';
		}
		return 'ion:laptop-outline';
	}

	async function loadSessions() {
		if (!authStore.token || sessionsLoading.value) return;
		sessionsLoading.value = true;
		sessionsError.value = null;
		try {
			const res = await $api<{ sessions: ActiveSessionItem[] }>('/auth/sessions', {
				credentials: 'include',
			});
			sessions.value = res.sessions ?? [];
		} catch (error) {
			console.error('Error cargando sesiones activas:', error);
			sessionsError.value =
				'No pudimos cargar tus sesiones activas. Intenta de nuevo.';
		} finally {
			sessionsLoading.value = false;
		}
	}

	async function handleRevokeSession(familyId: string) {
		if (revokingFamilyId.value) return;
		revokingFamilyId.value = familyId;
		try {
			await $api(`/auth/sessions/${encodeURIComponent(familyId)}`, {
				method: 'DELETE',
				credentials: 'include',
			});
			sessions.value = sessions.value.filter((s) => s.familyId !== familyId);
			showToast('Sesión cerrada en ese dispositivo');
		} catch (error) {
			console.error('Error revocando sesión:', error);
			showToast('No se pudo cerrar la sesión seleccionada');
		} finally {
			revokingFamilyId.value = null;
		}
	}

	async function executeLogout(logoutAll: boolean) {
		if (loggingOut.value) return;
		loggingOut.value = true;
		try {
			await $api('/auth/logout', {
				method: 'POST',
				credentials: 'include',
				body: logoutAll ? { logoutAll: true } : {},
			});
		} catch {
			// Best-effort revocation; always clear local session.
		} finally {
			loggingOut.value = false;
			confirmingLogout.value = false;
			confirmingLogoutAll.value = false;
			isOpen.value = false;
			authStore.clearSession();
			await navigateTo('/auth/login');
		}
	}

	function handleLogoutClick() {
		if (confirmingLogout.value) {
			void executeLogout(false);
		} else {
			confirmingLogout.value = true;
			confirmingLogoutAll.value = false;
		}
	}

	function handleLogoutAllClick() {
		if (confirmingLogoutAll.value) {
			void executeLogout(true);
		} else {
			confirmingLogoutAll.value = true;
			confirmingLogout.value = false;
		}
	}

	async function goToRoute(href: string) {
		isOpen.value = false;
		await navigateTo(href);
	}

	watch(isOpen, (open) => {
		if (open) {
			confirmingLogout.value = false;
			confirmingLogoutAll.value = false;
			if (!isDesktop.value || activeTab.value === 'session') {
				void loadSessions();
			}
		} else {
			confirmingLogout.value = false;
			confirmingLogoutAll.value = false;
		}
	});

	watch(isDesktop, (desktop) => {
		if (!desktop && isOpen.value && sessions.value.length === 0 && !sessionsLoading.value) {
			void loadSessions();
		}
	});

	watch(activeTab, (tab) => {
		confirmingLogout.value = false;
		confirmingLogoutAll.value = false;
		if (tab === 'session' && isOpen.value) {
			void loadSessions();
		}
	});
</script>

<template>
	<Modal
		v-model="isOpen"
		size="4xl"
		extended
		flush
		fullscreen-on-mobile
		title="Configuración"
	>
		<template #header>
			<div class="space-y-0.5">
				<h3 class="font-super text-2xl leading-tight font-extrabold text-on-surface">
					Configuración
				</h3>
				<p class="text-label text-on-surface-variant">
					Preferencias, notificaciones y sesiones activas
				</p>
			</div>
		</template>

		<div class="flex min-h-0 flex-1 flex-col border-t border-on-surface/10 md:flex-row">
			<!-- Desktop Left Navigation Rail (mobile uses a single vertical scroll layout matching the mobile app) -->
			<aside
				v-if="isDesktop"
				class="flex w-60 shrink-0 flex-col justify-between border-r border-on-surface/10 bg-surface-container-low/60 p-4"
			>
				<div
					role="tablist"
					aria-label="Secciones de configuración"
					class="flex flex-col gap-2"
				>
					<button
						v-for="tab in tabs"
						:id="`settings-tab-${tab.id}`"
						:key="tab.id"
						type="button"
						role="tab"
						:aria-selected="activeTab === tab.id"
						:aria-controls="`settings-panel-${tab.id}`"
						class="flex cursor-pointer items-center justify-start gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						:class="
							activeTab === tab.id
								? 'border-2 border-outline bg-primary text-white shadow-[2px_2px_0px_0px_var(--color-shadow)]'
								: 'border-2 border-transparent text-on-surface-variant hover:bg-sc-hover hover:text-on-surface'
						"
						@click="activeTab = tab.id"
					>
						<Icon :icon="tab.icon" :width="18" :height="18" class="shrink-0" aria-hidden="true" />
						<span class="truncate">{{ tab.label }}</span>
					</button>
				</div>

				<!-- Desktop Quick Sign-Out -->
				<div class="mt-4 border-t border-on-surface/10 pt-4">
					<button
						type="button"
						class="btn btn--compact w-full justify-center text-xs uppercase"
						:class="
							confirmingLogout
								? 'bg-brutalist-green text-zinc-950'
								: 'btn--danger'
						"
						:disabled="loggingOut"
						@click="handleLogoutClick"
					>
						<Icon
							:icon="
								confirmingLogout
									? 'ion:checkmark-circle-outline'
									: 'ion:log-out-outline'
							"
							:width="16"
							:height="16"
							aria-hidden="true"
						/>
						<span>
							{{
								loggingOut
									? 'Cerrando...'
									: confirmingLogout
										? '¿Confirmar salida?'
										: 'Cerrar sesión'
							}}
						</span>
					</button>
				</div>
			</aside>

			<!-- Right Scrollable Settings Pane (unified vertical scroll on mobile) -->
			<div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6 md:space-y-0">
				<!-- TAB 1: GENERAL -->
				<div
					v-if="!isDesktop || activeTab === 'general'"
					:id="isDesktop ? 'settings-panel-general' : undefined"
					:role="isDesktop ? 'tabpanel' : undefined"
					:aria-labelledby="isDesktop ? 'settings-tab-general' : undefined"
					class="space-y-5"
				>
					<!-- Account & Profile Shortcut -->
					<section class="rounded-2xl bg-surface-container p-4 shadow-sm sm:p-5">
						<div class="mb-4 flex items-center gap-2.5">
							<span class="h-5 w-1.5 shrink-0 rounded-full bg-brutalist-cyan md:hidden" aria-hidden="true" />
							<h4 class="font-display text-base font-bold text-on-surface">
								Cuenta y perfil
							</h4>
						</div>

						<div
							class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
						>
							<div class="flex min-w-0 items-center gap-4">
								<div class="shrink-0 overflow-hidden rounded-full border-2 border-outline bg-surface-container-high">
									<UserAvatar :avatar="authStore.user?.avatar" :photo-url="authStore.user?.avatarPhotoUrl" size="md" />
								</div>
								<div class="min-w-0 space-y-1">
									<p class="truncate font-display text-base font-bold leading-tight text-on-surface">
										{{ authStore.user?.name || 'Mi cuenta' }}
									</p>
									<p class="truncate text-label text-on-surface-variant">
										{{ authStore.user?.email || '' }}
									</p>
									<div class="pt-0.5">
										<Chip
											v-if="roleConfig"
											:icon="roleConfig.icon"
											:label="roleConfig.label"
											:bg-color="roleConfig.color"
											:text-color="roleConfig.textColor"
										/>
									</div>
								</div>
							</div>

							<button
								type="button"
								class="btn btn--nothing btn--compact w-full justify-center shrink-0 sm:mr-1 sm:w-auto"
								@click="goToRoute(props.profileHref)"
							>
								<Icon icon="ion:person-circle-outline" :width="18" :height="18" aria-hidden="true" />
								<span>Ir a mi perfil</span>
							</button>
						</div>
					</section>

					<!-- Theme Selector -->
					<section class="rounded-2xl bg-surface-container p-4 shadow-sm sm:p-5">
						<div class="mb-4 flex items-start gap-2.5">
							<span class="mt-0.5 h-5 w-1.5 shrink-0 rounded-full bg-brutalist-yellow md:hidden" aria-hidden="true" />
							<div class="space-y-0.5">
								<h4 class="font-display text-base font-bold text-on-surface">
									Apariencia
								</h4>
								<p class="text-caption text-on-surface-variant">
									Elige cómo se muestra el panel en este navegador.
								</p>
							</div>
						</div>

						<div class="grid grid-cols-3 gap-2 sm:gap-3">
							<button
								v-for="option in themeOptions"
								:key="option.value"
								type="button"
								:aria-pressed="colorMode.preference === option.value"
								class="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:items-start sm:p-3.5 sm:text-left"
								:class="
									colorMode.preference === option.value
										? 'border-outline bg-primary text-white shadow-[2px_2px_0px_0px_var(--color-shadow)]'
										: 'border-on-surface/12 bg-surface-container-high/60 text-on-surface hover:bg-sch-hover'
								"
								@click="colorMode.preference = option.value"
							>
								<div class="flex w-full items-center justify-center sm:justify-between">
									<Icon :icon="option.icon" :width="20" :height="20" aria-hidden="true" />
									<Icon
										v-if="colorMode.preference === option.value"
										icon="ion:checkmark-circle"
										class="hidden sm:block"
										:width="18"
										:height="18"
										aria-hidden="true"
									/>
								</div>
								<span class="mt-0.5 font-display text-xs font-bold sm:mt-1 sm:text-sm">
									{{ option.label }}
								</span>
								<span
									class="text-caption hidden sm:block"
									:class="
										colorMode.preference === option.value
											? 'text-white/90'
											: 'text-on-surface-variant'
									"
								>
									{{ option.description }}
								</span>
							</button>
						</div>
					</section>

					<!-- Language (Future i18n Task: CUCSUR-WEB-050) -->
					<section class="rounded-2xl bg-surface-container p-4 shadow-sm sm:p-5">
						<div class="mb-4 flex items-start gap-2.5">
							<span class="mt-0.5 h-5 w-1.5 shrink-0 rounded-full bg-brutalist-yellow md:hidden" aria-hidden="true" />
							<div class="space-y-0.5">
								<h4 class="font-display text-base font-bold text-on-surface">
									Idioma
								</h4>
								<p class="text-caption text-on-surface-variant">
									El soporte bilingüe español e inglés estará disponible próximamente.
								</p>
							</div>
						</div>

						<div class="flex flex-wrap items-center gap-3">
							<button
								type="button"
								aria-pressed="true"
								class="pill flex items-center gap-2 bg-primary text-sm font-bold text-white"
							>
								<Icon icon="ion:checkmark" :width="16" :height="16" aria-hidden="true" />
								<span>Español (México)</span>
							</button>

							<button
								type="button"
								disabled
								aria-disabled="true"
								class="flex cursor-not-allowed items-center gap-2 rounded-3xl border-2 border-dashed border-on-surface/20 bg-surface-container-high/50 px-4 py-1 text-sm font-semibold text-on-surface-variant opacity-75"
							>
								<span>English</span>
								<span class="rounded-md bg-brutalist-yellow/35 px-2 py-0.5 text-[11px] font-bold text-on-surface">
									Próximamente
								</span>
							</button>
						</div>
					</section>
				</div>

				<!-- TAB 2: NOTIFICATIONS -->
				<div
					v-if="!isDesktop || activeTab === 'notifications'"
					:id="isDesktop ? 'settings-panel-notifications' : undefined"
					:role="isDesktop ? 'tabpanel' : undefined"
					:aria-labelledby="isDesktop ? 'settings-tab-notifications' : undefined"
					class="space-y-5"
				>
					<PushNotificationToggle embedded />

					<section class="rounded-2xl bg-surface-container p-4 shadow-sm sm:p-5">
						<div
							class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
						>
							<div class="flex items-start gap-2.5">
								<span class="mt-0.5 h-5 w-1.5 shrink-0 rounded-full bg-brutalist-purple md:hidden" aria-hidden="true" />
								<div class="space-y-1">
									<h4 class="font-display text-base font-bold text-on-surface">
										Bandeja de notificaciones
									</h4>
									<p class="text-label text-on-surface-variant">
										Consulta el historial completo de avisos y marca tus mensajes como leídos.
									</p>
								</div>
							</div>
							<button
								type="button"
								class="btn btn--nothing btn--compact w-full justify-center shrink-0 sm:mr-1 sm:w-auto"
								@click="goToRoute(props.notificationsHref)"
							>
								<Icon icon="ion:mail-unread-outline" :width="16" :height="16" aria-hidden="true" />
								<span>
									Ver bandeja{{
										props.unreadCount && props.unreadCount > 0
											? ` (${props.unreadCount})`
											: ''
									}}
								</span>
							</button>
						</div>
					</section>
				</div>

				<!-- TAB 3: SESSION & SECURITY -->
				<div
					v-if="!isDesktop || activeTab === 'session'"
					:id="isDesktop ? 'settings-panel-session' : undefined"
					:role="isDesktop ? 'tabpanel' : undefined"
					:aria-labelledby="isDesktop ? 'settings-tab-session' : undefined"
					class="space-y-5"
				>
					<!-- Active Sessions -->
					<section class="rounded-2xl bg-surface-container p-4 shadow-sm sm:p-5">
						<div class="mb-4 flex items-start justify-between gap-3">
							<div class="flex items-start gap-2.5">
								<span class="mt-0.5 h-5 w-1.5 shrink-0 rounded-full bg-primary md:hidden" aria-hidden="true" />
								<div class="space-y-0.5">
									<h4 class="font-display text-base font-bold text-on-surface">
										Sesiones activas
									</h4>
									<p class="text-caption text-on-surface-variant">
										Dispositivos con acceso vigente a tu cuenta.
									</p>
								</div>
							</div>

							<button
								type="button"
								class="btn btn--nothing btn--compact mr-1 shrink-0"
								:disabled="sessionsLoading"
								@click="loadSessions"
							>
								<Icon
									icon="ion:refresh-outline"
									:width="16"
									:height="16"
									:class="{ 'animate-spin': sessionsLoading }"
									aria-hidden="true"
								/>
								<span>Actualizar</span>
							</button>
						</div>

						<!-- Error state -->
						<div
							v-if="sessionsError"
							role="alert"
							class="flex flex-col gap-3 rounded-xl border-2 border-danger bg-danger/10 p-4 text-sm font-semibold text-red-700 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
						>
							<div class="flex items-center gap-2">
								<Icon icon="ion:alert-circle-outline" class="shrink-0" :width="20" :height="20" aria-hidden="true" />
								<span>{{ sessionsError }}</span>
							</div>
							<button
								type="button"
								class="btn btn--danger btn--compact shrink-0"
								@click="loadSessions"
							>
								Reintentar
							</button>
						</div>

						<!-- Loading state -->
						<div v-else-if="sessionsLoading" class="space-y-3" aria-busy="true">
							<div
								v-for="n in 2"
								:key="n"
								class="h-16 animate-pulse rounded-xl bg-surface-container-high"
							/>
						</div>

						<!-- Empty state -->
						<p
							v-else-if="sessions.length === 0"
							class="rounded-xl bg-surface-container-high p-4 text-center text-label text-on-surface-variant"
						>
							No encontramos otras sesiones activas registradas.
						</p>

						<!-- Sessions list -->
						<ul v-else class="divide-y divide-on-surface/10">
							<li
								v-for="session in sessions"
								:key="session.familyId"
								class="flex flex-col gap-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
							>
								<div class="flex min-w-0 items-center gap-4">
									<div
										class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-container-high text-on-surface-variant"
										aria-hidden="true"
									>
										<Icon
											:icon="getSessionIcon(session.deviceLabel)"
											:width="22"
											:height="22"
										/>
									</div>
									<div class="min-w-0 space-y-0.5">
										<p class="truncate text-label-bold text-on-surface">
											{{ session.deviceLabel || 'Navegador web' }}
										</p>
										<p class="text-caption text-on-surface-variant">
											Iniciada el {{ formatSessionDate(session.createdAt) }}
										</p>
									</div>
								</div>

								<span
									v-if="session.isCurrent"
									class="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300"
								>
									<span class="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
									Sesión actual
								</span>
								<button
									v-else
									type="button"
									class="btn btn--nothing btn--compact mr-1 w-fit shrink-0"
									:disabled="revokingFamilyId === session.familyId"
									@click="handleRevokeSession(session.familyId)"
								>
									{{
										revokingFamilyId === session.familyId
											? 'Revocando...'
											: 'Revocar'
									}}
								</button>
							</li>
						</ul>
					</section>

					<!-- Sign out controls -->
					<section class="rounded-2xl bg-surface-container p-4 shadow-sm sm:p-5">
						<div class="mb-4 flex items-start gap-2.5">
							<span class="mt-0.5 h-5 w-1.5 shrink-0 rounded-full bg-danger md:hidden" aria-hidden="true" />
							<div class="space-y-0.5">
								<h4 class="font-display text-base font-bold text-on-surface">
									Cerrar sesión
								</h4>
								<p class="text-caption text-on-surface-variant">
									Termina tu sesión actual o desconecta todos tus dispositivos a la vez.
								</p>
							</div>
						</div>

						<div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
							<button
								type="button"
								class="btn btn--compact w-full justify-center sm:w-auto"
								:class="
									confirmingLogout
										? 'bg-brutalist-green text-zinc-950'
										: 'btn--nothing'
								"
								:disabled="loggingOut"
								@click="handleLogoutClick"
							>
								<Icon icon="ion:log-out-outline" :width="16" :height="16" aria-hidden="true" />
								<span>
									{{
										confirmingLogout
											? 'Confirmar cierre en este dispositivo'
											: 'Cerrar sesión aquí'
									}}
								</span>
							</button>

							<button
								type="button"
								class="btn btn--compact w-full justify-center sm:w-auto"
								:class="
									confirmingLogoutAll
										? 'bg-brutalist-green text-zinc-950'
										: 'btn--danger'
								"
								:disabled="loggingOut"
								@click="handleLogoutAllClick"
							>
								<Icon icon="ion:shield-outline" :width="16" :height="16" aria-hidden="true" />
								<span>
									{{
										confirmingLogoutAll
											? '¿Cerrar en todos los dispositivos?'
											: 'Cerrar en todos los dispositivos'
									}}
								</span>
							</button>
						</div>
					</section>
				</div>
			</div>
		</div>
	</Modal>
</template>
