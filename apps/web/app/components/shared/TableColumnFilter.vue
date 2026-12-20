<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { onClickOutside } from '@vueuse/core';
	import { ref } from 'vue';

	const props = defineProps<{
		label: string;
		options: Record<string, any> | string[];
	}>();

	const modelValue = defineModel<string>({ default: 'all' });

	const emit = defineEmits<{
		select: [value: string];
	}>();

	const isOpen = ref(false);
	const dropdownRef = ref<HTMLElement | null>(null);

	onClickOutside(dropdownRef, () => {
		isOpen.value = false;
	});

	function selectOption(key: string) {
		modelValue.value = key;
		emit('select', key);
		isOpen.value = false;
	}
</script>

<template>
	<div ref="dropdownRef" class="relative inline-block text-left">
		<button
			type="button"
			@click="isOpen = !isOpen"
			class="inline-flex items-center gap-1.5 font-display text-xs font-bold tracking-wide text-on-surface uppercase transition-opacity hover:opacity-80 focus:outline-none"
		>
			<span>{{ label }}</span>
			<Icon
				:icon="modelValue !== 'all' ? 'ion:funnel' : 'ion:chevron-down-outline'"
				class="text-[10px]"
				:class="modelValue !== 'all' ? 'text-on-surface' : 'text-on-surface-variant'"
			/>
		</button>

		<Transition name="fade-slide">
			<div
				v-if="isOpen"
				class="absolute left-0 z-50 mt-2 min-w-55 origin-top-left rounded-2xl bg-surface-container-high p-2.5 shadow-md focus:outline-none"
			>
				<div class="flex max-h-62.5 flex-col gap-1.5 overflow-y-auto pr-1">
					<!-- Clean/Clear Option -->
					<button
						type="button"
						@click="selectOption('all')"
						class="flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold text-on-surface transition-colors hover:bg-surface"
					>
						<!-- CHANGE THIS ON HOVER -->
						<span>Todos (Mostrar todo)</span>
						<Icon
							v-if="!modelValue || modelValue === 'all'"
							icon="ion:checkmark-circle"
							class="text-sm text-on-surface"
						/>
					</button>

					<hr class="my-0.5 border-outline/10" />

					<!-- Options list -->
					<button
						v-for="(option, key) in options"
						:key="key"
						type="button"
						@click="selectOption(String(key))"
						class="flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-on-surface transition-colors hover:bg-surface"
					>
						<!-- CHANGE THIS ON HOVER -->
						<slot name="option" :option="option" :optionKey="String(key)">
							<span class="font-normal">
								{{ typeof option === 'string' ? option : option.label }}
							</span>
						</slot>
						<Icon
							v-if="modelValue === String(key)"
							icon="ion:checkmark-circle"
							class="shrink-0 text-sm text-on-surface"
						/>
					</button>
				</div>
			</div>
		</Transition>
	</div>
</template>

<style scoped>
	/* Scrollbar custom style */
	.overflow-y-auto::-webkit-scrollbar {
		width: 4px;
	}
	.overflow-y-auto::-webkit-scrollbar-track {
		background: transparent;
	}
	.overflow-y-auto::-webkit-scrollbar-thumb {
		background: var(--color-on-surface, #18181b);
		border-radius: 2px;
	}

	/* Fade & Slide transition */
	.fade-slide-enter-active,
	.fade-slide-leave-active {
		transition:
			opacity 0.15s ease,
			transform 0.15s ease;
	}
	.fade-slide-enter-from,
	.fade-slide-leave-to {
		opacity: 0;
		transform: scale(0.95) translateY(-5px);
	}
</style>
