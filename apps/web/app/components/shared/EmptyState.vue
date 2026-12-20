<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	defineProps<{
		title: string;
		description?: string;
		icon?: string;
		image?: string;
		actionLabel?: string;
	}>();

	const emit = defineEmits<{
		action: [];
	}>();
</script>

<template>
	<div class="empty-state" role="status" aria-live="polite">
		<!-- Image or Icon -->
		<img
			v-if="image"
			:src="image"
			alt=""
			class="h-16 w-16 object-contain transition-transform select-none hover:scale-105"
		/>
		<div
			v-else-if="icon"
			class="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-outline bg-surface-container shadow-[2px_2px_0px_0px_var(--color-shadow)]"
		>
			<Icon :icon="icon" class="text-2xl text-on-surface-variant" />
		</div>

		<!-- Headings -->
		<div class="flex flex-col items-center gap-1 text-center">
			<h4 class="font-display text-base font-bold text-on-surface sm:text-lg">
				{{ title }}
			</h4>
			<p v-if="description" class="max-w-md text-xs text-on-surface-variant sm:text-sm">
				{{ description }}
			</p>
		</div>

		<!-- Action CTA -->
		<slot name="action">
			<button
				v-if="actionLabel"
				type="button"
				class="btn btn--primary btn--compact mt-2"
				@click="emit('action')"
			>
				{{ actionLabel }}
			</button>
		</slot>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.empty-state {
		@apply flex flex-col items-center justify-center gap-3 px-4 py-10 text-center;
	}
</style>
