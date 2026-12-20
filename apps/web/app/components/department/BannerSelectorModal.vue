<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { ref, watch } from 'vue';
	import { BANNERS, DEFAULT_BANNER_ID } from '~/constants/banners';

	const isOpen = defineModel<boolean>({ default: false });

	const props = defineProps<{
		currentBannerId?: string | null;
	}>();

	const emit = defineEmits<{
		save: [bannerId: string | null];
	}>();

	const selectedId = ref<string | null>(null);

	watch(
		() => props.currentBannerId,
		(val) => {
			selectedId.value = val ?? DEFAULT_BANNER_ID;
		},
		{ immediate: true },
	);

	watch(isOpen, (open) => {
		if (open) {
			selectedId.value = props.currentBannerId ?? DEFAULT_BANNER_ID;
		}
	});

	function handleSave() {
		emit('save', selectedId.value);
		isOpen.value = false;
	}
</script>

<template>
	<Modal v-model="isOpen" title="Elige un Banner" size="4xl">
		<p class="mb-4 text-sm text-on-surface-variant">
			Selecciona una imagen para el encabezado de tu área.
		</p>

		<div
			class="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto pb-2 sm:grid-cols-3 lg:grid-cols-4"
		>
			<button
				v-for="banner in BANNERS"
				:key="banner.id"
				type="button"
				class="relative flex aspect-16/8 overflow-hidden rounded-2xl border-3 text-left shadow-[2px_2px_0px_0px_var(--color-shadow)]"
				:class="
					selectedId === banner.id ? 'border-primary dark:border-white' : 'border-outline'
				"
				@click="selectedId = banner.id"
			>
				<img
					:src="banner.thumb"
					:alt="`Banner ${banner.id}`"
					class="absolute inset-0 h-full w-full object-cover"
					loading="lazy"
					decoding="async"
				/>
				<span
					v-if="selectedId === banner.id"
					class="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white shadow-[1px_1px_0px_0px_var(--color-shadow)]"
				>
					<Icon icon="ion:checkmark" class="text-lg" />
				</span>
			</button>
		</div>

		<template #footer>
			<button type="button" class="btn btn--nothing uppercase" @click="isOpen = false">
				Cancelar
			</button>
			<button type="button" class="btn btn--primary uppercase" @click="handleSave">
				<Icon icon="ion:save" width="20" />
				Guardar
			</button>
		</template>
	</Modal>
</template>
