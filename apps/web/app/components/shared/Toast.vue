<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { onUnmounted, ref, watch } from 'vue';

	const props = withDefaults(
		defineProps<{
			message?: string;
			duration?: number;
			actionLabel?: string;
		}>(),
		{
			message: '',
			duration: 5,
			actionLabel: '',
		},
	);

	const isVisible = defineModel<boolean>({ default: false });

	const emit = defineEmits<{
		action: [];
		close: [];
	}>();

	const countdown = ref(props.duration);
	let interval: ReturnType<typeof setInterval> | null = null;

	function clearTimer() {
		if (interval) {
			clearInterval(interval);
			interval = null;
		}
	}

	watch(
		isVisible,
		(value) => {
			clearTimer();
			if (value) {
				countdown.value = props.duration;
				interval = setInterval(() => {
					if (countdown.value > 1) {
						countdown.value--;
					} else {
						clearTimer();
						isVisible.value = false;
						emit('close');
					}
				}, 1000);
			}
		},
		{ immediate: true },
	);

	function handleAction() {
		clearTimer();
		isVisible.value = false;
		emit('action');
	}

	function handleClose() {
		clearTimer();
		isVisible.value = false;
		emit('close');
	}

	onUnmounted(() => {
		clearTimer();
	});
</script>

<template>
	<Teleport to="body">
		<Transition name="toast">
			<div
				v-if="isVisible"
				role="status"
				aria-live="polite"
				aria-atomic="true"
				class="shadow-medium fixed right-4 bottom-4 z-50 flex items-center gap-4 rounded-xl border-2 border-outline bg-surface-container-high p-4"
			>
				<p v-if="message" class="font-sans text-sm font-bold text-on-surface">
					{{ message }}
				</p>
				<div class="flex items-center gap-3">
					<div
						class="relative h-6 w-3 overflow-hidden text-center font-display text-lg font-bold"
					>
						<Transition name="slide-down">
							<span
								:key="countdown"
								class="absolute inset-0 flex items-center justify-center text-on-surface-variant"
							>
								{{ countdown }}
							</span>
						</Transition>
					</div>
					<button
						v-if="actionLabel"
						type="button"
						class="btn w-auto px-4 py-1 uppercase"
						@click="handleAction"
					>
						{{ actionLabel }}
					</button>
					<button
						type="button"
						aria-label="Cerrar notificación"
						class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
						@click="handleClose"
					>
						<Icon icon="ion:close" class="h-4 w-4" aria-hidden="true" />
					</button>
				</div>
			</div>
		</Transition>
	</Teleport>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	/* Toast Slide In/Out */
	.toast-enter-active,
	.toast-leave-active {
		transition: all 0.3s ease;
	}
	.toast-enter-from,
	.toast-leave-to {
		transform: translateY(16px);
		opacity: 0;
	}

	/* Countdown Number Slide Down */
	.slide-down-enter-active,
	.slide-down-leave-active {
		transition: all 0.3s ease;
	}
	.slide-down-enter-from {
		transform: translateY(-100%);
		opacity: 0;
	}
	.slide-down-leave-to {
		transform: translateY(100%);
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.toast-enter-active,
		.toast-leave-active,
		.slide-down-enter-active,
		.slide-down-leave-active {
			transition: none;
		}
	}
</style>
