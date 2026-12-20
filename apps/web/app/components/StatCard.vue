<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { cn } from '~/lib/utils';

	const props = withDefaults(
		defineProps<{
			label: string;
			value?: string | number;
			icon: string;
			iconClass?: string;
			pending?: boolean;
		}>(),
		{
			value: 0,
			pending: false,
		},
	);
</script>

<template>
	<article class="stat-card">
		<div class="stat-card__header">
			<span class="stat-card__label">{{ label }}</span>
			<div :class="cn('stat-card__icon box', iconClass)">
				<Icon :icon="icon" />
			</div>
		</div>
		<Skeleton v-if="pending" rounded="rounded-lg" class="mt-2 h-9 w-16" />
		<span v-else class="stat-card__value">{{ value }}</span>
	</article>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.stat-card {
		@apply flex flex-col justify-between rounded-3xl bg-surface-container p-4 pr-5 text-left shadow-sm;
	}
	.stat-card__header {
		@apply flex flex-col items-start justify-between gap-2 sm:flex-row;
	}
	.stat-card__label {
		@apply text-sm font-medium tracking-wider text-on-surface-variant uppercase;
	}
	.stat-card__value {
		@apply mt-2 font-super text-4xl font-bold text-on-surface;
	}
	.stat-card__icon {
		@apply flex items-center justify-center p-1.5 text-xl text-white;
	}
</style>
