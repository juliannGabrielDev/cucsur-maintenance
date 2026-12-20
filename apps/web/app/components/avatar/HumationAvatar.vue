<script setup lang="ts">
	import { computed, defineAsyncComponent } from 'vue';
	import { type AvatarConfig, DEFAULT_AVATAR } from '~/constants/avatarConfig';

	const props = defineProps<{
		config?: Partial<AvatarConfig> | null;
		size?: number | string;
	}>();

	const avatarSize = computed(() => {
		if (!props.size) return '96px';
		if (typeof props.size === 'number') return `${props.size}px`;
		return /^\d+$/.test(props.size) ? `${props.size}px` : props.size;
	});

	// Hidratar con valores por defecto si el objeto viene incompleto de la BD
	const avatar = computed<AvatarConfig>(() => ({
		...DEFAULT_AVATAR,
		...props.config,
	}));

	// Inyección reactiva de variables de diseño por cascada CSS
	const avatarStyles = computed(() => ({
		width: avatarSize.value,
		height: avatarSize.value,
		backgroundColor: avatar.value.background,
		'--hm-skin': avatar.value.skin,
		'--hm-hair': avatar.value.hair,
		'--hm-clothes': avatar.value.clothes,
		'--hm-stroke': '#000000', // look neobrutalista para SRMUNI
	}));

	// Carga estática de componentes de partes usando glob de Vite para garantizar resolución en runtime
	const parts = import.meta.glob('./parts/**/*.vue');

	const resolvePart = (slot: string, id: string) => {
		if (!id || id === '000') return null;
		const formattedId = String(id).padStart(3, '0');
		const path = `./parts/${slot}/Part${formattedId}.vue`;
		const importFn = parts[path];
		if (!importFn) return null;
		return defineAsyncComponent(importFn as any);
	};

	const bodyComponent = computed(() => resolvePart('body', avatar.value.body));
	const headComponent = computed(() => resolvePart('head', avatar.value.head));
	const glassesComponent = computed(() => resolvePart('glasses', avatar.value.glasses));
	const itemComponent = computed(() => resolvePart('item', avatar.value.item));
	const catComponent = computed(() => resolvePart('cat', avatar.value.cat));
</script>

<template>
	<div
		class="humation-avatar-box relative shrink-0 overflow-hidden rounded-full border-4 border-outline shadow-[4px_4px_0px_0px_var(--color-shadow)]"
		:style="avatarStyles"
	>
		<div
			v-if="bodyComponent"
			class="absolute inset-0 z-10"
			:style="{ transform: 'translateY(63%)' }"
		>
			<component :is="bodyComponent" class="h-full w-full" />
		</div>

		<div v-if="headComponent" class="absolute inset-0 z-20">
			<component :is="headComponent" class="h-full w-full" />
		</div>

		<div v-if="glassesComponent" class="absolute inset-0 z-30">
			<component :is="glassesComponent" class="h-full w-full" />
		</div>

		<div v-if="itemComponent" class="absolute inset-0 z-40">
			<component :is="itemComponent" class="h-full w-full" />
		</div>

		<div v-if="catComponent" class="absolute inset-0 z-50">
			<component :is="catComponent" class="h-full w-full" />
		</div>
	</div>
</template>
