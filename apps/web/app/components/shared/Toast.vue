<script setup lang="ts">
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

	onUnmounted(() => {
		clearTimer();
	});
</script>

<template>
	<Teleport to="body">
		<Transition name="toast">
			<div
				v-if="isVisible"
				class="shadow-medium fixed right-4 bottom-4 z-50 flex items-center gap-4 rounded-xl bg-surface-container-high p-4"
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
						class="btn w-auto px-4 py-1 uppercase"
						@click="handleAction"
					>
						{{ actionLabel }}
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
</style>
