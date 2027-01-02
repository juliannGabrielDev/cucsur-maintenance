<script setup lang="ts">
	import { computed } from 'vue';
	import HumationAvatar from '~/components/avatar/HumationAvatar.vue';
	import { useAvatarPhoto } from '~/composables/useAvatarPhoto';

	const props = defineProps<{
		avatar?: any;
		photoUrl?: string | null;
		alt?: string;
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

	const { src: photoSrc, hasError: photoError, markError } = useAvatarPhoto(() => props.photoUrl);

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
	<Transition name="avatar-fade" mode="out-in">
		<div
			v-if="photoSrc && !photoError"
			key="photo"
			class="relative shrink-0 overflow-hidden rounded-full border-4 border-outline bg-surface-container-high shadow-[4px_4px_0px_0px_var(--color-shadow)]"
			:style="{ width: `${humationSize}px`, height: `${humationSize}px` }"
		>
			<img
				:src="photoSrc"
				:alt="alt || 'Foto de perfil'"
				class="size-full object-cover"
				@error="markError"
			/>
		</div>
		<HumationAvatar v-else key="humation" :config="parsedConfig" :size="humationSize" />
	</Transition>
</template>

<style scoped>
	.avatar-fade-enter-active,
	.avatar-fade-leave-active {
		transition: opacity 150ms ease;
	}
	.avatar-fade-enter-from,
	.avatar-fade-leave-to {
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.avatar-fade-enter-active,
		.avatar-fade-leave-active {
			transition: none;
		}
	}
</style>
