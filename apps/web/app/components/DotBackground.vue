<script setup lang="ts">
	const props = defineProps<{
		color?: string;
		dotColor?: string;
		class?: string;
	}>();

	import { cn } from '@/lib/utils';

	const dot = computed(() => props.dotColor ?? 'var(--color-dot)');

	const dotStyle = computed(() => ({
		backgroundImage: `radial-gradient(circle at 1px 1px, ${dot.value} 1px, transparent 0)`,
		backgroundSize: `20px 20px`,
	}));
</script>

<template>
	<div :class="cn('relative', props.class)">
		<div :style="dotStyle" :class="cn('fixed inset-0 -z-10', props.color ?? 'bg-surface')" />
		<slot />
	</div>
</template>
