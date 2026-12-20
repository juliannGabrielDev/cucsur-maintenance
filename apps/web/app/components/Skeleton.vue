<script setup lang="ts">
	interface Props {
		className?: string;
		rounded?: string;
	}

	const props = withDefaults(defineProps<Props>(), {
		className: '',
		rounded: 'rounded',
	});
</script>

<template>
	<div :class="['skeleton', props.rounded, props.className]" aria-hidden="true" />
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.skeleton {
		@apply relative overflow-hidden bg-zinc-200 dark:bg-zinc-800;
	}

	.skeleton::after {
		content: '';
		@apply absolute inset-0;
		background-image: linear-gradient(
			90deg,
			transparent,
			rgba(255, 255, 255, 0.5),
			transparent
		);
		animation: skeleton-shimmer 1.6s ease-in-out infinite;
		will-change: transform;
	}

	:global(.dark) .skeleton::after {
		background-image: linear-gradient(
			90deg,
			transparent,
			rgba(255, 255, 255, 0.08),
			transparent
		);
	}

	@keyframes skeleton-shimmer {
		0% {
			transform: translateX(-100%);
		}
		100% {
			transform: translateX(100%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skeleton::after {
			animation: none;
		}
	}
</style>
