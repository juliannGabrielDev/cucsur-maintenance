<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import type { RouteLocationRaw } from 'vue-router';
	import { cn } from '~/lib/utils';

	withDefaults(
		defineProps<{
			label: string;
			value?: string | number;
			icon: string;
			iconClass?: string;
			pending?: boolean;
			to?: RouteLocationRaw;
			caption?: string;
		}>(),
		{
			value: 0,
			pending: false,
		},
	);
</script>

<template>
	<NuxtLink v-if="to" :to="to" class="stat-card stat-card--clickable group">
		<div class="stat-card__header">
			<span class="stat-card__label">{{ label }}</span>
			<div :class="cn('stat-card__icon box', iconClass)">
				<Icon :icon="icon" aria-hidden="true" />
			</div>
		</div>
		<Skeleton v-if="pending" rounded="rounded-lg" class="mt-2 h-9 w-16" />
		<div v-else class="stat-card__value-row">
			<span class="stat-card__value">{{ value }}</span>
			<Icon
				icon="ion:arrow-forward"
				class="stat-card__arrow"
				aria-hidden="true"
			/>
		</div>
		<span v-if="caption" class="stat-card__caption">{{ caption }}</span>
	</NuxtLink>
	<article v-else class="stat-card">
		<div class="stat-card__header">
			<span class="stat-card__label">{{ label }}</span>
			<div :class="cn('stat-card__icon box', iconClass)">
				<Icon :icon="icon" aria-hidden="true" />
			</div>
		</div>
		<Skeleton v-if="pending" rounded="rounded-lg" class="mt-2 h-9 w-16" />
		<span v-else class="stat-card__value">{{ value }}</span>
		<span v-if="caption" class="stat-card__caption">{{ caption }}</span>
	</article>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.stat-card {
		@apply flex flex-col justify-between rounded-3xl bg-surface-container p-4 pr-5 text-left shadow-sm;
	}
	.stat-card--clickable {
		@apply transition-all duration-150 hover:-translate-y-0.5 hover:bg-sch-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary;
	}
	.stat-card__header {
		@apply flex flex-col items-start justify-between gap-2 sm:flex-row;
	}
	.stat-card__label {
		@apply text-sm font-medium tracking-wider text-on-surface-variant uppercase;
	}
	.stat-card__value-row {
		@apply mt-2 flex items-end justify-between gap-2;
	}
	.stat-card__value {
		@apply mt-2 font-super text-4xl font-bold text-on-surface;
	}
	.stat-card__value-row .stat-card__value {
		@apply mt-0;
	}
	.stat-card__arrow {
		@apply mb-1 size-5 shrink-0 text-on-surface-variant transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-on-surface;
	}
	.stat-card__caption {
		@apply mt-1 text-xs text-on-surface-variant;
	}
	.stat-card__icon {
		@apply flex items-center justify-center p-1.5 text-xl text-white;
	}
</style>
