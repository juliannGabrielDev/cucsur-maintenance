<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	withDefaults(
		defineProps<{
			title?: string;
			message?: string;
			icon?: string;
			image?: string;
			retryLabel?: string;
		}>(),
		{
			title: '¡Ups! Algo salió mal',
			message: 'No pudimos cargar la información. Por favor intenta de nuevo.',
			retryLabel: 'Reintentar',
		},
	);

	const emit = defineEmits<{
		retry: [];
	}>();
</script>

<template>
	<div class="error-state" role="alert" aria-live="assertive">
		<!-- Image or Icon -->
		<img
			v-if="image"
			:src="image"
			alt=""
			class="h-16 w-16 object-contain transition-transform select-none hover:scale-105"
		/>
		<div
			v-else-if="icon"
			class="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-outline bg-danger/15 text-danger shadow-[2px_2px_0px_0px_var(--color-shadow)]"
		>
			<Icon :icon="icon" class="text-2xl" />
		</div>

		<div class="flex flex-col items-center gap-1 text-center">
			<h4 class="font-display text-base font-bold text-danger sm:text-lg">
				{{ title }}
			</h4>
			<p class="max-w-md text-xs text-on-surface-variant sm:text-sm">
				{{ message }}
			</p>
		</div>

		<slot name="action">
			<button type="button" class="btn btn--danger btn--compact mt-2" @click="emit('retry')">
				<Icon icon="ion:refresh" />
				{{ retryLabel }}
			</button>
		</slot>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.error-state {
		@apply flex flex-col items-center justify-center gap-3 px-4 py-10 text-center;
	}
</style>
