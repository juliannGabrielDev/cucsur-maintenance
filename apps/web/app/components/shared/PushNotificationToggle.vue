<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	const props = withDefaults(
		defineProps<{
			embedded?: boolean;
		}>(),
		{
			embedded: false,
		},
	);

	const {
		isSupported,
		isSubscribed,
		permission,
		subscribe,
		unsubscribe,
		sendTestPush,
		checkStatus,
	} = useWebPush();
	const { showToast } = useToast();

	const loading = ref(false);
	const testing = ref(false);

	// No se puede activar si el navegador no lo soporta o si el usuario bloqueó el permiso.
	const canToggle = computed(() => isSupported.value && permission.value !== 'denied');

	const statusMessage = computed(() => {
		if (!isSupported.value) return 'Tu navegador no soporta notificaciones push.';
		if (permission.value === 'denied') {
			return 'Bloqueaste las notificaciones. Habilítalas desde los ajustes del navegador.';
		}
		if (isSubscribed.value) return 'Activadas en este dispositivo.';
		return 'Desactivadas en este dispositivo.';
	});

	const statusClass = computed(() => {
		if (!isSupported.value || permission.value === 'denied') {
			return 'text-on-surface-variant';
		}
		return isSubscribed.value ? 'text-brutalist-green' : 'text-on-surface-variant';
	});

	async function handleToggle() {
		if (!canToggle.value || loading.value) return;

		loading.value = true;
		try {
			if (isSubscribed.value) {
				const ok = await unsubscribe();
				if (ok) showToast('Notificaciones push desactivadas');
			} else {
				const ok = await subscribe();
				showToast(
					ok ? 'Notificaciones push activadas' : 'Permiso de notificaciones no concedido',
				);
			}
		} catch (error) {
			console.error('Error actualizando la suscripción push:', error);
			showToast('No se pudieron actualizar las notificaciones');
		} finally {
			loading.value = false;
		}
	}

	async function handleTest() {
		if (testing.value) return;
		testing.value = true;
		try {
			await sendTestPush();
			showToast('Push de prueba enviado. Revisa las alertas de tu sistema.');
		} catch (error) {
			console.error('Error al solicitar prueba de push:', error);
			showToast('No se pudo enviar la prueba de notificación');
		} finally {
			testing.value = false;
		}
	}

	onMounted(() => {
		checkStatus();
	});
</script>

<template>
	<section
		:class="
			props.embedded
				? 'rounded-2xl bg-surface-container p-5 shadow-sm'
				: 'brutalist-section border-b-brutalist-purple'
		"
	>
		<div v-if="props.embedded" class="mb-4 flex items-center gap-2.5">
			<span
				class="h-5 w-1.5 shrink-0 rounded-full bg-brutalist-purple md:hidden"
				aria-hidden="true"
			/>
			<h4 class="font-display text-base font-bold text-on-surface">
				Notificaciones Push
			</h4>
		</div>
		<div v-else class="mb-4 flex items-center gap-2.5">
			<Icon
				icon="ion:notifications-outline"
				class="text-lg text-on-surface"
				aria-hidden="true"
			/>
			<h2 class="text-xl font-bold">Notificaciones Push</h2>
		</div>

		<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div class="flex-1 space-y-1">
				<p class="text-body font-semibold text-on-surface">Avisos en tu dispositivo</p>
				<p class="text-label text-on-surface-variant">
					Recibe una notificación del sistema aunque la aplicación esté cerrada.
				</p>
				<p class="text-label font-bold" :class="statusClass">{{ statusMessage }}</p>
			</div>

			<div class="flex items-center gap-3">
				<button
					v-if="isSubscribed"
					type="button"
					class="btn btn--secondary btn--compact"
					:disabled="loading || testing"
					@click="handleTest"
				>
					<Icon icon="ion:paper-plane-outline" class="text-base" />
					Probar
				</button>

				<button
					type="button"
					role="switch"
					:aria-checked="isSubscribed"
					:aria-label="
						isSubscribed
							? 'Desactivar notificaciones push'
							: 'Activar notificaciones push'
					"
					class="push-switch"
					:class="{
						'push-switch--on': isSubscribed,
						'push-switch--disabled': !canToggle || loading,
					}"
					:disabled="!canToggle || loading"
					@click="handleToggle"
				>
					<span class="push-switch__thumb" :class="{ 'animate-pulse': loading }" />
				</button>
				<span class="text-label-bold w-24" :class="canToggle ? '' : 'opacity-50'">
					{{ isSubscribed ? 'Activadas' : 'Desactivadas' }}
				</span>
			</div>
		</div>
	</section>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.push-switch {
		@apply relative h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-outline bg-surface-container-high shadow-[2px_2px_0px_0px_var(--color-shadow)] transition-colors duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none;
	}
	.push-switch--on {
		@apply bg-brutalist-green;
	}
	.push-switch--disabled {
		@apply cursor-not-allowed opacity-50 shadow-none;
	}
	.push-switch__thumb {
		@apply absolute top-0.5 left-0.5 size-5 rounded-full border-2 border-outline bg-surface transition-transform duration-150;
	}
	.push-switch--on .push-switch__thumb {
		@apply translate-x-7;
	}
</style>
