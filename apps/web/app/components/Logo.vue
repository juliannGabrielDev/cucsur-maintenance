<script setup lang="ts">
	import { cn } from '~/lib/utils';

	const props = withDefaults(
		defineProps<{
			class?: string;
			sizeClass?: string;
			withShadow?: boolean;
		}>(),
		{
			withShadow: true,
		},
	);
</script>

<template>
	<img
		:class="
			cn(
				props.class,
				props.sizeClass || 'h-14 w-14',
				props.withShadow && 'shadow-medium dark:shadow-none',
				'logo',
			)
		"
		src="~/assets/images/logo.png"
		alt="Logo"
	/>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.logo {
		@apply aspect-square rounded-xl;
	}
</style>
