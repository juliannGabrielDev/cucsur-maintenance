<script setup lang="ts">
	import { computed } from 'vue';
	import HumationAvatar from '~/components/avatar/HumationAvatar.vue';

	const props = defineProps<{
		avatar?: any;
		size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
	}>();

	const sizePixels = {
		sm: 32,
		md: 48,
		lg: 80,
		xl: 128,
		'2xl': 152,
	};

	const humationSize = computed(() => {
		return sizePixels[props.size || 'md'];
	});

	// ponytail: parse configuration object if it is a JSON string
	const parsedConfig = computed(() => {
		if (typeof props.avatar === 'string') {
			try {
				if (props.avatar.trim().startsWith('{')) return JSON.parse(props.avatar);
			} catch (e) {}
		}
		return props.avatar;
	});
</script>

<template>
	<HumationAvatar :config="parsedConfig" :size="humationSize" />
</template>
